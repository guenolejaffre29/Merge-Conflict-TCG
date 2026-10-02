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

## 6. Les effets de cartes

- Chaque effet de personnage ne peut servir qu'**une fois par partie** ; la partie concernée de la carte est grisée.
- **Effets instantanés** : ils s'appliquent tout de suite.
- **Effets de longue durée** : notés sur la carte concernée avec un marqueur du nombre de tours restants (sinon la carte reste posée sur le terrain en attendant).
- Si une carte part au Licenciement, ses effets de longue durée s'arrêtent.
- Un effet de personnage s'utilise quand la carte est posée (salle des profs ou salle de classe) et coûte 1 action ; un sort se joue depuis la main, ne coûte pas d'action (décision de Mity du 2026-10-02, après les tests d'équilibre) et part au licenciement. Deux exceptions : « Moins de budget pour l'éducation » coûte 1 action et Kiosque pour Florence Henry 2 actions. Le coût se règle dans le champ `cout` de la `regle` du sort. Détail de chaque effet : [effets.md](effets.md).
- **Réactions** (provisoire) : quand un joueur utilise un effet ou joue un sort, l'adversaire peut répondre avant qu'il s'applique, s'il a une carte de réaction utile (Fleurquin ou Général Kamp posés, Godin corrige l'évaluation en main). Une réaction ne coûte pas d'action, une seule par effet, et on ne réagit pas à une réaction.
