# Effets des cartes

Les effets sont décrits dans les données, pas dans le code : chaque effet de personnage (`effet.regle` dans [data/cartes/personnages.json](../data/cartes/personnages.json)) et chaque sort (`regle` dans [data/cartes/sorts.json](../data/cartes/sorts.json)) indique ce qu'il fait. On peut donc changer une valeur, par exemple le « -3 de moyenne » d'Edward Torvalds, sans toucher au TypeScript. Le fichier est vérifié au chargement comme le reste de `data/` (voir [modifier-les-cartes.md](modifier-les-cartes.md)).

Une carte sans `regle` a un effet **pas encore programmé** : il ne peut pas être joué.

## Comment un effet se joue

- **Effet de personnage** : la carte doit être posée (salle des profs ou salle de classe). Il coûte 1 action et ne sert qu'une fois par partie, sauf avec `"chaque_tour": true` (une fois par tour). Un effet **permanent** ne se joue pas : il agit tout seul tant que la carte est posée.
- **Sort** : il se joue depuis la main, coûte la valeur de `cout` (1 action si absent ; tous les sorts ont `"cout": 0` depuis le 2026-10-02, sauf « Moins de budget pour l'éducation » et Kiosque), puis part au licenciement.
- Quand l'effet vise une carte, le joueur la choisit parmi les cartes permises.
- Les effets qui durent (endormir, immuniser, bloquer…) comptent en tours du joueur visé et s'arrêtent si la carte qui les a lancés part au licenciement.
- Une carte immunisée ne peut être visée ni par les attaques ni par les effets adverses.

## Les types d'effets

| `type` | Champs | Ce qu'il fait |
| --- | --- | --- |
| `moyenne` | `valeur`, `joueur` | Ajoute `valeur` (négatif pour un malus) à la moyenne de `"soi"` ou de l'`"adverse"` |
| `fixer_moyenne` | `valeur`, `joueur` | Met la moyenne à `valeur` |
| `rapprocher_moyenne` | `valeur`, `joueur` | Rapproche la moyenne de `valeur`, de la moitié de l'écart arrondie à l'inférieur |
| `actions` | `valeur`, `joueur`, `quand` | Actions en plus ou en moins, `"maintenant"` ou au `"prochain_tour"` |
| `degats` | `valeur`, `cible` | Enlève `valeur` points de vie |
| `degats_de` | `faces`, `cible` | Lance un dé à `faces` faces et enlève autant de points de vie |
| `tuer` | `cible` | Envoie la carte au licenciement |
| `stats` | `vie`, `attaque`, `cible` | Ajoute (ou retire) de la vie et de l'attaque |
| `fixer_stats` | `vie`, `attaque`, `cible` | Met la vie et l'attaque à ces valeurs |
| `piocher` | `nombre` | Pioche des cartes |
| `defausser_main` | `nombre` | L'adversaire défausse des cartes de sa main, au hasard |
| `bloquer_attaque` | `tours`, `cible` | Les cartes visées ne peuvent pas attaquer |
| `endormir` | `tours`, `cible` | Les cartes visées ne peuvent pas attaquer, mais se réveillent si on les attaque |
| `immuniser` | `tours`, `cible` | Les cartes visées sont immunisées |
| `sans_effet` | `tours`, `cible` | Les cartes visées ne peuvent pas utiliser leur effet |
| `retirer_malus` | `cible` | Retire les états négatifs et remet l'attaque d'origine si elle a baissé |
| `retour_main` | `cible` | Renvoie la carte dans la main, remise à neuf |
| `echanger` | `cible` | La carte visée change de salle : de la salle de classe, elle va en salle des profs et la première carte de la salle des profs prend sa place (s'il y en a une) ; de la salle des profs, elle va à la première place libre de la salle de classe, ou échange sa place avec la première carte si la salle est pleine |
| `copier` | `cible` | Une copie de la carte arrive dans sa propre salle des profs. La copie peut utiliser l'effet de la carte, sauf si c'est lui-même un `copier` (sinon une copie de Godeux se recopie à chaque tour, vu par l'outil d'équilibrage) |
| `retirer_doublons` | | Les cartes en double du plateau adverse partent au licenciement |
| `chercher` | | Prend le premier personnage de sa pioche |
| `recuperer` | | Reprend la dernière carte de son licenciement |
| `passer_tour` | | L'adversaire saute son prochain tour |
| `geler_moyenne` | `tours` | La moyenne adverse ne peut pas monter |
| `bloquer_effets_profs` | `tours` | L'adversaire ne peut pas utiliser les effets de sa salle des profs |
| `effet_du_deck` | | Joue l'effet d'un personnage de son deck tiré au hasard (pioche, main, plateau ou licenciement), sur une cible au hasard |
| `vol_de_vie` | `cible` | Tant qu'elle reste posée, chaque attaque de la carte visée fait gagner à son joueur la moitié des dégâts en moyenne (arrondie à l'inférieur) |
| `attaque_couteuse` | `actions` | La prochaine attaque de l'adversaire coûte `actions` actions |
| `voir_main` | | Montre la main adverse pendant ce tour |
| `seule_attaquante` | `tours`, `cible` | Pendant `tours` tours, l'adversaire ne peut attaquer qu'avec la carte visée (tant qu'elle reste posée) |
| `hasard` | `options` | Un effet tiré au hasard dans la liste |
| `plusieurs` | `effets` | Tous les effets de la liste, dans l'ordre |
| `choix` | `options` | Le joueur choisit un effet de la liste en jouant la carte |

Réactions : ces effets ne se jouent pas pendant son tour, mais quand l'adversaire utilise un effet ou joue un sort, avant qu'il s'applique. Elles ne coûtent pas d'action. Une réaction n'est proposée que si elle sert à quelque chose contre l'effet adverse.

| `type` | Champs | Ce qu'il fait |
| --- | --- | --- |
| `annuler_effet` | | L'effet adverse est annulé (il a quand même coûté ses actions) |
| `attenuer` | `moyenne`, `actions`, `cartes` | Réduit les pertes causées par l'effet adverse : de `moyenne` points de moyenne, de `actions` actions, de `cartes` points de vie ou d'attaque par carte |
| `condamner_lanceur` | `tours` | Proposé si l'effet adverse vise sa salle de classe. Pendant `tours` tours adverses, le lanceur meurt dès qu'il est attaqué |

Effets permanents : ils ne se jouent pas et ne coûtent rien, ils agissent tant que la carte est posée. Un sort ne peut pas en avoir.

| `type` | Champs | Ce qu'il fait |
| --- | --- | --- |
| `attaque_de` | `faces` | Chaque attaque de la carte lance un dé à `faces` faces : les dégâts sont le dé, plus ce que la carte a gagné ou perdu d'attaque. Elle peut attaquer même avec 0 d'attaque |

Champs possibles pour tous : `cout` (actions consommées, 1 par défaut), `puis_meurt` (`true` : la carte part au licenciement après son effet), `condition` (`"salle_de_classe_adverse_pleine"`), `chaque_tour` (`true` : l'effet du personnage resservira à chacun de ses tours).

Cibles à choisir : `"carte_adverse"`, `"carte_adverse_classe"`, `"carte_adverse_profs"`, `"carte_alliee"`, `"carte_alliee_classe"`, `"carte_alliee_profs"`, ou `"soi"` (la carte elle-même). Cibles de groupe, sans choix : `"salle_de_classe_adverse"`, `"salle_de_classe_alliee"`, `"salle_des_profs_alliee"`, `"voisines"` (à gauche et à droite en salle de classe), `"isolees_alliees"` (ses cartes de la salle de classe sans voisine à gauche ni à droite), `"toutes_les_salles"` (toutes les cartes posées, des deux côtés), `"carte_adverse_au_hasard"` (une carte du plateau adverse tirée au hasard).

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

- **Kamp** : la carte adverse visée en salle de classe échange sa place avec la première carte de la salle des profs adverse ; si cette salle est vide, elle y retourne et laisse sa place vide.
- **Baudont** : une de ses cartes, dans n'importe quelle salle, change de salle (voir `echanger`). Depuis la salle des profs, elle prend la première place libre, sinon elle échange sa place avec la première carte de la salle de classe.
- **Le Sommer** : +2 d'attaque, pour de bon, à ses cartes isolées (sans voisine) de la salle de classe au moment où l'effet est joué.
- **Le Sommier** : la carte est endormie pendant 2 tours, et se réveille dès qu'elle est attaquée.
- **Tonin** : vise une carte de la salle de classe adverse.
- **Tonin Aviateur** : touche aussi ses propres cartes.
- **Godin** : l'immunité dure jusqu'à la fin du tour adverse.
- **Maire de ScrumCity** : seule la moitié « retire les malus d'une de nos cartes » est programmée ; « retire les bonus d'une carte adverse » ne l'est pas encore.
- **Godeux, Samuel** : la copie arrive dans sa propre salle des profs ; l'effet ne se joue pas si elle est pleine.
- **Roirand** : son attaque de base est un dé à 4 faces (effet permanent `attaque_de`) ; ses bonus d'attaque s'ajoutent au dé.
- **T-shirt de Roirand** : l'effet tiré ne peut pas être une réaction (Fleurquin, Général Kamp) ; un effet « au choix » prend une option au hasard ; s'il faut viser une carte, elle est tirée au hasard.
- **Raut en CDI** : la carte licenciée est tirée parmi toutes les cartes posées de l'adversaire (salle de classe et salle des profs).
- **Lalande DE** : -1 action à l'adversaire à son prochain tour.
- **Sixteven** : vise une de ses cartes posées.
- **Raut** : au choix, sa moyenne ou celle de l'adversaire se rapproche de 15 de la moitié de l'écart, arrondie à l'inférieur (de 20 à 18, de 8 à 11, de 16 à 16).
- **Reda** : la main adverse se voit pendant le tour où l'effet est joué (face visible en haut de l'écran, et écrite dans le journal).
- **Gaynolé** : la carte désignée est une carte du plateau adverse (salle de classe ou salle des profs) ; si elle part au licenciement, les autres peuvent de nouveau attaquer.
- **Semestre à l'étranger** : le vol de vie dure tant que la carte reste posée.
- **Eduroam** : la prochaine attaque adverse coûte 2 actions, même plusieurs tours plus tard ; avec Godin corrige l'évaluation, elle n'en coûte qu'une.
- **Evenas** : +1 d'attaque à toute la salle des profs, sans limite à 3 cartes.
- **LA Maître** : le « banc » est la salle de classe.
- **Lamari** : la carte de la main est tirée au hasard, celle du plateau est choisie.
- **Tuffigo en arrêt** : tue une carte du plateau adverse (salle de classe ou salle des profs), puis part au licenciement.
- **Fleurquin** : annule tout l'effet adverse, y compris un « puis meurt » (Tuffigo en arrêt reste posé).
- **Godin corrige l'évaluation** : seulement contre un effet ou un sort (pas contre une attaque) ; -1 sur une perte de moyenne ou d'actions, -2 sur une perte de vie ou d'attaque de chaque carte.
- **Général Kamp** : réagit aux effets de personnage comme aux sorts qui visent sa salle de classe. Le « lanceur » est la carte qui a utilisé son effet ; pour un sort, toutes les cartes de la salle de classe de celui qui l'a joué. Elles meurent à la première attaque reçue pendant le tour suivant.
- **Barème révisé** : au choix, +1 action ce tour-ci ou -1 action à l'adversaire à son prochain tour.
- **Sorts** : le bonus lié à Raut (Alternance, Stage), le buff de Meilleur CV, le -5 de Conseil de discipline, la condition de Partage de co et le -3 sur Tonin de Travaux à l'IUT ne sont pas gérés. Grève de RU enlève 1 point de vie à une carte adverse. Intervenant de com donne +1 d'attaque pour de bon. ESP 32 prend le premier personnage de la pioche, Rattrapage la dernière carte licenciée. Moins de budget pour l'éducation vise une carte au choix du plateau adverse.

## Pas encore programmés

- **Personnages** : Roussas (carte qui se retourne : il faut la vie et l'attaque de chaque face), Mathis (il faudrait savoir quels profs sont des femmes), Etanyahou (texte à préciser), C'est trivial (« peut-être une carte sort », à ignorer pour le moment), et ceux dont le document ne donne que le nom de l'effet (Tibermacine, Munoz, Ndreveloarisoa, Merciol, Papa Nours, Lelain).
