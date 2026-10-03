# Merge Conflict

**Merge Conflict** est un jeu de cartes à collectionner numérique, version IUT info : les cartes personnages sont les profs, et les cartes sorts sont les petits drames de la vie étudiante (RU, Eduroam, SAÉ à rendre, grève…).

On ouvre des boosters, on complète sa collection, on construit un deck et on affronte les autres joueurs dans des parties d'environ 5 minutes.

> Projet en tout début de développement : les règles et les cartes ci-dessous viennent du document de départ et plusieurs points restent à trancher (voir [docs/questions-ouvertes.md](docs/questions-ouvertes.md)). La feuille de route est dans le [livre des étapes](docs/livre-des-etapes.md).

## Stack technique

L'application tourne sur **web, Android et iOS** à partir d'un seul code, avec [Expo](https://expo.dev) (React Native) en **TypeScript** et [Expo Router](https://docs.expo.dev/router/introduction/) pour la navigation entre les onglets.

## Lancer le projet

Il faut [Node.js](https://nodejs.org) 20 ou plus récent.

```bash
npm install
npm run web        # dans le navigateur
npm start          # puis scanner le QR code avec l'appli Expo Go sur téléphone
npm run typecheck  # vérification TypeScript
npm run lint       # lint (ESLint, configuration Expo)
npm test           # tests unitaires (Jest)
npm run verifier   # les trois à la suite, comme la CI
npm run verifier-cartes  # vérifie seulement les fichiers de data/
```

Chaque pull request est vérifiée automatiquement par GitHub Actions (lint, typecheck, tests). Les tests se trouvent dans des dossiers `__tests__/` à côté du code qu'ils testent (jamais dans `src/app/`), avec des noms en `-test.ts`.

## L'application

L'application est organisée en cinq onglets :

| Onglet | Contenu |
| --- | --- |
| **Boosters** | Ouverture de boosters de 5 cartes tirées au hasard, avec 6 raretés. |
| **Collection** | Toutes les cartes obtenues, triables par rareté. |
| **Combat** | Parties contre l'ordinateur, à deux sur l'appareil ou en ligne, défi du jour, défis entre amis et classement. |
| **Quêtes** | Quêtes journalières, hebdomadaires, mensuelles et d'événement (ouvertures de boosters, combats, collection). |
| **Compte** | Connexion avec Google, nom et statistiques, photo de profil, personnalisation du plateau, amis, vitrine d'exposition. |

Détails : [docs/application.md](docs/application.md).

## Les règles en bref

- Chaque joueur commence avec une **moyenne de 20/20** (ses points de vie). On gagne quand la moyenne adverse passe **sous 1**.
- Le plateau de chaque joueur a trois zones : la **Salle de classe** (3 places, les seules cartes qui peuvent agir sur l'adversaire), la **Salle des profs** (la réserve) et le **Licenciement** (la défausse), plus la pioche et la main.
- Une carte avance toujours dans le même sens, sans sauter d'étape : Main → Salle des profs → Salle de classe → Licenciement.
- À chaque tour, le joueur dispose d'un nombre limité d'actions : poser une carte, avancer une carte, attaquer, activer un effet, piocher, jouer un sort.
- L'effet d'un personnage ne sert qu'**une fois par partie**.

Règles complètes : [docs/regles.md](docs/regles.md).

## Les cartes

- **Personnages** : les profs et le personnel (Kamp, Staddon, Tonin et ses variantes, Godin, Tuffigo, Fleurquin, Pham…), avec leurs versions secrètes et les quatre créateurs du jeu.
- **Sorts** : bonus et malus sur la moyenne, sur les actions, sur ses bancs ou ceux de l'adversaire (Alternance, Lendemain de soirée, Token Claude, Grève de RU, Eduroam…).

Raretés des boosters :

| Rareté | Chance | Chance sur la dernière carte |
| --- | --- | --- |
| Commune | 50 % | 40 % |
| Holographique | 25 % | 20 % |
| Full Art | 10 % | 16 % |
| Alternative | 10 % | 15 % |
| Alternative Full Art | 4,5 % | 8 % |
| Secrète | 0,5 % | 1 % |

Détails : [docs/cartes.md](docs/cartes.md). Les données brutes sont dans [data/](data/) : la vie, l'attaque, les effets et les règles de partie se modifient directement dans ces fichiers, sans toucher au code (voir [docs/modifier-les-cartes.md](docs/modifier-les-cartes.md)).

## Organisation du dépôt

```
merge-conflict-tcg/
├── README.md
├── CLAUDE.md               Notes et journal de bord partagés entre les sessions Claude
├── app.json                Configuration Expo
├── package.json
├── docs/                   Documentation du jeu
│   ├── livre-des-etapes.md Feuille de route du développement
│   ├── regles.md           Système de combat
│   ├── application.md      Les cinq onglets de l'application
│   ├── cartes.md           Présentation des cartes et des raretés
│   ├── modifier-les-cartes.md  Guide pour changer vie, attaque, effets et règles
│   ├── publier.md          Mettre le jeu en ligne (web)
│   └── questions-ouvertes.md  Ce qui reste à décider
├── data/                   Données du jeu
│   ├── boosters.json       Raretés et probabilités
│   ├── defi.json           Défi du jour (récompense, variantes)
│   ├── quetes.json         Quêtes
│   ├── succes.json         Succès et leurs conditions
│   ├── tutoriel.json       Partie guidée (decks, étapes, textes)
│   ├── regles.json         Réglages de partie (actions par tour, taille du deck…)
│   └── cartes/
│       ├── personnages.json
│       └── sorts.json
├── outils/                 Scripts qui fabriquent les sons et le logo provisoires
├── src/
│   ├── app/                Écrans (un fichier = une route Expo Router)
│   │   ├── _layout.tsx     Racine : écran d'accueil animé au lancement
│   │   └── (onglets)/      Les cinq onglets : index (Boosters), collection, combat, quetes, compte
│   ├── components/         Composants d'interface partagés (combat/ : cartes de partie et animations)
│   ├── donnees/            Chargement et validation des fichiers de data/
│   ├── combat/             Moteur de partie et construction de deck
│   ├── boosters/           Tirage des boosters
│   ├── collection/         Collection du joueur
│   ├── quetes/             Quêtes
│   ├── retours/            Retours des joueurs (bug, idée) et page des admins
│   ├── cartesEnLigne/      Cartes ajoutées ou modifiées par les admins (éditeur de cartes)
│   ├── partiesEnLigne/     Parties en ligne, recherche d'adversaire, défis entre amis et classement
│   └── compte/             Compte, amis, profil
└── assets/                 Logo, icônes de l'appli, sons et illustrations des cartes
```

## Noms envisagés

Merge Conflict a été retenu parmi Kernel panic, prof.exe et return 0.
