"""Renderiza los clips verticales 9:16 (MP4) de una charla.

Prototipo con FFmpeg del paso de render (el motor del producto será HyperFrames
en Lambda). Usa los mismos datos que la web: data/<charla>.json.

Uso:
  python -I scripts/render_vertical.py <talk.json> <video.mp4> <carpeta_slides> <carpeta_salida> <ffmpeg.exe>

<carpeta_slides> tiene una imagen por slide: s1.png, s3.png... (ids de la charla).
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

W, H = 720, 1280
VIDEO_Y = 230  # video original 16:9, 720x405
SLIDE_X, SLIDE_Y, SLIDE_W, SLIDE_H = 20, 665, 680, 383


def ass_color(hex_rgb: str) -> str:
    r, g, b = hex_rgb[1:3], hex_rgb[3:5], hex_rgb[5:7]
    return f"&H00{b}{g}{r}&".upper()


def ts(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int(sec % 3600 // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def clean(text: str) -> str:
    return re.sub(r"[{}\\]", "", text)


def caption_groups(words, max_words=4, max_gap=0.8):
    """Misma regla que lib/slidesync.ts: 1 a 4 palabras, corte en pausas y puntuación."""
    groups, cur = [], []
    for w in words:
        if cur and (len(cur) >= max_words or w["start"] - cur[-1]["end"] > max_gap):
            groups.append(cur)
            cur = []
        cur.append(w)
        if re.search(r"[.!?…]$", w["text"]):
            groups.append(cur)
            cur = []
    if cur:
        groups.append(cur)
    return groups


def build_ass(talk, clip) -> str:
    c = talk["brand"]["colors"]
    fg, accent, muted = ass_color(c["fg"]), ass_color(c["accent"]), ass_color(c["muted"])
    t0, t1 = clip["start"], clip["end"]
    dur = t1 - t0
    lines = [
        "[Script Info]",
        "ScriptType: v4.00+",
        f"PlayResX: {W}",
        f"PlayResY: {H}",
        "WrapStyle: 0",
        "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, "
        "Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: Event,Segoe UI,22,{muted},{muted},&H00000000&,&H00000000&,0,0,0,0,100,100,2,0,1,0,0,8,40,40,48,1",
        f"Style: Hook,Segoe UI,46,{fg},{fg},&H00000000&,&H00000000&,-1,0,0,0,100,100,0,0,1,0,0,8,40,40,88,1",
        f"Style: Cap,Segoe UI,56,{fg},{fg},&H00000000&,&H99000000&,-1,0,0,0,100,100,0,0,1,4,0,2,30,30,130,1",
        f"Style: Brand,Segoe UI,20,{muted},{muted},&H00000000&,&H00000000&,0,0,0,0,100,100,1,0,1,0,0,2,40,40,40,1",
        "",
        "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
        f"Dialogue: 0,{ts(0)},{ts(dur)},Event,,0,0,0,,{clean(talk['event']).upper()}",
        f"Dialogue: 0,{ts(0)},{ts(dur)},Hook,,0,0,0,,{clean(clip['hook'])}",
        f"Dialogue: 0,{ts(0)},{ts(dur)},Brand,,0,0,0,,{clean(talk['speaker'])} · hecho con Eco-clip",
    ]
    words = [w for w in talk["words"] if w["end"] > t0 and w["start"] < t1]
    for g in caption_groups(words):
        for i, w in enumerate(g):
            start = w["start"]
            end = g[i + 1]["start"] if i + 1 < len(g) else g[-1]["end"] + 0.3
            parts = [
                f"{{\\c{accent}}}{clean(x['text'])}{{\\c{fg}}}" if x is w else clean(x["text"]) for x in g
            ]
            lines.append(
                f"Dialogue: 1,{ts(start - t0)},{ts(min(end, t1) - t0)},Cap,,0,0,0,,{' '.join(parts)}"
            )
    return "\n".join(lines) + "\n"


def slide_spans(talk, clip):
    starts = sorted(talk.get("slideStarts") or [{"slideId": talk["slides"][0]["id"], "at": 0}], key=lambda s: s["at"])
    t0, t1 = clip["start"], clip["end"]
    spans = []
    for i, s in enumerate(starts):
        a = max(s["at"], t0)
        b = min(starts[i + 1]["at"] if i + 1 < len(starts) else t1, t1)
        if b > a:
            spans.append((s["slideId"], a - t0, b - t0))
    return spans


def render(talk, clip, video: Path, slides_dir: Path, out_dir: Path, ffmpeg: str) -> Path:
    dur = clip["end"] - clip["start"]
    (out_dir / f"{clip['id']}.ass").write_text(build_ass(talk, clip), encoding="utf-8")
    spans = slide_spans(talk, clip)
    ids = sorted({sid for sid, _, _ in spans})
    bg = talk["brand"]["colors"]["bg"].lstrip("#")

    cmd = [ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-ss", f"{clip['start']:.3f}", "-t", f"{dur:.3f}", "-i", str(video)]
    for sid in ids:
        cmd += ["-loop", "1", "-t", f"{dur:.3f}", "-i", str(slides_dir / f"{sid}.png")]

    f = [f"color=c=0x{bg}:s={W}x{H}:r=30:d={dur:.3f}[bg]", f"[0:v]scale={W}:-2[vid]", f"[bg][vid]overlay=0:{VIDEO_Y}[l0]"]
    last = "l0"
    for k, sid in enumerate(ids, start=1):
        f.append(f"[{k}:v]scale={SLIDE_W}:{SLIDE_H}[img{k}]")
    for n, (sid, a, b) in enumerate(spans, start=1):
        k = ids.index(sid) + 1
        f.append(f"[{last}][img{k}]overlay={SLIDE_X}:{SLIDE_Y}:enable='between(t,{a:.3f},{b:.3f})'[l{n}]")
        last = f"l{n}"
    # Barra de progreso en el color de acento
    accent = talk["brand"]["colors"]["accent"].lstrip("#")
    f.append(f"color=c=0x{accent}:s={W}x6:r=30:d={dur:.3f}[bar]")
    f.append(f"[{last}][bar]overlay=x='-{W}+{W}*t/{dur:.3f}':y={H - 6}[lb]")
    f.append(f"[lb]ass={clip['id']}.ass:fontsdir=fonts[out]")

    out = out_dir / f"{clip['id']}.mp4"
    cmd += [
        "-filter_complex", ";".join(f), "-map", "[out]", "-map", "0:a",
        "-c:v", "libx264", "-preset", "medium", "-crf", "27", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", "-t", f"{dur:.3f}", out.name,
    ]
    subprocess.run(cmd, cwd=out_dir, check=True)
    return out


def main():
    talk_path, video, slides_dir, out_dir, ffmpeg = sys.argv[1:6]
    talk = json.loads(Path(talk_path).read_text(encoding="utf-8"))
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    fonts = out / "fonts"
    fonts.mkdir(exist_ok=True)
    for name in ("segoeui.ttf", "segoeuib.ttf"):
        src = Path("C:/Windows/Fonts") / name
        if src.exists():
            shutil.copy(src, fonts / name)
    for clip in talk["clips"]:
        path = render(talk, clip, Path(video), Path(slides_dir), out, ffmpeg)
        print(f"{clip['id']}: {clip['end'] - clip['start']:.1f} s -> {path} ({path.stat().st_size / 1e6:.1f} MB)")


if __name__ == "__main__":
    main()
