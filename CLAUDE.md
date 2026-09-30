@AGENTS.md

# Journal de bord de Claude

Ce fichier est tenu par Claude et **mis à jour à chaque push**, à la demande du propriétaire du projet (GornSoup), pour qu'un autre Claude qui reprend le travail soit à jour. Il contient ma compréhension du projet, ce qui a été fait (entrées datées, les plus récentes en haut) et la suite prévue.

Règle pour tout Claude qui travaille ici : avant chaque push, ajoute une entrée au journal ci-dessous et corrige la partie « Compréhension du projet » si elle a changé.

## Compréhension du projet

- **Le jeu.** Merge Conflict est un jeu de cartes à collectionner numérique sur le thème de l'IUT info : les personnages sont les profs, les sorts sont les petits drames de la vie étudiante. Règles dans [docs/regles.md](docs/regles.md), cartes dans [data/cartes/](data/cartes/), application (5 onglets : Boosters, Collection, Combat, Quêtes, Compte) dans [docs/application.md](docs/application.md).
- **Stack.** Expo SDK 57 (React Native + web) en TypeScript, Expo Router, routes dans `src/app/`, le reste du code par module dans `src/` (combat, boosters, collection, quetes, compte). Cible : web, Android et iOS. Backend pas encore choisi (Firebase proposé).
- **Feuille de route.** [docs/livre-des-etapes.md](docs/livre-des-etapes.md) : 16 étapes à suivre dans l'ordre, une étape = une PR, avec un tableau d'avancement à mettre à jour et un tableau des décisions à faire trancher par le propriétaire avant chaque étape.
- **Contraintes du propriétaire.**
  - La **vie** et l'**attaque** des personnages doivent rester modifiables par lui : elles vivent uniquement dans `data/cartes/personnages.json`, jamais en dur dans le code (étape 1 : validation au chargement et en CI).
  - Le graphisme est hors périmètre pour l'instant.
  - Tout se fait en français (docs, messages d'erreur, commits).
  - Ce journal est mis à jour à chaque push.
- **Questions ouvertes.** [docs/questions-ouvertes.md](docs/questions-ouvertes.md) : presque aucun personnage n'a encore de stats (seul Tuffigo en arrêt, 3 / 0), plusieurs effets manquent, le nombre d'actions par tour, la main de départ et la taille du deck ne sont pas fixés.
- **Environnement de Claude.** Dans le conteneur cloud, `api.expo.dev` est bloqué : lancer les commandes Expo qui résolvent des versions avec `EXPO_OFFLINE=1` (par exemple `EXPO_OFFLINE=1 npx expo install <paquet> -- --save-dev`). Le registre npm est accessible.

## Vérifier son travail

```bash
npm run verifier   # lint + typecheck + tests, comme la CI GitHub Actions
```

Les tests vont dans des dossiers `__tests__/` à côté du code testé (jamais dans `src/app/`), avec des noms en `-test.ts`.

## Journal

### 2026-09-30 : livre des étapes et étape 0 (PR #2, branche `claude/project-thread-upi5j2`)

- Rédigé [docs/livre-des-etapes.md](docs/livre-des-etapes.md) à la demande du propriétaire, lié depuis le README.
- Étape 0 (socle technique) :
  - ESLint avec `eslint-config-expo` (flat config, `eslint.config.js`), script `npm run lint`.
  - Jest avec le preset `jest-expo` 57 et `@react-native/jest-preset` 0.86.3 (Jest 29, `@types/jest` 29), `"types": ["jest"]` dans `tsconfig.json`, script `npm test`.
  - Premier test : `src/boosters/__tests__/raretes-test.ts` vérifie que les chances de `data/boosters.json` totalisent 100 %.
  - Workflow `.github/workflows/verification.yml` (Node 22) : lint, typecheck et tests sur chaque PR et sur `main`.
  - Correction d'une apostrophe dans l'onglet Quêtes signalée par le lint.
- Créé ce journal.

**Prochaine étape.** Une fois la PR #2 fusionnée et la CI verte : étape 1, données des cartes modifiables et validées (identifiants stables, module `src/cartes/`, validation au chargement, `npm run verifier-cartes`, guide `docs/modifier-les-cartes.md`, `data/regles.json`).
