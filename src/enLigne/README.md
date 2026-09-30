# En ligne

Comptes Google et sauvegarde en ligne, avec Firebase (projet `merge-conflict-tcg`).

- `firebase.ts` : configuration du projet (pas secrète) et accès à Firebase Authentication et Firestore.
- `CompteProvider.tsx` : `useCompte()` donne le joueur connecté, `connecter()` (fenêtre Google, sur le web seulement pour l'instant) et `deconnecter()`.
- `useSauvegardeEnLigne()` : branché dans les fournisseurs de la collection, des decks, du profil, des quêtes et des boosters. Chaque sauvegarde est un document `joueurs/{uid}/sauvegardes/{nom}` qui contient la sauvegarde en texte JSON (`donnees`).
- `synchro.ts` : règles de synchronisation, en logique pure et testées.
- Amis et profil public : voir `src/amis/` (documents `profils/{uid}`, `codes/{code}`, `joueurs/{uid}/demandes/{de}` et `joueurs/{uid}/amis/{ami}`).

## Règles de synchronisation

- Première connexion d'un compte : ce qui est sur l'appareil part en ligne (reprise de la collection locale).
- Connexion d'un compte qui a déjà une sauvegarde en ligne : elle remplace celle de l'appareil.
- Ensuite, chaque changement part en ligne, et les changements faits sur un autre appareil arrivent en direct.
- La sauvegarde de l'appareil reste après la déconnexion. Si un autre compte, encore jamais connecté, se connecte ensuite sur le même appareil, il reprend cette sauvegarde.

## Règles de sécurité

Le fichier [firestore.rules](../../firestore.rules) est à coller dans la console Firebase (Firestore Database > Règles > Publier) : chaque joueur ne lit et n'écrit que ses propres sauvegardes ; les profils publics et les codes amis sont lisibles par les joueurs connectés. Les règles ont été testées avec l'émulateur Firestore (`firebase emulators:exec` et `@firebase/rules-unit-testing`, hors du dépôt). Le joueur peut encore modifier sa propre collection à la main ; la vérification par le serveur viendra avec les parties en ligne (étape 11).

## Pas encore fait

- Connexion Google sur Android et iOS : il faut une application compilée (étape 14) et des identifiants Google pour chaque plateforme.
