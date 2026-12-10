"""Recadre les illustrations du fichier Figma des cartes pour le jeu (assets/cartes/).

Lancer : python3 outils/illustrations-figma.py DOSSIER_DES_IMAGES_BRUTES
(Pillow nécessaire : python3 -m pip install pillow)

Le dossier contient les images d'origine posées dans Figma (calque « Illustration – image »),
chacune nommée par son empreinte SHA-1 : c'est l'« imageHash » de Figma. Pour chaque carte,
outils/illustrations-figma.txt donne le cadrage relevé dans Figma :
- forme `commune` : le cadre de l'illustration (546 × 370, ou l'arche des sorts) : Commune et
  Holographique (même cadrage), ou Alternative ;
- forme `plein` : image sur toute la carte (594 × 844) : Full Art, Alternative Full Art, Secrète
  et Légendaire (une carte n'a jamais deux de ces raretés à la fois) ;
- mode FILL (l'image couvre le calque, centrée) ou CROP (`a`, `tx`, `d`, `ty` : partie de l'image
  montrée, en fraction de sa largeur et de sa hauteur) ;
- position et taille du calque (x, y, w, h) dans son cadre (pw, ph), qui coupe ce qui dépasse.
Le script écrit assets/cartes/<id>.webp (commune) et assets/cartes/<id>-full-art.webp (plein), en WebP (un tiers plus léger que le JPEG), leurs
miniatures assets/cartes/mini/<même nom>.webp (moitié de la taille, pour les cartes petites à l'écran :
grilles, combat, decks), leurs versions minuscules assets/cartes/flou/<même nom>.webp (40 px de large,
pour les cartes floutées de la Collection, pas encore obtenues), puis src/components/carte/illustrationsFigma.ts. Une carte dont l'image brute manque garde son image
déjà recadrée dans assets/cartes/ : il suffit de fournir les images nouvelles. Après une modification dans Figma : relever le
nouveau cadrage (use_figma, `imageTransform` du calque), mettre à jour le .txt et relancer.
"""

import re
import sys
from pathlib import Path

from PIL import Image

RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / 'assets' / 'cartes'
CODE = RACINE / 'src' / 'components' / 'carte' / 'illustrationsFigma.ts'
QUALITE = 82
MINI = SORTIE / 'mini'
# Miniature : moitié de l'image (445 px de large pour une image pleine), assez pour une carte de
# 445 pixels d'écran ; au-delà, le jeu prend l'image entière (illustrationDe).
ECHELLE_MINI = 0.5
QUALITE_MINI = 78
# Version floue : les cartes pas encore obtenues de la Collection sont floutées (12 px de flou) ;
# une image de 40 px de large (moins d'1 Ko) y donne le même rendu que l'image entière.
FLOU = SORTIE / 'flou'
LARGEUR_FLOU = 40
QUALITE_FLOU = 60


def lire_manifeste():
    lignes = (RACINE / 'outils' / 'illustrations-figma.txt').read_text(encoding='utf-8').splitlines()
    for ligne in lignes:
        if not ligne.strip() or ligne.startswith('#'):
            continue
        id_, forme, empreinte, mode, *nombres = ligne.split('|')
        a, tx, d, ty, x, y, w, h, pw, ph = (float(n) for n in nombres)
        yield dict(id=id_, forme=forme, empreinte=empreinte, mode=mode,
                   a=a, tx=tx, d=d, ty=ty, x=x, y=y, w=w, h=h, pw=pw, ph=ph)


def visible(c):
    """Partie du calque visible dans son cadre, en fraction du calque (gauche, haut, droite, bas)."""
    return (
        max(0, -c['x']) / c['w'],
        max(0, -c['y']) / c['h'],
        min(c['w'], c['pw'] - c['x']) / c['w'],
        min(c['h'], c['ph'] - c['y']) / c['h'],
    )


