# Graphisme

Le style vient des cartes d'exemple que Mity a montrées le 2026-09-30 (maquettes de Kamp et Général Kamp). Les couleurs vivent dans [src/theme/theme.ts](../src/theme/theme.ts) : on les change là, pas dans les écrans.

## Les cartes

Une carte ([src/components/carte/CarteVisuelle.tsx](../src/components/carte/CarteVisuelle.tsx)) a, de haut en bas :

- un badge carré (attaque) à gauche, le nom en capitales au centre, un cœur (vie) à droite ;
- l'illustration dans un cadre arrondi ;
- le bloc effet : pastille « EFFET », nom de l'effet, texte, puis la description entre guillemets en italique ;
- le pied : rareté, numéro (`001/81`) et « MERGE CONFLICT TCG ».

Selon la rareté :

| Rareté | Cadre | Corps | Illustration |
| --- | --- | --- | --- |
| Commune | violet | lavande | dans le cadre |
| Holographique | violet | lavande | dans le cadre, reflet arc-en-ciel |
| Full Art | violet foncé | – | toute la carte, textes en blanc |
| Alternative | or | noir violacé, textes or | dans le cadre |
| Alternative Full Art | or | – | toute la carte |
| Secrète | or | noir | toute la carte, reflet arc-en-ciel doré |

Les cadres et badges sont en dégradés (or métallique ou violet), le cœur de vie est dessiné en SVG, et les raretés brillantes (Holographique, Alternative, Secrète) ont un reflet de lumière en diagonale.

En attendant les photos des profs, l'illustration affiche leurs initiales (✦ pour un sort). Les photos iront dans `assets/cartes/`.

## Le dos des cartes

`DosDeCarte` reprend le dos montré par Mity : fond violet à rayures diagonales, rond sombre cerclé de blanc au centre avec l'icône de merge git, « MERGE CONFLICT » et « TCG ». Les dessins (cœur, icône merge, rayures, bords crantés) sont dans [src/components/carte/dessins.tsx](../src/components/carte/dessins.tsx), avec `react-native-svg`.

## Le booster

Le sachet ([src/components/carte/Paquet.tsx](../src/components/carte/Paquet.tsx)) imite un booster Pokémon ou Magic : bords crantés, aluminium violet avec un reflet qui passe, logo, une carte vedette (Général Kamp en Secrète) et le bandeau « ÉDITION RENTRÉE 2026 ».

L'ouverture, dans l'onglet Boosters, se fait en trois temps : le sachet tremble et sa bande du haut se déchire, puis les cinq cartes arrivent face cachée une par une (toucher pour retourner, toucher encore pour la suivante ; les cartes rares s'affichent avec un halo et le nom de leur rareté), et enfin le récapitulatif du booster.

## Les écrans

Fond nuit (dégradé violet très foncé), titres en capitales or clair, blocs encadrés de violet (or quand ils demandent l'attention), boutons or pour l'action principale et violets pour le reste. Les briques communes sont dans [src/components/ui.tsx](../src/components/ui.tsx) : `EcranDefilant`, `Titre`, `SousTitre`, `Texte`, `Panneau`, `Bouton`, `Pastille`, `BarreProgression`.

## Le combat

Le plateau est en miroir : l'adversaire en haut (moyenne, salle des profs, salle de classe), soi en bas, la main en dessous. Les cartes de partie ([src/components/combat/CarteJeu.tsx](../src/components/combat/CarteJeu.tsx)) reprennent le style des cartes : attaque dans le badge or, vie dans le cœur (rouge quand la carte est blessée), pastille « EFFET » tant que l'effet n'a pas servi, états en icônes (💤 ne peut pas attaquer, 🛡 immunisée, ⊘ effet bloqué, ⚖ condamnée, ✓ a attaqué).

On joue en touchant : on touche une de ses cartes (liseré or), puis sa cible, entourée de rouge avec 🎯 (une carte, la moyenne adverse ou une place libre de la salle de classe). Si plusieurs actions visent la même cible, l'écran demande laquelle. Les actions sans cible (poser, effet ou sort sans cible) restent en boutons. Le tri est dans [src/components/combat/cibles.ts](../src/components/combat/cibles.ts).
