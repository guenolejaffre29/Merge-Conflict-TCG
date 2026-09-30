@AGENTS.md

# Merge Conflict : notes pour les sessions Claude

Plusieurs sessions Claude travaillent sur ce dépôt en parallèle, sans se voir. Ce fichier est leur point de passage : chaque session le **lit en entier avant de commencer** et le **met à jour dans le même commit** que son travail.

## Le projet en bref

Jeu de cartes à collectionner qui parodie les profs de l'IUT info. Tout le détail est dans le dépôt, ne pas le recopier ici :

- Présentation, stack et arborescence : [README.md](README.md)
- Règles du combat : [docs/regles.md](docs/regles.md)
- Onglets de l'application : [docs/application.md](docs/application.md)
- Cartes et raretés : [docs/cartes.md](docs/cartes.md), données dans [data/](data/)
- Ce qui reste à trancher : [docs/questions-ouvertes.md](docs/questions-ouvertes.md)

Source de vérité du game design : le document Google Docs de Mity (`1nGbe-R-qtmDyv0uLYQapoTYoqHzkMW0zIfEMELIlDPo`). Si le code ou les docs le contredisent, c'est le doc qui gagne, et on corrige les docs.

## Décisions prises

Une ligne par décision, avec la date et qui l'a prise. Ne pas revenir dessus sans l'accord de Mity.

- 2026-09-30 (Mity) : web + Android + iOS avec Expo (React Native), TypeScript, Expo Router.
- 2026-09-30 : les cartes vivent dans `data/*.json`, pas en dur dans le code.
- 2026-09-30 : l'ordre du développement suit `docs/livre-des-etapes.md` (PR #2, en attente de fusion) ; le lire avant de choisir quoi faire.

## Conventions

- Code, commits, docs et interface en français.
- Une branche par session (`claude/...`), fusion dans `main` par pull request.
- Avant de déclarer une tâche finie : `npm run typecheck` (et `npx expo lint` quand il sera configuré).
- Une règle de jeu qui change se reflète dans `docs/regles.md` ou `docs/questions-ouvertes.md` dans le même commit.

## Travaux en cours

Qui fait quoi en ce moment, pour éviter que deux sessions touchent les mêmes fichiers. Chaque session ajoute sa ligne en commençant et la retire quand sa PR est fusionnée.

| Branche | Sujet | Fichiers touchés |
| --- | --- | --- |
| `claude/project-thread-upi5j2` | Livre des étapes, feuille de route (PR #2) | `docs/livre-des-etapes.md`, `README.md` |

## Journal des sessions

Le plus récent en haut. Trois à cinq lignes par entrée : ce qui a été fait, ce qui a été appris, ce qui reste. Ne pas réécrire les entrées des autres sessions.

### 2026-09-30 · `claude/project-thread-43wxbf`
- Ajouté ce CLAUDE.md pour que les sessions Claude se passent le relais.
- Lu le doc de conception : il cite ~51 profs (13 secrets) et ~35 sorts, dont une quinzaine sans effet défini ; déjà reporté dans `docs/questions-ouvertes.md`.
- Point à surveiller : le doc hésite entre 2 et 3-4 actions par tour, et entre 5, 7 ou pas de limite pour la main.

### 2026-09-30 · `claude/project-thread-mnv8et` (PR #1, fusionnée)
- README, docs, données des cartes et appli Expo avec les cinq onglets (écrans vides).
- Reconstitué depuis l'historique git par la session suivante.
