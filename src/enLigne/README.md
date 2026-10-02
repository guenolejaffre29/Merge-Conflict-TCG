# En ligne

Comptes Google et sauvegarde en ligne, avec Firebase (projet `merge-conflict-tcg`).

- `firebase.ts` : configuration du projet (pas secrète) et accès à Firebase Authentication et Firestore.
- `CompteProvider.tsx` : `useCompte()` donne le joueur connecté, `connecter()` (fenêtre Google, sur le web seulement pour l'instant) et `deconnecter()`.
- `useSauvegardeEnLigne()` : branché dans les fournisseurs de la collection, des decks, du profil, des quêtes et des boosters. Chaque sauvegarde est un document `joueurs/{uid}/sauvegardes/{nom}` qui contient la sauvegarde en texte JSON (`donnees`).
- `synchro.ts` : règles de synchronisation, en logique pure et testées.
- Amis et profil public : voir `src/amis/` (documents `profils/{uid}`, `codes/{code}`, `joueurs/{uid}/demandes/{de}` et `joueurs/{uid}/amis/{ami}`).
- Échanges : voir `src/echanges/` (documents `echanges/{id}`) ; les amis d'un joueur peuvent lire sa collection pour choisir quoi lui demander.
- Retours des joueurs : voir `src/retours/` (documents `retours/{id}`). Tout le monde peut en envoyer, même sans compte ; seuls les admins les lisent.
- Cartes modifiées par les admins : voir `src/cartesEnLigne/` (documents `cartes/{id}`, la carte en JSON dans `contenu`). Tout le monde les lit au lancement ; seuls les admins les écrivent.
- Illustrations envoyées par les admins : documents `illustrations/{id}` (même identifiant que la carte), l'image en JPEG encodé en texte dans `image` (800 000 caractères au plus) et le cadrage dans `haut` (0 à 100). Pas de Firebase Storage : il demande le forfait Blaze.

## Devenir admin (lire les retours des joueurs, modifier les cartes)

1. Se connecter dans l'appli, puis ouvrir le Compte : la page « Retours des joueurs » (adresse `/retours`) affiche l'identifiant du compte. Il est aussi dans la console Firebase, Authentication > Utilisateurs, colonne « UID utilisateur ».
2. Dans la console Firebase, Firestore Database > Données : créer la collection `admins` avec un document dont l'identifiant est cet UID, sans aucun champ.
3. Les boutons « Lire les retours des joueurs » et « Modifier les cartes » apparaissent dans le Compte. Personne ne peut se nommer admin depuis l'appli.

## Règles de synchronisation

- Première connexion d'un compte : ce qui est sur l'appareil part en ligne (reprise de la collection locale).
- Connexion d'un compte qui a déjà une sauvegarde en ligne : elle remplace celle de l'appareil.
- Ensuite, chaque changement part en ligne, et les changements faits sur un autre appareil arrivent en direct.
- La sauvegarde de l'appareil reste après la déconnexion. Si un autre compte, encore jamais connecté, se connecte ensuite sur le même appareil, il reprend cette sauvegarde.

## Règles de sécurité

Le fichier [firestore.rules](../../firestore.rules) est à coller dans la console Firebase (Firestore Database > Règles > Publier) : chaque joueur n'écrit que ses propres sauvegardes, et seuls ses amis peuvent lire sa collection ; les profils publics et les codes amis sont lisibles par les joueurs connectés. Les règles ont été testées avec l'émulateur Firestore (`firebase emulators:exec` et `@firebase/rules-unit-testing`, hors du dépôt). Le joueur peut encore modifier sa propre collection à la main ; la vérification par le serveur viendra avec les parties en ligne (étape 11).

## Essayer à plusieurs comptes (émulateurs)

La fenêtre Google ne s'ouvre pas dans le conteneur de Claude. Pour essayer les amis et les échanges avec plusieurs comptes sans toucher au vrai projet :

```sh
npx firebase-tools emulators:start --only auth,firestore --project merge-conflict-tcg   # lit firebase.json
EXPO_PUBLIC_EMULATEURS=1 npx expo start --web
```

Avec `EXPO_PUBLIC_EMULATEURS=1`, l'appli parle aux émulateurs (comptes sur le port 9099, Firestore sur le port 8085, avec les règles de `firestore.rules`) et « Se connecter avec Google » demande juste un nom de compte d'essai. Ouvrir deux navigateurs (ou une fenêtre privée) pour avoir deux joueurs.

## Pas encore fait

- Connexion Google sur Android et iOS : il faut une application compilée (étape 14) et des identifiants Google pour chaque plateforme.
