#!/usr/bin/env python3
"""Sachet de la Saint-Valentin : ruban or en satin cuit dans l'image et sceau de cire.

    python3 outils/saint-valentin.py assets/booster.webp assets/saint-valentin

Reprend le rendu du satin de outils/noel-ruban.py (mêmes cotes, même lumière) avec d'autres
matières, et ajoute un sceau de cire en forme de cœur. Écrit dans le dossier donné :
- booster-or.webp : le sachet avec le ruban or cuit dedans ;
- sceau.webp et sceau-ombre.webp : le sceau de cire rouge frappé d'un cœur.
"""

import importlib.util
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

ici = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('noel_ruban', os.path.join(ici, 'noel-ruban.py'))
ruban = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ruban)

#                      albedo               reflet              force, part du décor reflété
ruban.MATIERES['cire'] = ((0.55, 0.03, 0.08), (1.0, 0.80, 0.80), 0.55, 0.0)

flou = ruban.flou


def coeur(cx, cy, r, n=200):
    """Contour d'un cœur centré, de « rayon » r."""
    t = np.linspace(0, 2 * np.pi, n)
    x = 16 * np.sin(t) ** 3
    y = -(13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t))
    return list(zip(cx + x * r / 17, cy + y * r / 17 - r * 0.05))


def masque(forme, w, h, sur=4):
    im = Image.new('L', (w * sur, h * sur), 0)
    ImageDraw.Draw(im).polygon([(x * sur, y * sur) for x, y in forme], fill=255)
    return np.asarray(im.resize((w, h), Image.LANCZOS)).astype(float) / 255


def sceau(w=360, h=360):
    """Sceau de cire : galette irrégulière, bord en bourrelet, creux frappé et cœur en relief."""
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    cx, cy = w / 2, h / 2
    a = np.arctan2(yy - cy, xx - cx)
    d = np.hypot(xx - cx, yy - cy)
    # Bord irrégulier : la cire a coulé.
    rng = np.random.default_rng(14)
    bosses = sum(rng.uniform(0.01, 0.035) * np.sin(k * a + rng.uniform(0, 6.3)) for k in (3, 5, 7, 11, 17))
    rayon = w * 0.43 * (1 + bosses)
    dedans = np.clip((rayon - d) / 1.5, 0, 1)
    r = d / rayon
    # Hauteur : bourrelet du bord, creux plat de la frappe, cœur en relief dans le creux.
    hauteur = np.where(r < 0.72, 0.35, 0.35 + 0.65 * np.sin(np.clip((r - 0.72) / 0.28, 0, 1) * np.pi) ** 0.8)
    hauteur = hauteur * (1 - np.clip((r - 0.93) / 0.07, 0, 1) * 0.9)
    m_coeur = masque(coeur(cx, cy + w * 0.02, w * 0.25), w, h)
    hauteur = hauteur + flou(m_coeur * 255, 3) / 255 * 0.5
    # Un cercle fin gravé autour du cœur.
    anneau = np.exp(-((r - 0.66) / 0.012) ** 2) * 0.12
    hauteur = flou((hauteur - anneau) * 255, 2) / 255
    gy, gx = np.gradient(hauteur)
    k = 9.0
    c = ruban.ombrer(-gx * k, -gy * k, np.ones_like(gx), 'cire')
    # Cire un peu translucide sur les bords minces, plus sombre dans le creux.
    c = c * (0.92 + 0.08 * np.clip(hauteur, 0, 1))[..., None]
    rgba = np.dstack([np.clip(c, 0, 255), dedans * 255]).astype(np.uint8)
    ombre = flou(dedans * 255, 8)
    ombre_rgba = np.dstack([np.full((h, w, 3), 18), ombre * 0.6]).astype(np.uint8)
    return rgba, ombre_rgba


def main(source, dossier):
    os.makedirs(dossier, exist_ok=True)
    im = ruban.sachet(source, 'or')
    Image.fromarray(im, 'RGBA').save(f'{dossier}/booster-or.webp', 'WEBP', quality=90, method=6)
    s, o = sceau()
    Image.fromarray(s, 'RGBA').save(f'{dossier}/sceau.webp', 'WEBP', quality=92, method=6)
    Image.fromarray(o, 'RGBA').save(f'{dossier}/sceau-ombre.webp', 'WEBP', quality=85, method=6)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
