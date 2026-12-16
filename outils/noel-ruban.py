#!/usr/bin/env python3
"""Ruban et nœud de Noël du sachet, rendus comme du vrai satin (essai local).

    python3 outils/noel-ruban.py assets/booster.webp assets/noel argent|rouge|or

Écrit dans le dossier donné :
- booster-noel-<matière>.webp : le sachet avec le ruban cuit dedans (ombre douce, plis près du
  nœud, ruban qui se pince et s'assombrit en passant les bords, reflet satiné qui ondule) ;
- noeud-<matière>.webp et noeud-ombre.webp : le nœud seul (posé par le jeu, en relief) et son ombre.

Éclairage : lumière en haut à gauche, devant. Les normales viennent d'un profil bombé à travers le
ruban, d'ondulations le long du ruban et du relief du sachet ; reflet de Blinn-Phong (étroit + large).
"""

import math
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RUBAN_V = 0.20
RUBAN_H = 0.80
EPAISSEUR = 0.056

MATIERES = {
    #          albedo                 reflet              force du reflet, part du décor reflété
    'argent': ((0.62, 0.65, 0.72), (1.0, 1.0, 1.0), 0.95, 0.22),
    'rouge': ((0.56, 0.05, 0.10), (1.0, 0.72, 0.72), 0.55, 0.06),
    'or': ((0.78, 0.56, 0.18), (1.0, 0.92, 0.66), 0.85, 0.10),
}

LUMIERE = np.array([-0.45, -0.65, 0.95])
LUMIERE = LUMIERE / np.linalg.norm(LUMIERE)
VUE = np.array([0.0, 0.0, 1.0])
DEMI = (LUMIERE + VUE) / np.linalg.norm(LUMIERE + VUE)


def flou(tab, rayon):
    im = Image.fromarray(np.clip(tab, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(rayon))).astype(float)


