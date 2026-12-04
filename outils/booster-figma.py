#!/usr/bin/env python3
"""Image du sachet de booster (assets/booster.webp) à partir de l'export Figma.

Dans le Figma (page 1), exporter le cadre « Booster – Face avant (nouveau logo) » en PNG à l'échelle 2 : l'export
contient le fond gris et l'ombre du cadre autour du sachet. Le script en découpe le sachet
(1280 × 2160), y cuit le relief (tranches qui fuient dans l'ombre, léger reflet, ombre sous les
soudures), détoure les bords crantés et enregistre un WebP de 768 × 1296.

    python3 outils/booster-figma.py export.png assets/booster.webp

Le cadrage (72, 40) correspond à l'ombre du cadre dans le Figma au 2026-12-02 : si elle change,
chercher le premier pixel violet de l'export et ajuster DECOUPE.
"""

import math
import sys

from PIL import Image, ImageDraw

DECOUPE = (72, 40, 1352, 2200)
L, H = 640, 1080  # cotes du sachet dans le Figma


def colonne(u: float) -> float:
    d = min(u, 1 - u)
    sombre = 0.55 + 0.45 * min(1, d / 0.16) ** 0.7
    clair = 1 + 0.10 * math.exp(-(((u - 0.40) / 0.12) ** 2))
    return sombre * clair


def ligne(y: float) -> float:
    v = 1.0
    if 70 < y < 190:
        v *= 0.70 + 0.30 * ((y - 70) / 120) ** 0.8
    if 880 < y < 1010:
        v *= 0.68 + 0.32 * ((1010 - y) / 130) ** 0.8
    return v


def contour() -> list[tuple[float, float]]:
    pts = [(0, 10)]
    for x in range(0, L, 20):
        pts += [(x + 10, 0), (x + 20, 10)]
    pts.append((L, H - 10))
    for x in range(L, 0, -20):
        pts += [(x - 10, H), (x - 20, H - 10)]
    return pts


def main(entree: str, sortie: str) -> None:
    image = Image.open(entree).convert("RGB").crop(DECOUPE)
    w, h = image.size
    cols = [colonne(x / (w - 1)) for x in range(w)]
    lignes = [ligne(y * L / w) for y in range(h)]
    src, res = image.load(), Image.new("RGB", (w, h))
    dst = res.load()
    for y in range(h):
        for x in range(w):
            k = cols[x] * lignes[y]
            r, g, b = src[x, y]
            dst[x, y] = (min(255, int(r * k)), min(255, int(g * k)), min(255, int(b * k)))
    s = 4
    masque = Image.new("L", (L * s, H * s), 0)
    ImageDraw.Draw(masque).polygon([(x * s, y * s) for x, y in contour()], fill=255)
    res = res.convert("RGBA")
    res.putalpha(masque.resize((w, h), Image.LANCZOS))
    res.resize((768, 1296), Image.LANCZOS).save(sortie, "WEBP", quality=88, method=6)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
