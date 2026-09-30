# Combat

Moteur de partie (plateau, tours, actions, effets). Règles : [docs/regles.md](../../docs/regles.md).

`partie.ts` est en logique pure, sans interface :

- `creerPartie({ decks, catalogue, regles, aleatoire })` mélange les deux decks (listes d'identifiants de cartes), distribue les mains et tire le premier joueur ;
- `actionsPossibles(partie)` liste les actions permises au joueur actif (pour l'interface et l'adversaire ordinateur) ;
- `jouer(partie, action)` renvoie la nouvelle partie, ou l'erreur en français si l'action est interdite (`raisonInterdite`).

Les effets des cartes et les sorts arrivent à l'étape 4 du livre des étapes.
