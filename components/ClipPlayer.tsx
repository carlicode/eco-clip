"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { captionGroups } from "@/lib/slidesync";
import type { Talk } from "@/lib/demo";

/**
 * Vista previa en el navegador de un clip 9:16 en modo "sin video":
 * slide de fondo, bullets que entran en su palabra y subtítulos con la
 * palabra activa resaltada. El MP4 final sale de HyperFrames en Lambda;
 * esta vista usa los mismos datos (cues, words, brand).
 */
export default function ClipPlayer({ talk, clipId }: { talk: Talk; clipId?: string }) {
  const clip = talk.clips.find((c) => c.id === clipId) ?? null;
  const start = clip?.start ?? talk.words[0].start;
  const end = clip?.end ?? talk.words[talk.words.length - 1].end + 0.6;

  const [t, setT] = useState(start);
  const [playing, setPlaying] = useState(false);
  const raf = useRef<number | null>(null);
  const last = useRef<number | null>(null);
  // Si hay video o audio real, el medio marca el tiempo; si no, un reloj simulado.
  const audio = useRef<HTMLMediaElement | null>(null);
  const mediaUrl = talk.videoUrl ?? talk.audioUrl;
  const hasAudio = Boolean(mediaUrl);

  useEffect(() => {
    setT(start);
    setPlaying(false);
  }, [start]);

  useEffect(() => {
    if (!playing) return;
    const tick = (now: number) => {
      if (audio.current && hasAudio) {
        const at = audio.current.currentTime;
        if (at >= end) {
          audio.current.pause();
          setPlaying(false);
          setT(end);
          return;
        }
        setT(at);
      } else if (last.current != null) {
        const dt = (now - last.current) / 1000;
        setT((prev) => {
          const next = prev + dt;
          if (next >= end) {
            setPlaying(false);
            return end;
          }
          return next;
        });
      }
      last.current = now;
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      last.current = null;
    };
  }, [playing, end, hasAudio]);

  const toggle = () => {
    const from = t >= end ? start : t;
    if (t >= end) setT(start);
    if (audio.current && hasAudio) {
      if (playing) audio.current.pause();
      else {
        audio.current.currentTime = from;
        void audio.current.play();
      }
    }
    setPlaying((p) => !p);
  };

  const groups = useMemo(() => captionGroups(talk.words), [talk.words]);
  const group = groups.find((g) => t >= g[0].start - 0.05 && t <= g[g.length - 1].end + 0.35) ?? null;

  const shown = talk.cues.filter((c) => c.at <= t);
  const bySpoken = talk.slideStarts?.filter((s) => s.at <= t + 0.05).pop()?.slideId;
  const currentSlideId = bySpoken ?? (shown.length ? shown[shown.length - 1].slideId : talk.slides[0].id);
  const slide = talk.slides.find((s) => s.id === currentSlideId) ?? talk.slides[0];
  const visible = new Set(shown.map((c) => c.bulletId));

  const { colors, fonts, radius } = talk.brand;
  const progress = (t - start) / (end - start);

  return (
    <div className="player">
      <div
        className="frame"
        style={{ background: colors.bg, color: colors.fg, borderRadius: radius, fontFamily: fonts.body }}
        aria-label={`Vista previa del clip: ${clip?.title ?? talk.title}`}
      >
        <div className="frame-top" style={{ color: colors.muted }}>
          <span>{talk.event}</span>
          <span className="audio-badge" style={{ borderColor: colors.muted }}>
            {talk.videoUrl ? "🔊 video real" : hasAudio ? "🔊 audio real" : "🔇 sin audio · subtítulos reales"}
          </span>
        </div>
        {!playing && (
          <button
            className="big-play"
            onClick={toggle}
            aria-label={t >= end ? "Repetir el clip" : "Reproducir el clip"}
            style={{ background: colors.accent, color: colors.bg }}
          >
            {t >= end ? "↻" : "▶"}
          </button>
        )}
        {talk.videoUrl ? (
          <video
            ref={(el) => {
              audio.current = el;
            }}
            className="talk-video"
            src={`${talk.videoUrl}#t=${start}`}
            preload="metadata"
            playsInline
            onClick={toggle}
          />
        ) : (
          hasAudio && (
            <audio
              ref={(el) => {
                audio.current = el;
              }}
              src={talk.audioUrl}
              preload="metadata"
            />
          )
        )}
        {clip && (
          <div className="hook" style={{ fontFamily: fonts.heading }}>
            {clip.hook}
          </div>
        )}
        <div className="slide" style={{ borderColor: colors.accent, borderRadius: radius - 4 }}>
          <h3 style={{ fontFamily: fonts.heading }}>{slide.title}</h3>
          <ul>
            {slide.bullets.map((b) => (
              <li key={b.bulletId} className={visible.has(b.bulletId) ? "in" : ""}>
                <span style={{ background: colors.accent }} />
                {b.text}
              </li>
            ))}
          </ul>
        </div>
        <div className="caption" aria-live="polite">
          {group?.map((w, i) => (
            <span key={i} style={t >= w.start && t <= w.end + 0.12 ? { color: colors.bg, background: colors.accent } : undefined}>
              {w.text}
            </span>
          ))}
        </div>
        <div className="bar" style={{ background: colors.muted }}>
          <div style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%`, background: colors.accent }} />
        </div>
      </div>
      <div className="controls">
        <button onClick={toggle}>
          {playing ? "Pausa" : t >= end ? "Repetir" : "Reproducir"}
        </button>
        <span className="time">
          {(t - start).toFixed(1)} s / {(end - start).toFixed(1)} s
        </span>
      </div>
    </div>
  );
}
