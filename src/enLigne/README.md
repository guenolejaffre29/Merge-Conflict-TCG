# En ligne

Comptes Google et sauvegarde en ligne, avec Firebase (projet `merge-conflict-tcg`).

- `firebase.ts` : configuration du projet (pas secrète) et accès à Firebase Authentication et Firestore.
- `CompteProvider.tsx` : `useCompte()` donne le joueur connecté, `connecter()` (fenêtre Google, sur le web seulement pour l'instant) et `deconnecter()`. Monté à la racine (`src/app/_layout.tsx`), au-dessus de `<PorteInvitation>`.
- Accès sur invitation : voir `src/invitations/` et `src/components/PorteInvitation.tsx` (documents `invites/{adresse}`, détail plus bas).
- `useSauvegardeEnLigne()` : branché dans les fournisseurs de la collection, des decks, du profil, des quêtes et des boosters. Chaque sauvegarde est un document `joueurs/{uid}/sauvegardes/{nom}` qui contient la sauvegarde en texte JSON (`donnees`).
- `synchro.ts` : règles de synchronisation, en logique pure et testées.
- Amis et profil public : voir `src/amis/` (documents `profils/{uid}`, `codes/{code}`, `joueurs/{uid}/demandes/{de}` et `joueurs/{uid}/amis/{ami}`).
- Échanges : voir `src/echanges/` (documents `echanges/{id}`) ; les amis d'un joueur peuvent lire sa collection pour choisir quoi lui demander.
- Retours des joueurs : voir `src/retours/` (documents `retours/{id}`). Tout le monde peut en envoyer, même sans compte ni invitation ; seuls les admins les lisent.
- Cartes modifiées par les admins : voir `src/cartesEnLigne/` (documents `cartes/{id}`, la carte en JSON dans `contenu`). Les invités les lisent au lancement ; seuls les admins les écrivent.
- Parties en ligne, défis entre amis et classement : voir `src/partiesEnLigne/` (documents `attente/{uid}`, `parties/{id}` et `classement/{uid}`, détail plus bas).
- Illustrations envoyées par les admins : documents `illustrations/{id}` (même identifiant que la carte), l'image en JPEG encodé en texte dans `image` (800 000 caractères au plus) et le cadrage dans `haut` (0 à 100). Pas de Firebase Storage : il demande le forfait Blaze.

## Devenir admin (lire les retours des joueurs, modifier les cartes, gérer les invités)

1. Se connecter dans l'appli. Sur le site publié, l'écran « Accès sur invitation » affiche l'« Identifiant du compte » ; ailleurs, la page « Retours des joueurs » (adresse `/retours`) l'affiche. Il est aussi dans la console Firebase, Authentication > Utilisateurs, colonne « UID utilisateur ».
2. Dans la console Firebase, Firestore Database > Données : créer la collection `admins` avec un document dont l'identifiant est cet UID, sans aucun champ.
3. Recharger la page : le jeu s'ouvre, et les boutons « Lire les retours des joueurs », « Modifier les cartes » et « Gérer les invités » apparaissent dans le Compte. Personne ne peut se nommer admin depuis l'appli.

## Accès sur invitation

Choix de Mity (2026-10-05) : sur le site publié, le jeu ne s'ouvre qu'aux comptes Google invités et aux admins.

- `invites/{adresse}` : un document par invité, l'adresse Gmail en minuscules comme identifiant (`ajoute`, `par` quand un admin l'ajoute depuis le Compte ; aucun champ s'il est ajouté dans la console). Chacun ne peut lire que sa propre invitation ; les admins voient, ajoutent et retirent les invités (`src/invitations/enLigne.ts`).
- `firestore.rules` : `connecte()` veut dire connecté **et** invité (adresse vérifiée du compte dans `invites/`, ou document `admins/{uid}`). Toutes les collections en dépendent, sauf l'envoi d'un retour et la vérification de sa propre invitation ou de son rôle d'admin. Les cartes modifiées, les photos et le classement ne sont plus lisibles sans compte invité.
- `<PorteInvitation>` (racine) attend de savoir qui est connecté, puis, si `ACCES_SUR_INVITATION` (`src/invitations/acces.ts` : web hors développement, ou `EXPO_PUBLIC_INVITATION=1`), affiche l'écran d'invitation tant que le compte n'est pas invité ; elle suit l'invitation en direct. Les cartes en ligne et les photos ne se lisent qu'avec un compte (`CartesEnLigneProvider`, `IllustrationsProvider`).
- Pour l'essayer dans le conteneur : `EXPO_PUBLIC_EMULATEURS=1 EXPO_PUBLIC_INVITATION=1 npx expo start --web`, avec les émulateurs (les comptes d'essai ont l'adresse `{nom}@essai.local`).

## Règles de synchronisation

- Première connexion d'un compte : ce qui est sur l'appareil part en ligne (reprise de la collection locale).
- Connexion d'un compte qui a déjà une sauvegarde en ligne : elle remplace celle de l'appareil.
- Ensuite, chaque changement part en ligne, et les changements faits sur un autre appareil arrivent en direct.
- La sauvegarde de l'appareil reste après la déconnexion. Si un autre compte, encore jamais connecté, se connecte ensuite sur le même appareil, il reprend cette sauvegarde.

## Règles de sécurité

Le fichier [firestore.rules](../../firestore.rules) est à coller dans la console Firebase (Firestore Database > Règles > Publier) : rien n'est ouvert sans invitation (voir plus haut) ; chaque joueur n'écrit que ses propres sauvegardes, et seuls ses amis peuvent lire sa collection ; les profils publics et les codes amis sont lisibles par les joueurs invités. Les règles ont été testées avec l'émulateur Firestore (`firebase emulators:exec` et `@firebase/rules-unit-testing`, hors du dépôt). Le joueur peut encore modifier sa propre collection à la main : sans serveur (forfait Blaze), rien ne l'en empêche.

## Parties en ligne

Le forfait gratuit de Firebase (Spark) n'a pas de Cloud Functions : aucun serveur ne fait tourner le moteur. Ce sont les deux appareils qui le font.

- Recherche : `attente/{uid}` dit qu'un joueur cherche (pseudo, deck, version du jeu, signe de vie toutes les 20 secondes). Le joueur arrivé en dernier prend le plus ancien qui a la même version : dans une transaction, il crée `parties/{id}` (les deux decks, la graine du hasard, le premier joueur) et inscrit la partie dans l'attente de l'autre. Un défi entre amis est une attente avec `ami` : seul cet ami la voit et peut la prendre.
- Partie : `coups` est la liste de toutes les actions jouées, `aQui` dit qui doit jouer. Chaque appareil part des decks et de la graine, rejoue les coups avec le moteur (`rejouer()` de `partieEnLigne.ts`) et vérifie chaque coup de l'autre (`verifierCoup()`). Un coup refusé annule la partie, qui ne compte pas.
- Les règles Firestore font respecter le tour (seul `aQui` ajoute un coup, un seul à la fois, sans toucher aux coups déjà joués), et ne laissent finir une partie que par le perdant (moyenne sous 1 ou abandon) ou par l'autre après 5 minutes sans jouer.
- `version` (`versionDuJeu()`) est une empreinte des cartes et des règles de partie : deux joueurs dont le jeu diffère (carte modifiée dans l'éditeur, mise à jour) ne sont pas jumelés, puisque leurs moteurs ne rejoueraient pas la même partie.
- Classement : `classement/{uid}` (pseudo, points, victoires, défaites, dernière partie comptée). Une partie finie garde dans `aCompter` les joueurs pas encore comptés ; le premier des deux appareils qui la voit compte les deux joueurs (+30 ou −20, jamais sous zéro), une seule fois, et les règles vérifient le résultat d'après la partie.
- Limites : chaque appareil connaît les deux decks et la graine, donc la main et la pioche de l'autre ; un joueur peut faire annuler une partie qu'il va perdre en envoyant un coup interdit. Les empêcher demande une fonction côté serveur (forfait Blaze), voir `docs/questions-ouvertes.md`.

## Essayer à plusieurs comptes (émulateurs)

La fenêtre Google ne s'ouvre pas dans le conteneur de Claude. Pour essayer les amis, les échanges et les parties en ligne avec plusieurs comptes sans toucher au vrai projet :

```sh
npx firebase-tools emulators:start --only auth,firestore --project merge-conflict-tcg   # lit firebase.json
EXPO_PUBLIC_EMULATEURS=1 npx expo start --web
# boosters illimités pour essayer : ajouter EXPO_PUBLIC_BOOSTERS_ILLIMITES=1
```

Avec `EXPO_PUBLIC_EMULATEURS=1`, l'appli parle aux émulateurs (comptes sur le port 9099, Firestore sur le port 8085, avec les règles de `firestore.rules`) et « Se connecter avec Google » demande juste un nom de compte d'essai. Ouvrir deux navigateurs (ou une fenêtre privée) pour avoir deux joueurs.

## Pas encore fait

- Connexion Google sur Android et iOS : il faut une application compilée (étape 14) et des identifiants Google pour chaque plateforme.
