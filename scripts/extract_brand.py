"""Prototipo de "marca desde las slides": PDF -> brand.json + slides.json.

Uso: python -I scripts/extract_brand.py <slides.pdf> <carpeta_salida>

Determinista, sin modelo: lee las fuentes declaradas en el PDF y los colores
de relleno de los operadores `rg` del contenido, y los ordena por frecuencia.
La versión del producto hará lo mismo en el navegador con pdf.js.
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path

from pypdf import PdfReader

COLOR_RE = re.compile(rb"([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+(rg|RG)\b")


def hexcolor(r: float, g: float, b: float) -> str:
    return "#{:02x}{:02x}{:02x}".format(*(round(max(0, min(1, c)) * 255) for c in (r, g, b)))


def luminance(h: str) -> float:
    r, g, b = (int(h[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def saturation(h: str) -> float:
    r, g, b = (int(h[i : i + 2], 16) / 255 for i in (1, 3, 5))
    mx, mn = max(r, g, b), min(r, g, b)
    return 0 if mx == 0 else (mx - mn) / mx


def clean_font(name: str) -> str:
    name = name.lstrip("/")
    name = re.sub(r"^[A-Z]{6}\+", "", name)  # prefijo de subset
    return re.split(r"[-,]", name)[0]


def main(pdf_path: str, out_dir: str) -> None:
    reader = PdfReader(pdf_path)
    colors: Counter[str] = Counter()
    fonts: Counter[str] = Counter()
    slides = []

    for i, page in enumerate(reader.pages, start=1):
        data = page.get_contents().get_data() if page.get_contents() else b""
        for m in COLOR_RE.finditer(data):
            colors[hexcolor(*(float(x) for x in m.groups()[:3]))] += 1
        res = page.get("/Resources") or {}
        for f in (res.get("/Font") or {}).values():
            base = f.get_object().get("/BaseFont")
            if base:
                fonts[clean_font(str(base))] += 1

        lines = [l.strip() for l in (page.extract_text() or "").splitlines() if l.strip()]
        # Primera línea tipo "02 — El problema" es la sección; la siguiente, el título.
        section = lines[0] if lines and re.match(r"^\d{2}\s*[—-]", lines[0]) else None
        body = lines[1:] if section else lines
        title = body[0] if body else f"Slide {i}"
        bullets = [l for l in body[1:] if 3 <= len(l) <= 90][:8]
        slides.append({"id": f"s{i}", "section": section, "title": title, "bullets": bullets})

    ranked = [c for c, _ in colors.most_common(40)]
    dark = sorted([c for c in ranked if luminance(c) < 0.2], key=lambda c: -colors[c])
    light = sorted([c for c in ranked if luminance(c) > 0.75], key=lambda c: -colors[c])
    vivid = sorted([c for c in ranked if saturation(c) > 0.45 and 0.2 <= luminance(c) <= 0.8], key=lambda c: -colors[c])
    mid = [c for c in ranked if c not in dark + light + vivid]

    font_list = [f for f, _ in fonts.most_common()]
    brand = {
        "source": Path(pdf_path).name,
        "colors": {
            "bg": dark[0] if dark else "#111111",
            "fg": light[0] if light else "#f5f5f5",
            "accent": vivid[0] if vivid else "#ff7a45",
            "accent2": vivid[1] if len(vivid) > 1 else None,
            "muted": mid[0] if mid else "#888888",
        },
        "fonts": {
            "heading": font_list[0] if font_list else None,
            "body": font_list[1] if len(font_list) > 1 else None,
            "mono": next((f for f in font_list if "mono" in f.lower()), None),
            "all": font_list,
        },
        "palette_ranked": ranked[:12],
    }

    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    (out / "brand.json").write_text(json.dumps(brand, ensure_ascii=False, indent=2), encoding="utf-8")
    (out / "slides.json").write_text(json.dumps(slides, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(brand, ensure_ascii=False, indent=2))
    print(f"{len(slides)} slides -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
