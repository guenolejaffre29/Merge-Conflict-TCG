# Système de combat

## 1. But du jeu

Chaque joueur a une **moyenne** (ses points de vie), **20/20** au départ. On gagne quand la moyenne de l'adversaire passe sous 1.

## 2. Durée d'une partie

Environ 5 minutes.

## 3. Le plateau

Pour chaque joueur, de l'avant vers l'arrière :

- **Salle de classe** (3 places) : les seules cartes qui peuvent agir sur l'adversaire.
- **Salle des profs** : réserve prête à entrer en jeu, zone d'arrivée obligatoire des nouvelles cartes.
- **Licenciement** : la défausse, pour les cartes éliminées ou usées.
- **Pioche** : le deck.
- **Main**.

## 4. Circulation des cartes

Une carte suit toujours ce chemin, sans sauter d'étape :

Main → Salle des profs (si personnage) → Salle de classe (facultatif) → Licenciement

- Avancer d'une zone coûte 1 action, ce qui empêche d'envoyer une carte au front dès qu'on la pose.
- Exceptions : quand une carte de la salle de classe vient de mourir, une carte de la salle des profs prend directement sa place sans consommer d'action ; la toute première carte posée de la partie ne coûte rien non plus.
- Une carte battue ou usée part au Licenciement.

## 5. Le tour de jeu

Chaque tour, le joueur a un nombre limité d'actions (par exemple 3 ou 4) à répartir entre :

1. Poser une carte de sa main en salle des profs.
2. Avancer une carte d'une salle.
3. Attaquer avec un attaquant pour baisser la moyenne adverse.
4. Activer l'effet d'une carte.
5. Piocher une carte supplémentaire.
6. Poser une carte à effet (sort).

## 5 bis. Choix provisoires du moteur

En attendant une décision, le moteur de partie (`src/combat/partie.ts`) applique ces règles, listées aussi dans [questions-ouvertes.md](questions-ouvertes.md) :

- 3 actions par tour, 5 cartes en main au départ, 1 carte piochée au début de chaque tour sauf le tout premier ; ces nombres se changent dans [data/regles.json](../data/regles.json).
- La moyenne adverse ne peut être attaquée que si sa salle de classe est vide.
- Une carte attaque au plus une fois par tour ; la carte attaquée perd autant de vie que l'attaque reçue, sans riposter.
- Le remplaçant gratuit d'une carte morte est la première carte arrivée en salle des profs.
- Une pioche vide ne fait pas perdre.
- La salle des profs a 5 places (demande de GornSoup, 1er octobre) : on ne pose plus de carte quand elle est pleine, et une copie (effet `copier`) n’y arrive pas.
- Un personnage sans vie ni attaque dans les données joue avec les valeurs d'essai `partie_essai` de [data/regles.json](../data/regles.json) (3 de vie, 2 d'attaque).

## 5 ter. Le semestre (demande de GornSoup, 2026-10-05)

Réglages de [data/regles.json](../data/regles.json) ; chacun est facultatif (absent, la règle ne s'applique pas). La partie guidée joue sans eux.

- **Partiels** (`partiels.semaines`, 10) : une semaine = un tour de chaque joueur. Avec `"mort_subite": true` (le cas du jeu, demande de GornSoup du 2026-10-05), il n'y a pas de verdict : dès le début de la semaine 10, **chaque attaque sur une carte la licencie**, quelle que soit sa vie, et chaque joueur perd 2 de moyenne au début de chacun de ses tours (`perte_par_tour`, GornSoup, 2026-10-05), jusqu'à ce qu'un joueur passe sous 1. Les attaques sur la moyenne ne changent pas.
- **Coût du licenciement** (`cout_licenciement`, 3, GornSoup, 2026-10-05) : un personnage qui part au licenciement fait perdre 3 de moyenne à son joueur. Sans lui, 99 % des parties allaient jusqu'à la mort subite (on ne vise la moyenne que quand la salle de classe adverse est vide) ; avec, environ 15 %.
- **Second joueur** (`second_joueur.actions`, 1) : le joueur qui commence en second a 1 action de plus à son premier tour (affichée « +1 heure sup »). Sans elle, le premier joueur gagne 62 % des parties en mort subite ; avec, 53 %. Sans `mort_subite`, si personne n'est passé sous 1 à la fin de la semaine 10, la meilleure moyenne gagne ; à égalité, celui qui a le plus de profs en salle de classe, puis sur tout le plateau, puis celui qui a commencé en second.
- **Calendrier universitaire** (`calendrier`) : un événement toutes les 3 semaines (semaines 3, 6 et 9), tiré au hasard en début de partie sans répétition, affiché à l'avance sur le plateau. Il dure sa semaine. Les événements sont décrits dans `calendrier.evenements` (champs de `regle` : `attaque_bonus`, `attaques_interdites`, `soin`, `actions`, `sorts_interdits`, `mains_visibles`, `pioche_moyenne_basse`) : Partiel blanc, Vacances de la Toussaint, Grève, Journée portes ouvertes, Panne d'Eduroam, Conseil de classe.
- **Machine à café** (`cafe`) : 1 tasse chaque fois qu'un de ses profs part au licenciement, et 1 au début de son tour toutes les 3 semaines ; 3 au plus. Une tasse paie l'effet d'un prof à la place de ses actions, automatiquement quand on en a une. Pas les sorts.
- **Heures sup** (`heures_sup`, 1) : les actions pas utilisées en finissant son tour sont gardées pour le tour suivant, 1 au plus.
- **Tours sans attaque** (`tours_sans_attaque`, `[1]`) : personne n'attaque au tout premier tour de la partie (celui du joueur qui commence). Choisi par GornSoup après simulation : le premier tour du second joueur (`[2]`) donnait 78 % au premier joueur, `[1]` 54 %. Voir [questions-ouvertes.md](questions-ouvertes.md).
- **Matières** (`matieres`) : chaque prof peut avoir une `matiere` (Dev, Réseau, Maths, Com) dans [data/cartes/personnages.json](../data/cartes/personnages.json). Deux profs de la même matière côte à côte en salle de classe ont +1 d'attaque ; une salle de classe pleine d'une seule matière valide l'UE : +2 de moyenne, une fois par partie. Aucun prof n'a encore de matière.

## 6. Les effets de cartes

- Chaque effet de personnage ne peut servir qu'**une fois par partie** ; la partie concernée de la carte est grisée.
- **Effets instantanés** : ils s'appliquent tout de suite.
- **Effets de longue durée** : notés sur la carte concernée avec un marqueur du nombre de tours restants (sinon la carte reste posée sur le terrain en attendant).
- Si une carte part au Licenciement, ses effets de longue durée s'arrêtent.
- Un effet de personnage s'utilise quand la carte est posée (salle des profs ou salle de classe) et coûte 1 action ; un sort se joue depuis la main, coûte 1 action (demande de GornSoup du 2026-10-05, qui remplace les sorts gratuits décidés par Mity le 2026-10-02) et part au licenciement. Kiosque pour Florence Henry coûte 2 actions. Le coût se règle dans le champ `cout` de la `regle` du sort. Détail de chaque effet : [effets.md](effets.md).
- **Réactions** (provisoire) : quand un joueur utilise un effet ou joue un sort, l'adversaire peut répondre avant qu'il s'applique, s'il a une carte de réaction utile (Fleurquin ou Général Kamp posés, Godin corrige l'évaluation en main). Une réaction ne coûte pas d'action, une seule par effet, et on ne réagit pas à une réaction.
