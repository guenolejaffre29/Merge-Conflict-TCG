"""Polices du site web, allégées : Playfair Display réduite aux caractères du français, en WOFF2.

Lancer : python3 outils/polices-web.py
(fontTools et brotli nécessaires : python3 -m pip install fonttools brotli)

Les fichiers TTF de @expo-google-fonts/playfair-display pèsent 180 à 195 Ko chacun et le site attend
les trois avant de s'afficher (src/app/_layout.tsx). Le script garde le latin de base, le latin-1
(accents français), Œ, œ, Ÿ et la ponctuation typographique (guillemets, tirets, points de suspension,
espaces fines), et écrit assets/polices/<nom>.woff2, chargés par src/theme/polices.web.ts. Les
applications Android et iOS gardent les TTF complets (src/theme/polices.ts). Un caractère absent
(rare : nom de carte exotique tapé dans l'éditeur) s'affiche dans la police de secours du navigateur.
"""

from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

RACINE = Path(__file__).resolve().parent.parent
SOURCE = RACINE / 'node_modules' / '@expo-google-fonts' / 'playfair-display'
SORTIE = RACINE / 'assets' / 'polices'
POLICES = {
    'PlayfairDisplay_600SemiBold': '600SemiBold',
    'PlayfairDisplay_700Bold': '700Bold',
    'PlayfairDisplay_700Bold_Italic': '700Bold_Italic',
}
CARACTERES = (
    list(range(0x20, 0x7F))  # latin de base
    + list(range(0xA0, 0x100))  # latin-1 : accents, « », espace insécable
    + [0x152, 0x153, 0x178, 0x2BC]  # Œ œ Ÿ ʼ
    + list(range(0x2000, 0x2028))  # espaces fines, tirets, apostrophes et guillemets typographiques, …
    + list(range(0x2030, 0x203B))  # ‰ ‹ ›
    + [0x20AC, 0x2122, 0x2212]  # € ™ −
)


def main():
    SORTIE.mkdir(parents=True, exist_ok=True)
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = ['*']  # crénage et ligatures gardés
    options.name_IDs = ['*']
    options.notdef_outline = True
    for nom, dossier in POLICES.items():
        police = TTFont(SOURCE / dossier / f'{nom}.ttf')
        avant = (SOURCE / dossier / f'{nom}.ttf').stat().st_size
        sous_ensemble = subset.Subsetter(options)
        sous_ensemble.populate(unicodes=CARACTERES)
        sous_ensemble.subset(police)
        sortie = SORTIE / f'{nom}.woff2'
        police.flavor = 'woff2'
        police.save(sortie)
        print(f'{sortie.name} : {avant // 1024} Ko -> {sortie.stat().st_size // 1024} Ko')


if __name__ == '__main__':
    main()
