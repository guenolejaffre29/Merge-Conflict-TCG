# Combat

Moteur de partie (plateau, tours, actions, effets). Règles : [docs/regles.md](../../docs/regles.md).

`partie.ts` est en logique pure, sans interface :

- `creerPartie({ decks, catalogue, regles, aleatoire })` mélange les deux decks (listes d'identifiants de cartes), distribue les mains et tire le premier joueur ;
- `actionsPossibles(partie)` liste les actions permises au joueur actif (pour l'interface et l'adversaire ordinateur) ;
- `jouer(partie, action)` renvoie la nouvelle partie, ou l'erreur en français si l'action est interdite (`raisonInterdite`).

`effets.ts` applique les effets programmés des cartes (champ `regle` des données, décrit dans [docs/effets.md](../../docs/effets.md)) : action `{ type: 'effet', carte, cible? }` pour un personnage posé, `{ type: 'sort', carte, cible? }` pour un sort en main. `plateauDeTest.ts` construit une partie dans un état donné pour les tests.
