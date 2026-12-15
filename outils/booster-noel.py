#!/usr/bin/env python3
"""Sachet de Noël (assets/booster-noel.webp) : le sachet du jeu avec un ruban de cadeau argenté
cuit dedans, qui suit le relief du sachet (tranches sombres, soudures striées, bords crantés)
et laisse une ombre douce sur l'aluminium, plus un peu de givre dans les coins.

    python3 outils/booster-noel.py assets/booster.webp assets/booster-noel.webp

Le nœud, la neige posée sur le haut et le reflet qui suit l'inclinaison sont dessinés par le jeu
(`src/noel/`), aux mêmes cotes que RUBAN_V et RUBAN_H.
"""

import sys

import numpy as np
from PIL import Image, ImageFilter

# Cotes en part de la taille du sachet (les mêmes que dans src/noel/noel.tsx).
RUBAN_V = 0.20  # centre du ruban vertical, en part de la largeur
RUBAN_H = 0.80  # centre du ruban horizontal, en part de la hauteur
EPAISSEUR = 0.068  # épaisseur du ruban, en part de la largeur

ARGENT = np.array([226, 232, 242], dtype=float)

# Pastille « 5 CARTES » (cotes du WebP 768 × 1296), déplacée à droite du ruban vertical.
PASTILLE = (56, 1118, 190, 1162)
PASTILLE_X = 206


def flou(tab: np.ndarray, rayon: float) -> np.ndarray:
    im = Image.fromarray(np.clip(tab, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(rayon))).astype(float)


def satin(t: np.ndarray) -> np.ndarray:
    """Profil de lumière à travers le ruban (t de 0 à 1) : bords repliés plus sombres, bande claire."""
    base = 0.62 + 0.38 * np.sin(np.pi * np.clip(t, 0, 1)) ** 0.5
    bords = 1 - 0.35 * (np.exp(-((t - 0.06) / 0.03) ** 2) + np.exp(-((t - 0.94) / 0.03) ** 2))
    milieu = 1 - 0.10 * np.exp(-((t - 0.5) / 0.015) ** 2)
    reflet = 1 + 0.22 * np.exp(-((t - 0.32) / 0.08) ** 2)
    return base * bords * milieu * reflet


def main(source: str, sortie: str) -> None:
    im = np.asarray(Image.open(source).convert('RGBA')).astype(float)
    H, W = im.shape[:2]
    rgb, alpha = im[:, :, :3].copy(), im[:, :, 3]
    x0, y0, x1, y1 = PASTILLE
    pastille = rgb[y0:y1, x0:x1].copy()
    # Fond rayé en diagonale (/) : un morceau décalé le long des rayures le remplace.
    rgb[y0:y1, x0:x1] = rgb[y0 - 70:y1 - 70, x0 + 70:x1 + 70]
    rgb[y0:y1, PASTILLE_X:PASTILLE_X + (x1 - x0)] = pastille
    lum = rgb.mean(axis=2)

    # Relief du sachet : grandes ombres (tranches, soudures) et stries fines des soudures.
    grand = flou(lum, 22)
    ref = np.median(grand[int(H * 0.3):int(H * 0.7), int(W * 0.3):int(W * 0.7)])
    relief = np.clip(grand / ref, 0.40, 1.25) ** 1.15
    stries = lum - flou(lum, 3)
    soudure = np.zeros((H, W))
    soudure[: int(H * 0.075)] = 1
    soudure[int(H * 0.935):] = 1
    soudure = flou(soudure * 255, 6) / 255

    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    e = EPAISSEUR * W
    tv = (xx - (RUBAN_V * W - e / 2)) / e
    th = (yy - (RUBAN_H * H - e / 2)) / e
    dans_v = (tv >= 0) & (tv <= 1)
    dans_h = (th >= 0) & (th <= 1)

    # Ombre du ruban sur l'aluminium (décalée vers le bas à droite).
    masque = (dans_v | dans_h).astype(float) * 255
    decale = np.roll(np.roll(masque, 5, axis=0), 4, axis=1)
    ombre = flou(decale, 7) / 255
    rgb = rgb * (1 - 0.45 * ombre[:, :, None] * (1 - masque[:, :, None] / 255))

    def ruban(t: np.ndarray) -> np.ndarray:
        lumiere = satin(t) * relief + soudure * stries * 0.018
        # Un peu de la couleur du sachet se reflète dans l'argent.
        return (ARGENT[None, None, :] * 0.9 + rgb * 0.1) * lumiere[:, :, None]

    rv = ruban(tv)
    rh = ruban(th)
    # Le ruban horizontal passe par-dessus le vertical : petite ombre là où il le croise.
    ombre_croise = np.clip(1 - 0.35 * np.exp(-(((yy - (RUBAN_H * H + e / 2 + 4)) / 5) ** 2)), 0, 1)
    rv = rv * ombre_croise[:, :, None]
    rgb = np.where(dans_v[:, :, None], rv, rgb)
    rgb = np.where(dans_h[:, :, None], rh, rgb)

    # Givre dans les coins : voile bleuté et fines taches blanches, sans toucher au logo du centre.
    rng = np.random.default_rng(12)
    coins = np.zeros((H, W))
    for cx, cy in ((0, 0), (W, 0), (0, H), (W, H)):
        d = np.sqrt(((xx - cx) / W) ** 2 + ((yy - cy) / H) ** 2)
        coins = np.maximum(coins, np.clip(1 - d / 0.32, 0, 1) ** 2)
    grain = flou(rng.random((H, W)) * 255, 1.2) / 255
    cristaux = np.clip((grain - 0.53) * 9, 0, 1) * coins
    givre = np.clip(coins * 0.32 + cristaux * 0.55, 0, 0.75)
    teinte = np.array([225, 238, 255], dtype=float)
    rgb = rgb * (1 - givre[:, :, None]) + teinte[None, None, :] * givre[:, :, None]

    out = np.dstack([np.clip(rgb, 0, 255), alpha]).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(sortie, 'WEBP', quality=90, method=6)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