def bruit_long(h, w, axe, graine, etire=40):
    """Bruit étiré le long d'un axe : les fibres du satin."""
    rng = np.random.default_rng(graine)
    b = rng.random((h, w)) * 255
    im = Image.fromarray(b.astype(np.uint8))
    if axe == 'v':
        im = im.resize((w, max(1, h // etire)), Image.BILINEAR).resize((w, h), Image.BICUBIC)
    else:
        im = im.resize((max(1, w // etire), h), Image.BILINEAR).resize((w, h), Image.BICUBIC)
    return (np.asarray(im).astype(float) / 255 - 0.5)


def ombrer(nx, ny, nz, matiere, relief=1.0, decor=None):
    albedo, reflet, force, part = MATIERES[matiere]
    n = np.stack([nx, ny, nz], axis=-1)
    n = n / np.linalg.norm(n, axis=-1, keepdims=True)
    diffus = np.clip(n @ LUMIERE, 0, 1)
    nh = np.clip(n @ DEMI, 0, 1)
    spec = force * (0.75 * nh ** 60 + 0.30 * nh ** 9)
    base = np.array(albedo)[None, None, :] * (0.22 + 0.78 * diffus[..., None])
    if decor is not None:
        base = base * (1 - part) + decor / 255 * part * (0.4 + 0.6 * diffus[..., None])
    couleur = base * np.asarray(relief)[..., None] if np.ndim(relief) else base * relief
    couleur = couleur + np.array(reflet)[None, None, :] * spec[..., None]
    return np.clip(couleur * 255, 0, 255)


def sachet(source, matiere):
    im = np.asarray(Image.open(source).convert('RGBA')).astype(float)
    H, W = im.shape[:2]
    rgb, alpha = im[:, :, :3].copy(), im[:, :, 3]
    # « 5 CARTES » passe à droite du ruban vertical.
    x0, y0, x1, y1 = 56, 1118, 190, 1162
    pastille = rgb[y0:y1, x0:x1].copy()
    rgb[y0:y1, x0:x1] = rgb[y0 - 70:y1 - 70, x0 + 70:x1 + 70]
    rgb[y0:y1, 200:200 + (x1 - x0)] = pastille

    lum = rgb.mean(axis=2)
    grand = flou(lum, 20)
    ref = np.median(grand[int(H * .3):int(H * .7), int(W * .3):int(W * .7)])
    relief = np.clip(grand / ref, 0.45, 1.2) ** 0.9
    # Pente du sachet (bombé, soudures) : elle penche les normales du ruban.
    gy, gx = np.gradient(flou(lum, 10))
    stries = lum - flou(lum, 2.5)
    soudure = np.zeros((H, W))
    soudure[: int(H * .075)] = 1
    soudure[int(H * .935):] = 1
    soudure = flou(soudure * 255, 5) / 255

    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    e0 = EPAISSEUR * W
    cx, cy = RUBAN_V * W, RUBAN_H * H

    def ruban(axe):
        if axe == 'v':
            s, travers, centre, long_total, bord_dist = yy, xx, cx, H, np.minimum(yy, H - yy) / H
        else:
            s, travers, centre, long_total, bord_dist = xx, yy, cy, W, np.minimum(xx, W - xx) / W
        # Le ruban se pince un peu en passant les bords du sachet (il tourne derrière).
        pince = np.clip(bord_dist / 0.07, 0, 1)
        e = e0 * (0.86 + 0.14 * pince)
        # Légère courbe : le ruban suit le bombé du sachet.
        decal = 2.0 * np.sin(np.pi * s / long_total)
        u = (travers - (centre + decal - e / 2)) / e
        dedans = (u >= 0) & (u <= 1)
        # Bord net mais anticrénelé.
        bord = np.clip(np.minimum(u, 1 - u) * e, 0, 1)
        fibres = bruit_long(H, W, axe, 3 if axe == 'v' else 4)
        ondes = 0.16 * np.sin(s / 95 + (1.3 if axe == 'v' else 0.2)) + 0.07 * np.sin(s / 31 + 2) + 0.012 * fibres
        a = (np.clip(u, 0, 1) - 0.5) * 0.45 + ondes
        # Plis qui convergent vers le nœud.
        d = np.hypot(xx - cx, yy - cy)
        plis = np.exp(-((d / (W * 0.13)) ** 2)) * 0.35 * np.sin(np.arctan2(yy - cy, xx - cx) * 9)
        a = a + plis
        tourne = (1 - pince) * 0.9  # vers les bords, la surface fuit
        if axe == 'v':
            nx, ny = np.sin(a) - gx * 0.04, -gy * 0.04 + np.sign(yy - H / 2) * tourne
        else:
            nx, ny = -gx * 0.04 + np.sign(xx - W / 2) * tourne, np.sin(a) - gy * 0.04
        nz = np.cos(a)
        couleur = ombrer(nx, ny, nz, matiere, relief * (1 - 0.25 * (1 - pince)), decor=rgb)
        couleur = couleur * (1 + soudure[..., None] * stries[..., None] * 0.012)
        # Liserés tissés le long des bords.
        lisere = np.exp(-((np.minimum(u, 1 - u) * e - 2.2) / 0.9) ** 2) * 0.18
        couleur = couleur * (1 - lisere[..., None])
        return dedans, bord, couleur

    dv, bv, cv = ruban('v')
    dh, bh, ch = ruban('h')

    # Ombres : de contact (serrée) et portée (douce, vers le bas à droite).
    masque = np.maximum(dv * bv, dh * bh) * 255
    contact = flou(masque, 2) / 255
    portee = flou(np.roll(np.roll(masque, 6, 0), 4, 1), 7) / 255
    sombre = 1 - (0.30 * contact + 0.40 * portee) * (1 - masque / 255)
    rgb = rgb * sombre[..., None]

    # Le ruban horizontal passe sur le vertical : ombre de l'un sur l'autre.
    sur_v = flou(np.roll(dh * bh * 255, 5, 0), 4) / 255
    cv = cv * (1 - 0.45 * sur_v[..., None] * (1 - dh[..., None]))

    rgb = rgb * (1 - (dv * bv)[..., None]) + cv * (dv * bv)[..., None]
    rgb = rgb * (1 - (dh * bh)[..., None]) + ch * (dh * bh)[..., None]
    return np.dstack([np.clip(rgb, 0, 255), alpha]).astype(np.uint8)


# ---------- Nœud ----------

def boucle(cote, w, h):
    """Contour d'une boucle en goutte, du centre vers un côté."""
    cx, cy = w / 2, h * 0.42
    pts = []
    for i in range(80):
        t = i / 79 * 2 * math.pi
        r = 0.5 * (1 - math.cos(t))  # 0 au centre, 1 au bout
        x = cx + cote * (r ** 0.9) * w * 0.44
        y = cy - math.sin(t) * h * 0.26 * (0.35 + 0.65 * r) - r * h * 0.06
        pts.append((x, y))
    return pts


def pan(cote, w, h):
    """Pan du ruban qui retombe, coupé en queue d'aronde (dessiné à droite, retourné pour la gauche)."""
    cx, cy = w / 2, h * 0.42
    lx, ly, l = cx + w * 0.25, h * 0.86, w * 0.085
    pts = [(cx - l * 0.6, cy), (cx + l * 0.6, cy), (lx + l, ly - h * 0.03), (lx + l * 0.1, ly - h * 0.11), (lx - l, ly + h * 0.01)]
    return pts if cote > 0 else [(2 * cx - x, y) for x, y in pts]


def couche(forme, w, h, sur=4):
    im = Image.new('L', (w * sur, h * sur), 0)
    ImageDraw.Draw(im).polygon([(x * sur, y * sur) for x, y in forme], fill=255)
    return np.asarray(im.resize((w, h), Image.LANCZOS)).astype(float) / 255


def noeud(matiere, w=520, h=420):
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    cx, cy = w / 2, h * 0.42
    rgb = np.zeros((h, w, 3))
    alpha = np.zeros((h, w))

    def poser(masque, couleur, ombre_dessous=True):
        nonlocal rgb, alpha
        if ombre_dessous:
            occ = flou(masque * 255, 6) / 255
            rgb = rgb * (1 - 0.45 * occ[..., None])
        rgb = rgb * (1 - masque[..., None]) + couleur * masque[..., None]
        alpha = np.maximum(alpha, masque)

    # Pans : ruban plat qui se tord (le reflet change de côté le long du pan).
    for cote in (-1, 1):
        m = couche(pan(cote, w, h), w, h)
        s = (yy - cy) / (h * 0.55)
        dirx = cote * 0.25
        u = ((xx - cx - dirx * (yy - cy) * 1.0) / (w * 0.17)) * cote + 0.5
        torsion = np.sin(s * 3.2 + (0.6 if cote > 0 else 1.9)) * 0.55
        a = (np.clip(u, 0, 1) - 0.5) * 1.1 + torsion
        c = ombrer(np.sin(a) * 0.9, -0.12 + 0 * a, np.cos(a), matiere)
        c = c * (0.75 + 0.25 * np.clip(1 - s, 0, 1))[..., None]
        poser(m, c, ombre_dessous=False)

    # Boucles : ruban plat replié en goutte. Plis qui partent du nœud, bord qui tourne vers
    # l'extérieur, et une fente sombre (l'ouverture de la boucle) près du nœud.
    for cote in (-1, 1):
        m = couche(boucle(cote, w, h), w, h)
        dx, dy = xx - cx, yy - cy
        r = np.clip(np.hypot(dx, dy) / (w * 0.44), 0, 1)
        phi = np.arctan2(dy, dx * cote)
        lisse = flou(m * 255, 6) / 255
        gy, gx = np.gradient(lisse)
        g = np.hypot(gx, gy) + 1e-6
        bord = np.clip(1 - (lisse - 0.5) * 2.2, 0, 1)
        pli = 0.42 * np.sin(phi * 6.5 + 0.8 * cote) * np.clip(1 - r, 0, 1) ** 0.6 + 0.12 * np.sin(phi * 15) * (1 - r)
        tx, ty = -np.sin(phi) * cote, np.cos(phi)
        nx = tx * np.sin(pli) - gx / g * bord * 0.85
        ny = ty * np.sin(pli) - gy / g * bord * 0.85
        c = ombrer(nx, ny, np.cos(pli) * (1 - 0.5 * bord) + 0.05, matiere)
        # Ouverture de la boucle : fente sombre, douce, près du nœud.
        ox, oy = cx + cote * w * 0.2, cy + h * 0.035
        fente = np.exp(-(((xx - ox) / (w * 0.12)) ** 2 + ((yy - oy) / (h * 0.035)) ** 2) * 2.2)
        c = c * (1 - 0.6 * fente[..., None])
        pres = np.clip(1 - np.abs(dx) / (w * 0.1), 0, 1)
        c = c * (1 - 0.35 * pres[..., None])
        poser(m, c)

    # Nœud central : un bout de ruban serré, bombé, avec deux plis.
    m = couche([(cx - 30, cy - 28), (cx + 30, cy - 30), (cx + 34, cy + 26), (cx - 32, cy + 28)], w, h)
    hauteur = flou(m * 255, 9) / 255
    gy, gx = np.gradient(hauteur)
    c = ombrer(-gx * 7, -gy * 7, np.ones_like(gx), matiere)
    for k in (-11, 12):
        c = c * (1 - 0.3 * np.exp(-((xx - cx - k - (yy - cy) * 0.1) / 2) ** 2)[..., None] * m[..., None])
    poser(m, c)

    noeud_rgba = np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)
    ombre = flou(alpha * 255, 7)
    ombre_rgba = np.dstack([np.full((h, w, 3), 18), ombre * 0.55]).astype(np.uint8)
    return noeud_rgba, ombre_rgba


def main(source, dossier, matiere):
    Image.fromarray(sachet(source, matiere), 'RGBA').save(f'{dossier}/booster-noel-{matiere}.webp', 'WEBP', quality=90, method=6)
    n, o = noeud(matiere)
    Image.fromarray(n, 'RGBA').save(f'{dossier}/noeud-{matiere}.webp', 'WEBP', quality=92, method=6)
    Image.fromarray(o, 'RGBA').save(f'{dossier}/noeud-ombre.webp', 'WEBP', quality=85, method=6)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
