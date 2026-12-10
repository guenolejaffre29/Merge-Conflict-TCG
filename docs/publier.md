# Publier le jeu

## Version web

Le jeu web est hébergé par Firebase Hosting, dans le projet `merge-conflict-tcg` (gratuit sur le forfait Spark). Il sera à l'adresse **https://merge-conflict-tcg.web.app** (et https://merge-conflict-tcg.firebaseapp.com). La connexion Google y marche directement : ces deux adresses sont autorisées d'office par Firebase.

### Accès sur invitation

Choix de Mity (2026-10-05) : le site est en ligne, mais le jeu ne s'ouvre qu'aux comptes Google invités. On arrive sur un écran « Accès sur invitation » qui demande de se connecter avec Google ; un compte qui n'est pas invité voit son adresse et attend qu'un admin l'ajoute (le jeu s'ouvre alors tout seul).

- Les invités sont les documents `invites/{adresse}` de Firestore (adresse Gmail en minuscules). Les admins les gèrent dans le Compte, bouton « Gérer les invités » : ajouter une adresse, la retirer. Un admin (document `admins/{uid}`) entre toujours, même sans invitation.
- La vraie protection est dans `firestore.rules` : sans invitation, la base refuse tout (sauvegardes, profils, amis, parties en ligne, classement, cartes modifiées, photos des profs), sauf l'envoi d'un retour. Il faut donc publier les règles à jour avant le site.
- Limite : le site lui-même (son code, donc le texte des cartes de `data/`) reste téléchargeable par quelqu'un qui a l'adresse et qui fouille. Les photos ajoutées depuis l'éditeur et les sauvegardes, elles, sont dans la base.
- Le premier admin se crée dans la console Firebase : se connecter sur le site, recopier l'« Identifiant du compte » affiché sous « n'est pas encore invité », puis créer dans Firestore Database > Données la collection `admins` avec un document de cet identifiant, sans champ, et recharger la page. On peut aussi inviter quelqu'un directement dans la console : collection `invites`, document dont l'identifiant est son adresse Gmail en minuscules, sans champ.
- En développement (`npx expo start`), l'écran n'apparaît pas ; `EXPO_PUBLIC_INVITATION=1` le fait apparaître pour l'essayer (avec les émulateurs, voir `src/enLigne/README.md`). Sur téléphone, il viendra avec l'application compilée (la connexion Google n'y marche pas encore) ; en attendant, un téléphone sans compte joue sans les cartes modifiées en ligne ni les photos.

### Publication automatique (GitHub Actions)

Une fois par jour, à 5 h du matin (heure de Paris en hiver, 6 h en été), le workflow `.github/workflows/firebase-hosting-merge.yml` vérifie le code de `main` (`npm run verifier`), fabrique le site et le publie. Pour publier tout de suite : onglet Actions > Publication web > Run workflow (environ 3 min), ou `npm run publier-web` depuis un PC. Il ne se lance plus à chaque push (2026-12-10) : chaque publication fait retélécharger environ 500 Ko de JavaScript à tous les joueurs, sur un quota gratuit de 360 Mo par jour. Il a besoin du secret GitHub `FIREBASE_SERVICE_ACCOUNT_MERGE_CONFLICT_TCG` ; tant qu'il manque, la publication est sautée (avertissement dans Actions, CI pas en rouge).

Créer ce secret, une seule fois, depuis le PC où le dépôt est cloné (dans son dossier) :

1. `npx firebase-tools login`, avec le compte Google qui gère le projet Firebase.
2. `npx firebase-tools init hosting:github`. La commande se connecte à GitHub, crée un compte de service avec les droits Hosting et l'envoie comme secret dans le dépôt. Réponses : dépôt `guenolejaffre29/merge-conflict-tcg` ; « run a build script before every deploy? » **No** ; « Set up automatic deployment… when a PR is merged? » **No** (notre workflow s'en charge).
3. Supprimer le fichier `.github/workflows/firebase-hosting-pull-request.yml` qu'elle a créé (pas de PR sur ce dépôt), sans rien pousser d'autre.
4. Relancer la publication : Actions > Publication web > Run workflow (ou pousser sur `main`).

### Publication à la main

Depuis le PC où le dépôt est cloné :

1. Une seule fois : `npx firebase-tools login`, avec le compte Google qui gère le projet Firebase.
2. Avant la première publication : republier `firestore.rules` dans la console (Firestore Database > Règles > Publier, ou `npx firebase-tools deploy --only firestore:rules --project merge-conflict-tcg`), sinon la base n'est pas fermée aux personnes non invitées, et les parties en ligne, les retours et l'éditeur de cartes sont refusés. Puis créer le premier admin (voir « Accès sur invitation »).
3. À chaque nouvelle version : `npm run publier-web`. La commande fabrique le site dans `dist/` (`npm run exporter-web`) puis l'envoie. Les joueurs ont la nouvelle version en rechargeant la page.

Réglages dans `firebase.json` (bloc `hosting`) : chaque onglet a sa page HTML pré-rendue (`web.output: static` dans `app.json`, `/collection` sert `collection.html` grâce à `cleanUrls`) et son propre fichier JavaScript, chargé à la demande (`asyncRoutes`) ; une adresse inconnue renvoie `index.html`. Les fichiers du jeu (`/_expo/static/**`) et les images, polices et sons (`/assets/**`) sont gardés en cache un an (leur nom change à chaque version).

- Un booster gratuit par jour (`boosters_gratuits_par_jour` de `data/boosters.json`), plus les bonus des quêtes, partout. Les boosters illimités (`BOOSTERS_ILLIMITES` de `src/boosters/modeTest.ts`) ne valent qu'en développement lancé avec `EXPO_PUBLIC_BOOSTERS_ILLIMITES=1`, jamais dans la version publiée.
- Collections remises à zéro le 2026-10-05 (Mity) : une collection ou une réserve de boosters sauvegardée avant, sur l'appareil ou en ligne, est relue vide dès que le joueur ouvre une version qui contient la remise (`REMISE_A_ZERO` de `src/collection/remiseAZero.ts`). Il faut donc publier le site (et faire `git pull` pour `npx expo start`) pour qu'elle compte.
- Toute personne qui a l'adresse voit l'écran « Accès sur invitation », mais seuls les invités et les admins jouent.
- Pour essayer le site avant de l'envoyer : `npm run exporter-web`, puis `npx firebase-tools emulators:start --only hosting` et ouvrir http://localhost:5000.

## Android et iOS

Pas encore fait. Il faudra un compte Expo (EAS Build), un compte Google Play (25 $ une fois) et un compte Apple Developer (99 $ par an), et des identifiants Google pour la connexion sur chaque plateforme.
