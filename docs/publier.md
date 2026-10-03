# Publier le jeu

## Version web

Le jeu web est hébergé par Firebase Hosting, dans le projet `merge-conflict-tcg` (gratuit sur le forfait Spark). Il sera à l'adresse **https://merge-conflict-tcg.web.app** (et https://merge-conflict-tcg.firebaseapp.com). La connexion Google y marche directement : ces deux adresses sont autorisées d'office par Firebase.

### Publication automatique (GitHub Actions)

À chaque push sur `main`, le workflow `.github/workflows/firebase-hosting-merge.yml` vérifie le code (`npm run verifier`), fabrique le site et le publie. On peut aussi le lancer à la main (onglet Actions > Publication web > Run workflow). Il a besoin du secret GitHub `FIREBASE_SERVICE_ACCOUNT_MERGE_CONFLICT_TCG` ; tant qu'il manque, la publication est sautée (avertissement dans Actions, CI pas en rouge).

Créer ce secret, une seule fois, depuis le PC où le dépôt est cloné (dans son dossier) :

1. `npx firebase-tools login`, avec le compte Google qui gère le projet Firebase.
2. `npx firebase-tools init hosting:github`. La commande se connecte à GitHub, crée un compte de service avec les droits Hosting et l'envoie comme secret dans le dépôt. Réponses : dépôt `guenolejaffre29/merge-conflict-tcg` ; « run a build script before every deploy? » **No** ; « Set up automatic deployment… when a PR is merged? » **No** (notre workflow s'en charge).
3. Supprimer le fichier `.github/workflows/firebase-hosting-pull-request.yml` qu'elle a créé (pas de PR sur ce dépôt), sans rien pousser d'autre.
4. Relancer la publication : Actions > Publication web > Run workflow (ou pousser sur `main`).

### Publication à la main

Depuis le PC où le dépôt est cloné :

1. Une seule fois : `npx firebase-tools login`, avec le compte Google qui gère le projet Firebase.
2. Avant la première publication : republier `firestore.rules` dans la console (Firestore Database > Règles > Publier), sinon les parties en ligne, les retours et l'éditeur de cartes sont refusés.
3. À chaque nouvelle version : `npm run publier-web`. La commande fabrique le site dans `dist/` (`npm run exporter-web`) puis l'envoie. Les joueurs ont la nouvelle version en rechargeant la page.

Réglages dans `firebase.json` (bloc `hosting`) : toutes les adresses renvoient `index.html` (l'appli choisit l'onglet), les fichiers du jeu sont gardés en cache un an (leur nom change à chaque version).

- Les boosters illimités (`BOOSTERS_ILLIMITES` de `src/boosters/modeTest.ts`) ne valent qu'en développement (`npx expo start`) : la version publiée compte les boosters gratuits et bonus.
- Le site est public : toute personne qui a l'adresse peut jouer.
- Pour essayer le site avant de l'envoyer : `npm run exporter-web`, puis `npx firebase-tools emulators:start --only hosting` et ouvrir http://localhost:5000.

## Android et iOS

Pas encore fait. Il faudra un compte Expo (EAS Build), un compte Google Play (25 $ une fois) et un compte Apple Developer (99 $ par an), et des identifiants Google pour la connexion sur chaque plateforme.
