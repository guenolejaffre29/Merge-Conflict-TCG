"""Fabrique le logo et les icônes de l'appli (assets/) à partir du logo définitif du Figma.

Le logo est le médaillon du dos de carte (Figma, page 1, « Dos de carte » > « Emblème (logo C) »).
Deux rendus en sont exportés du Figma à 1488 × 1488 (×4), fond transparent, dans outils/logo/ :
  - logo-complet.png : médaillon avec « MERGE CONFLICT » et « TCG » (cadre « Logo – complet (appli) ») ;
  - logo-icone.png : médaillon avec la branche seule, plus grande (cadre « Logo – icône (appli) »).
Si le logo change dans le Figma, réexporter ces deux cadres au même format puis relancer :
  python3 outils/logo-figma.py
"""

from pathlib import Path

import numpy as np
from PIL import Image

RACINE = Path(__file__).resolve().parent.parent
ASSETS = RACINE / 'assets'
SOURCES = Path(__file__).resolve().parent / 'logo'

complet = Image.open(SOURCES / 'logo-complet.png').convert('RGBA')
icone = Image.open(SOURCES / 'logo-icone.png').convert('RGBA')
COTE = complet.width  # 1488 ; 1 px du Figma = 4 px ici

# Cercle doré plein, sans le pointillé extérieur (illisible en petit) : rayon 170 du Figma sur 186.
MARGE_POINTILLE = round(COTE * (186 - 171) / 372)
def sans_pointille(image: Image.Image) -> Image.Image:
    """Garde le disque jusqu'au bord extérieur du cercle doré, et recadre dessus."""
    y, x = np.mgrid[0:COTE, 0:COTE]
    garde = np.hypot(x - COTE / 2 + 0.5, y - COTE / 2 + 0.5) <= COTE / 2 - MARGE_POINTILLE
    pixels = np.asarray(image).copy()
    pixels[..., 3] = pixels[..., 3] * garde
    image = Image.fromarray(pixels, 'RGBA')
    return image.crop((MARGE_POINTILLE, MARGE_POINTILLE, COTE - MARGE_POINTILLE, COTE - MARGE_POINTILLE))


icone_sans_pointille = sans_pointille(icone)


def reduire(image: Image.Image, taille: int) -> Image.Image:
    return image.resize((taille, taille), Image.LANCZOS)


def fond_nuit(taille: int) -> Image.Image:
    """Fond opaque des icônes : dégradé radial violet sombre, comme le ciel du jeu."""
    y, x = np.mgrid[0:taille, 0:taille] / taille
    d = np.clip(np.hypot(x - 0.5, y - 0.45) / 0.7, 0, 1)[..., None]
    centre, bord = np.array([0x3A, 0x1B, 0x4D]), np.array([0x16, 0x09, 0x20])
    pixels = centre * (1 - d) + bord * d
    return Image.fromarray(pixels.astype(np.uint8), 'RGB').convert('RGBA')


def poser(fond: Image.Image, image: Image.Image, taille: int) -> Image.Image:
    fond = fond.copy()
    petite = reduire(image, taille)
    decalage = ((fond.width - taille) // 2, (fond.height - taille) // 2)
    fond.alpha_composite(petite, decalage)
    return fond


def enregistrer(image: Image.Image, nom: str, **options) -> None:
    image.save(ASSETS / nom, **options)
    print(f'assets/{nom} ({image.width} × {image.height})')


# Écran de démarrage (fond transparent, couleur de fond dans app.json) et écran d'accueil animé.
enregistrer(reduire(complet, 1024), 'splash-icon.png', optimize=True)
enregistrer(reduire(complet, 540), 'logo.webp', quality=90, method=6)
# Bandeau en haut des onglets (affiché à 44 px au plus, net sur les écrans ×3).
enregistrer(reduire(icone_sans_pointille, 144), 'logo-icone.webp', quality=90, method=6)

# Icône de l'appli (iOS, opaque) : médaillon entier sur le fond de nuit.
enregistrer(poser(fond_nuit(1024), icone, 880).convert('RGB'), 'icon.png', optimize=True)
# Onglet du navigateur.
enregistrer(reduire(icone_sans_pointille, 48), 'favicon.png', optimize=True)
# Android : le premier plan doit tenir dans le cercle central (66 % de l'image).
enregistrer(poser(Image.new('RGBA', (512, 512)), icone_sans_pointille, 330), 'android-icon-foreground.png', optimize=True)
enregistrer(fond_nuit(512).convert('RGB'), 'android-icon-background.png', optimize=True)

# Android monochrome : la branche seule, en blanc sur transparent.
r = COTE / 2
y, x = np.mgrid[0:COTE, 0:COTE]
dedans = np.hypot(x - r + 0.5, y - r + 0.5) < COTE * 160 / 372
pixels = np.asarray(icone).astype(float)
lumiere = pixels[..., :3].mean(axis=2)
alpha = np.clip((lumiere - 70) / 60, 0, 1) * (pixels[..., 3] / 255) * dedans
blanc = np.zeros((COTE, COTE, 4), np.uint8)
blanc[..., :3] = 255
blanc[..., 3] = (alpha * 255).astype(np.uint8)
branche = Image.fromarray(blanc, 'RGBA')
branche = branche.crop(branche.getbbox())
cote = max(branche.size)
carre = Image.new('RGBA', (cote, cote))
carre.alpha_composite(branche, ((cote - branche.width) // 2, (cote - branche.height) // 2))
enregistrer(poser(Image.new('RGBA', (432, 432)), carre, 200), 'android-icon-monochrome.png', optimize=True)
