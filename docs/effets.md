# Effets des cartes

Les effets sont décrits dans les données, pas dans le code : chaque effet de personnage (`effet.regle` dans [data/cartes/personnages.json](../data/cartes/personnages.json)) et chaque sort (`regle` dans [data/cartes/sorts.json](../data/cartes/sorts.json)) indique ce qu'il fait. On peut donc changer une valeur, par exemple le « -3 de moyenne » d'Edward Torvalds, sans toucher au TypeScript. Le fichier est vérifié au chargement comme le reste de `data/` (voir [modifier-les-cartes.md](modifier-les-cartes.md)).

Une carte sans `regle` a un effet **pas encore programmé** : il ne peut pas être joué.

## Comment un effet se joue

- **Effet de personnage** : la carte doit être posée (salle des profs ou salle de classe). Il coûte 1 action et ne sert qu'une fois par partie.
- **Sort** : il se joue depuis la main, coûte 1 action (ou la valeur de `cout`), puis part au licenciement.
- Quand l'effet vise une carte, le joueur la choisit parmi les cartes permises.
- Les effets qui durent (endormir, immuniser, bloquer…) comptent en tours du joueur visé et s'arrêtent si la carte qui les a lancés part au licenciement.
- Une carte immunisée ne peut être visée ni par les attaques ni par les effets adverses.

## Les types d'effets

| `type` | Champs | Ce qu'il fait |
| --- | --- | --- |
| `moyenne` | `valeur`, `joueur` | Ajoute `valeur` (négatif pour un malus) à la moyenne de `"soi"` ou de l'`"adverse"` |
| `fixer_moyenne` | `valeur`, `joueur` | Met la moyenne à `valeur` |
| `actions` | `valeur`, `joueur`, `quand` | Actions en plus ou en moins, `"maintenant"` ou au `"prochain_tour"` |
| `degats` | `valeur`, `cible` | Enlève `valeur` points de vie |
| `tuer` | `cible` | Envoie la carte au licenciement |
| `stats` | `vie`, `attaque`, `cible` | Ajoute (ou retire) de la vie et de l'attaque |
| `piocher` | `nombre` | Pioche des cartes |
| `defausser_main` | `nombre` | L'adversaire défausse des cartes de sa main, au hasard |
| `bloquer_attaque` | `tours`, `cible` | Les cartes visées ne peuvent pas attaquer |
| `immuniser` | `tours`, `cible` | Les cartes visées sont immunisées |
| `sans_effet` | `tours`, `cible` | Les cartes visées ne peuvent pas utiliser leur effet |
| `retirer_malus` | `cible` | Retire les états négatifs et remet l'attaque d'origine si elle a baissé |
| `retour_main` | `cible` | Renvoie la carte dans la main, remise à neuf |
| `echanger` | `cible` | La carte adverse visée retourne en salle des profs, la première carte de sa salle des profs prend sa place |
| `copier` | `cible` | Une copie de la carte arrive dans sa propre salle des profs |
| `retirer_doublons` | | Les cartes en double du plateau adverse partent au licenciement |
| `chercher` | | Prend le premier personnage de sa pioche |
| `recuperer` | | Reprend la dernière carte de son licenciement |
| `passer_tour` | | L'adversaire saute son prochain tour |
| `geler_moyenne` | `tours` | La moyenne adverse ne peut pas monter |
| `bloquer_effets_profs` | `tours` | L'adversaire ne peut pas utiliser les effets de sa salle des profs |
| `hasard` | `options` | Un effet tiré au hasard dans la liste |
| `plusieurs` | `effets` | Tous les effets de la liste, dans l'ordre |
| `choix` | `options` | Le joueur choisit un effet de la liste en jouant la carte |

Réactions : ces effets ne se jouent pas pendant son tour, mais quand l'adversaire utilise un effet ou joue un sort, avant qu'il s'applique. Elles ne coûtent pas d'action. Une réaction n'est proposée que si elle sert à quelque chose contre l'effet adverse.