def recadrer(image, c, echelle=1.5):
    """L'illustration telle que Figma la montre dans son cadre, à `echelle` fois sa taille."""
    image = image.convert('RGB')
    W, H = image.size
    g, t, d, b = visible(c)
    taille = (round((d - g) * c['w'] * echelle), round((b - t) * c['h'] * echelle))
    if c['mode'] == 'FILL':
        # L'image couvre le calque, centrée.
        k = max(c['w'] / W, c['h'] / H)
        a, d_ = c['w'] / (W * k), c['h'] / (H * k)
        tx, ty = (1 - a) / 2, (1 - d_) / 2
    else:
        a, d_, tx, ty = c['a'], c['d'], c['tx'], c['ty']
    boite = [(tx + g * a) * W, (ty + t * d_) * H, (tx + d * a) * W, (ty + b * d_) * H]
    # Figma laisse vide ce qui sort de l'image (quelques pixels au plus ici) : on reste dedans.
    boite = [min(max(v, 0), m) for v, m in zip(boite, (W, H, W, H))]
    return image.resize(taille, Image.LANCZOS, box=tuple(boite))


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    brutes = {f.name: f for f in Path(sys.argv[1]).iterdir() if f.is_file()}
    SORTIE.mkdir(parents=True, exist_ok=True)
    faites = {'commune': [], 'plein': []}
    for c in lire_manifeste():
        trouvees = [f for nom, f in brutes.items() if nom.startswith(c['empreinte'])]
        nom = c['id'] + ('-full-art' if c['forme'] == 'plein' else '') + '.webp'
        if not trouvees:
            if (SORTIE / nom).exists():
                # Image déjà recadrée lors d'un passage précédent : on la garde.
                faites[c['forme']].append(c['id'])
            else:
                print(f"Image absente pour {c['id']} ({c['forme']}) : {c['empreinte']}…")
            continue
        image = Image.open(trouvees[0])
        recadrer(image, c).save(SORTIE / nom, quality=QUALITE, method=6)
        faites[c['forme']].append(c['id'])
        print(f"{nom} ← {image.size[0]} × {image.size[1]}")

    # Miniatures, refaites quand l'image entière est plus récente.
    MINI.mkdir(parents=True, exist_ok=True)
    for forme, ids in faites.items():
        for i in ids:
            nom = i + ('-full-art' if forme == 'plein' else '')
            source, mini = SORTIE / f'{nom}.webp', MINI / f'{nom}.webp'
            if mini.exists() and mini.stat().st_mtime >= source.stat().st_mtime:
                continue
            image = Image.open(source)
            taille = (round(image.size[0] * ECHELLE_MINI), round(image.size[1] * ECHELLE_MINI))
            image.resize(taille, Image.LANCZOS).save(mini, quality=QUALITE_MINI, method=6)

    # Versions floues, refaites de même.
    FLOU.mkdir(parents=True, exist_ok=True)
    for forme, ids in faites.items():
        for i in ids:
            nom = i + ('-full-art' if forme == 'plein' else '')
            source, flou = SORTIE / f'{nom}.webp', FLOU / f'{nom}.webp'
            if flou.exists() and flou.stat().st_mtime >= source.stat().st_mtime:
                continue
            image = Image.open(source)
            taille = (LARGEUR_FLOU, max(1, round(image.size[1] * LARGEUR_FLOU / image.size[0])))
            image.resize(taille, Image.LANCZOS).save(flou, quality=QUALITE_FLOU, method=6)

    def table(nom, ids, suffixe, dossier='', ext='.webp'):
        def cle(i):
            return i if re.fullmatch(r'[A-Za-z_$][\w$]*', i) else f"'{i}'"

        lignes = [f"  {cle(i)}: require('../../../assets/cartes/{dossier}{i}{suffixe}{ext}')," for i in sorted(ids)]
        return f'export const {nom}: Record<string, ImageSourcePropType> = {{\n' + '\n'.join(lignes) + '\n};\n'

    CODE.write_text(
        '// Fichier écrit par outils/illustrations-figma.py : ne pas modifier à la main.\n'
        '// Illustrations du fichier Figma des cartes (calque « Illustration – image »).\n\n'
        "import type { ImageSourcePropType } from 'react-native';\n\n"
        '// Illustration dans un cadre : Commune, Holographique (même cadrage) et Alternative.\n'
        + table('ILLUSTRATIONS_COMMUNE', faites['commune'], '')
        + '\n// Illustration sur toute la carte : Full Art, Alternative Full Art, Secrète et Légendaire.\n'
        + table('ILLUSTRATIONS_FULL_ART', faites['plein'], '-full-art')
        + "\n// Miniatures des mêmes images (moitié de la taille), pour les cartes petites à l'écran.\n"
        + table('ILLUSTRATIONS_COMMUNE_MINI', faites['commune'], '', 'mini/', '.webp')
        + '\n'
        + table('ILLUSTRATIONS_FULL_ART_MINI', faites['plein'], '-full-art', 'mini/', '.webp')
        + "\n// Versions minuscules (40 px de large), pour les cartes floutées de la Collection.\n"
        + table('ILLUSTRATIONS_COMMUNE_FLOU', faites['commune'], '', 'flou/', '.webp')
        + '\n'
        + table('ILLUSTRATIONS_FULL_ART_FLOU', faites['plein'], '-full-art', 'flou/', '.webp'),
        encoding='utf-8',
    )
    print(f"{len(faites['commune'])} dans un cadre, {len(faites['plein'])} pleines.")


if __name__ == '__main__':
    main()
