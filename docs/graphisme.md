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

En attendant les photos des profs, l'illustration affiche leurs initiales (✦ pour un sort). Les photos iront dans `assets/cartes/`.

## Les écrans

Fond nuit (dégradé violet très foncé), titres en capitales or clair, blocs encadrés de violet (or quand ils demandent l'attention), boutons or pour l'action principale et violets pour le reste. Les briques communes sont dans [src/components/ui.tsx](../src/components/ui.tsx) : `EcranDefilant`, `Titre`, `SousTitre`, `Texte`, `Panneau`, `Bouton`, `Pastille`, `BarreProgression`.

L'écran Combat garde pour l'instant son allure d'origine : il sera habillé avec l'étape 5.