| `type` | Champs | Ce qu'il fait |
| --- | --- | --- |
| `annuler_effet` | | L'effet adverse est annulé (il a quand même coûté ses actions) |
| `attenuer` | `moyenne`, `actions`, `cartes` | Réduit les pertes causées par l'effet adverse : de `moyenne` points de moyenne, de `actions` actions, de `cartes` points de vie ou d'attaque par carte |
| `condamner_lanceur` | `tours` | Proposé si l'effet adverse vise sa salle de classe. Pendant `tours` tours adverses, le lanceur meurt dès qu'il est attaqué |

Champs possibles pour tous : `cout` (actions consommées, 1 par défaut), `puis_meurt` (`true` : la carte part au licenciement après son effet), `condition` (`"salle_de_classe_adverse_pleine"`).

Cibles à choisir : `"carte_adverse"`, `"carte_adverse_classe"`, `"carte_adverse_profs"`, `"carte_alliee"`, `"carte_alliee_classe"`, `"carte_alliee_profs"`, ou `"soi"` (la carte elle-même). Cibles de groupe, sans choix : `"salle_de_classe_adverse"`, `"salle_de_classe_alliee"`, `"salle_des_profs_alliee"`, `"voisines"` (à gauche et à droite en salle de classe), `"toutes_les_salles"` (toutes les cartes posées, des deux côtés).

Exemple, Edward Torvalds :

```json
"effet": {
  "nom": "Kernel Panic !",
  "texte": "-3 de moyenne",
  "regle": { "type": "moyenne", "valeur": -3, "joueur": "adverse" }
}
```

## Interprétations provisoires

Le texte de certaines cartes laisse un choix. En attendant une décision, voici ce qui est programmé :

- **Kamp, Baudont** : la carte adverse visée en salle de classe échange sa place avec la première carte de la salle des profs adverse.
- **Le Sommer** : +2 d'attaque à une carte alliée, sans la condition « carte isolée ».
- **Le Sommier** : la carte est endormie pendant 2 tours.
- **Tonin** : vise une carte de la salle de classe adverse.
- **Tonin Aviateur** : touche aussi ses propres cartes.
- **Godin** : l'immunité dure jusqu'à la fin du tour adverse.
- **Paf Godin, Samuel** : la copie arrive dans sa propre salle des profs.
- **Roirand** : au hasard, 3 dégâts à toute la salle de classe adverse ou 1 dégât à sa propre salle de classe.
- **T-shirt de Roirand** : au hasard, -2 de moyenne adverse, piocher 2 cartes ou +2 actions.
- **Raut** : la moyenne adverse est ramenée à 15 (pas de choix entre soi et l'adversaire).
- **Evenas** : +1 d'attaque à toute la salle des profs, sans limite à 3 cartes.
- **LA Maître** : le « banc » est la salle de classe.
- **Lamari** : la carte de la main est tirée au hasard, celle du plateau est choisie.
- **Tuffigo en arrêt** : tue la carte visée au lieu de l'attaquer, puis part au licenciement.
- **Fleurquin** : annule tout l'effet adverse, y compris un « puis meurt » (Tuffigo en arrêt reste posé).
- **Godin corrige l'évaluation** : seulement contre un effet ou un sort (pas contre une attaque) ; -1 sur une perte de moyenne ou d'actions, -2 sur une perte de vie ou d'attaque de chaque carte.
- **Général Kamp** : réagit aux effets de personnage comme aux sorts qui visent sa salle de classe. Le « lanceur » est la carte qui a utilisé son effet ; pour un sort, toutes les cartes de la salle de classe de celui qui l'a joué. Elles meurent à la première attaque reçue pendant le tour suivant.
- **Barème révisé** : au choix, +1 action ce tour-ci ou -1 action à l'adversaire à son prochain tour.
- **Sorts** : le bonus lié à Raut (Alternance, Stage), le buff de Meilleur CV, le -5 de Conseil de discipline, la condition de Partage de co et le -3 sur Tonin de Travaux à l'IUT ne sont pas gérés. Grève de RU enlève 1 point de vie à une carte adverse. Intervenant de com donne +1 d'attaque pour de bon. ESP 32 prend le premier personnage de la pioche, Rattrapage la dernière carte licenciée. Moins de budget pour l'éducation vise une carte au choix du plateau adverse.

## Pas encore programmés

- **Personnages** : C'est trivial et Etanyahou (texte à écrire), et tous ceux qui n'ont pas encore d'effet.
- **Sorts** : Semestre à l'étranger et Eduroam (effet à écrire).
