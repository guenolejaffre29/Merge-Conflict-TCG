# Livre des étapes

Feuille de route du développement de Merge Conflict. Claude la suit dans l'ordre, étape par étape, et la tient à jour au fil du projet.

Le graphisme (illustrations, thème, animations) est volontairement hors périmètre pour l'instant : les écrans restent sobres et fonctionnels, et seront habillés plus tard (étape 15).

## Comment ce livre est utilisé

- **Chaque étape est poussée directement sur `main`** (consigne du propriétaire, plus de pull requests), en un ou quelques commits clairs, après `git pull --rebase` et une vérification complète (`npm run verifier`).
- Une étape n'est **validée** que lorsque tous ses critères de validation sont remplis et que `npm run verifier` (lint, typecheck, tests) passe, en local et dans la CI de `main`.
- Avant de commencer une étape, Claude vérifie que les **décisions à trancher** qui la concernent (voir plus bas) ont une réponse. Sinon, il pose la question et, en attendant, prend une valeur par défaut clairement signalée comme provisoire, rangée dans un fichier de configuration pour être changée sans toucher au code.
- Après chaque étape, Claude met à jour le **tableau d'avancement** ci-dessous et, si besoin, les docs (`README.md`, `docs/`).
- Si une étape doit changer d'ordre ou de contenu, le livre est modifié dans le même commit, avec la raison.

## Tableau d'avancement

| # | Étape | État |
| --- | --- | --- |
| 0 | Socle technique | Validée |
| 1 | Données des cartes modifiables et validées | Validée |
| 2 | Moteur de partie : plateau et circulation des cartes | Validée |
| 3 | Moteur de partie : tours, actions, attaques, victoire | Validée, avec des règles provisoires (voir « Règles du combat » plus bas) |
| 4 | Effets des personnages et des sorts | Validée, avec des interprétations provisoires (voir [effets.md](effets.md)) ; réactions et Barème révisé programmés ; effets sans texte pas encore programmés |
| 5 | Partie jouable en local (deux joueurs sur le même appareil) | En cours (partie complète jouable sur le web, contre l'ordinateur ou à deux ; reste l'essai sur téléphone et la vie et l'attaque des personnages, qui jouent avec des valeurs d'essai en attendant) |
| 6 | Adversaire contrôlé par l'ordinateur | Validée |
| 7 | Boosters | Validée |
| 8 | Collection | Validée |
| 9 | Construction de deck | Validée |
| 10 | Comptes et sauvegarde en ligne | En cours (connexion Google sur le web et sauvegarde Firestore de la collection, des decks, du profil, des quêtes et des boosters, voir `src/enLigne/README.md` ; reste la connexion sur téléphone, qui attend l'étape 14) |
| 11 | Parties en ligne et classement | Fait, à valider par Mity avec deux vrais comptes (essayé avec deux comptes d'essai sur les émulateurs Firebase) ; sans serveur, ce sont les appareils qui vérifient les coups (voir l'étape 11) |
| 12 | Quêtes | Validée |
| 13 | Compte : profil, amis, vitrine | En cours (pseudo, statistiques, vitrine, photo de profil, amis avec code ami et défi entre amis faits ; reste la personnalisation du plateau) |
| 14 | Publication (web, Android, iOS) | En cours (version web prête : `npm run publier-web` vers Firebase Hosting, à lancer par Mity, voir [publier.md](publier.md) ; restent Android et iOS) |
| 15 | Graphisme | En cours (thème, cartes par rareté, catalogue, boosters et tous les écrans habillés, voir `docs/graphisme.md` ; restent les photos des profs et les animations d'attaque) |
| 16 | Outil d'équilibrage | Fait (`npm run equilibrage`, rapport dans [rapport-equilibrage.md](rapport-equilibrage.md)) ; vie et attaque des personnages réglées avec le 2026-10-02 |
| 17 | Première partie guidée | Fait, à valider par Mity (textes et déroulé dans `data/tutoriel.json`) |
| 18 | Recyclage des cartes en boosters | À faire |
| 19 | Retours des joueurs | Fait (bouton « Avis » dans le bandeau, page des retours pour les admins) ; à valider par Mity : republier `firestore.rules`, créer son document `admins/{uid}` et lire un retour envoyé depuis un téléphone |
| 20 | Échanges entre amis | Fait, à valider par Mity avec deux vrais comptes (essayé avec deux comptes d'essai sur les émulateurs Firebase) |
| 21 | Défi du jour | Fait, à valider par Mity (récompense et variantes provisoires dans `data/defi.json`) |
| 22 | Historique et statistiques de combat | Fait, à valider par Mity |
| 23 | Succès | Fait, à valider par Mity (14 succès d'exemple dans `data/succes.json`) |
| 24 | Garantie de rareté dans les boosters | Faite puis désactivée par Mity le 2026-09-30, à reprendre plus tard (remettre `garantie` dans `data/boosters.json`) |
| 25 | Sons et vibrations | Fait, à essayer sur téléphone par Mity (sons doux fabriqués par `outils/generer-sons.py`, refaits le 2026-10-05) |
| 26 | Animations de combat | Fait, vérifié dans le navigateur ; à essayer sur téléphone par Mity |
| 27 | Écran d'accueil | Fait (logo définitif du Figma depuis le 2026-12-04, `outils/logo-figma.py`) ; écran de démarrage à voir sur téléphone par Mity |

États possibles : À faire, En cours, Validée, Plus tard.

## Décisions à trancher

Questions reprises de [questions-ouvertes.md](questions-ouvertes.md). Chacune doit avoir une réponse du propriétaire **avant l'étape indiquée**. Une valeur provisoire peut servir pour avancer, mais elle doit être remplacée avant que l'étape soit validée.

| Décision | À trancher avant | Valeur provisoire proposée |
| --- | --- | --- |
| Vie et attaque de tous les personnages (seul Tuffigo en arrêt a 3 / 0) | Étape 5 | Le propriétaire les saisit dans `data/cartes/personnages.json`. En attendant, les personnages sans stats jouent avec les valeurs d'essai `partie_essai` de `data/regles.json` (3 de vie, 2 d'attaque), sans mention « essai » sur les cartes de combat (demande de GornSoup, 1er octobre). |
| Nombre d'actions par tour (3 ou 4) | Étape 3 | 3 |
| Taille de la main de départ | Étape 3 | 5 cartes |
| Qui commence | Étape 3 | Tirage au sort |
| Pioche automatique en début de tour, en plus de l'action « piocher » | Étape 3 | 1 carte |
| Règles du combat : attaque directe de la moyenne seulement quand la salle de classe adverse est vide ; une attaque par carte et par tour ; pas de riposte ; le remplaçant d'une carte morte est la première carte arrivée en salle des profs ; le premier joueur ne pioche pas à son premier tour ; rien ne se passe quand la pioche est vide | Étape 5 | Appliquées telles quelles dans `src/combat/partie.ts` |
| Effets sans texte (Tibermacine, Munoz, Ndreveloarisoa, Merciol, Papa Nours, Lelain, C'est trivial) ; effets écrits mais pas programmés (Roussas, Mathis, Etanyahou) | Étape 4 | Carte sans effet |
| Effets marqués « ? » (Maire de ScrumCity, Roirand, T-shirt de Roirand, Samuel, Moins de budget pour l'éducation) | Étape 4 | Interprétation la plus simple du texte, signalée dans le journal de `CLAUDE.md` |
| Nom de l'effet de Général Kamp | Étape 4 | « Au front ! » (document du 1er octobre) |
| Durée de l'effet du Sommier | Étape 4 | 2 tours (document du 1er octobre) |
| Effets de Semestre à l'étranger et d'Eduroam | Étape 4 | Écrits dans le document le 2026-10-02, programmés (voir [effets.md](effets.md)) |
| Taille du deck, nombre maximum d'exemplaires d'une même carte | Étape 9 | 20 cartes, 2 exemplaires maximum |
| Hébergement et base de données (comptes Google, collection, classement) | Étape 10 | Firebase (Authentication + Firestore) |
| Règles de gain de boosters (combien, comment on en obtient) | Étape 7 | 1 booster gratuit par jour |
| Récompenses et contenu des quêtes | Étape 12 | Tokens Claude (« pièces » dans le code) depuis le 2026-12-15 (GornSoup), qui achètent des boosters bonus dans la boutique de l'onglet Quêtes (prix dans `data/boosters.json`) ; quêtes dans `data/quetes.json` (plus de quêtes de combat depuis le 2026-12-14, le combat étant en rodage ; quêtes de boosters et de cartes) |
| Taux de recyclage : combien de points rapporte une carte selon sa rareté, combien coûte un booster, et quelles cartes on peut recycler (seulement les doubles ?) | Étape 18 | Seulement les exemplaires en trop (au-delà du maximum d'un deck) ; points croissants avec la rareté ; valeurs dans `data/boosters.json` |

---

## Étape 0 : Socle technique

**Objectif.** Avoir de quoi vérifier automatiquement chaque changement avant d'aller plus loin.

**Livrables.**
- Configuration du lint Expo (`npx expo lint`).
- Un outil de tests unitaires (Jest avec `jest-expo`, installé via `npx expo install`) et un premier test.
- Une intégration continue GitHub Actions qui lance lint, typecheck et tests sur chaque PR.
- Scripts `lint` et `test` dans `package.json`, documentés dans le README.

**Validation.** Une PR de test déclenche la CI, qui passe au vert ; un test volontairement faux la fait passer au rouge.

## Étape 1 : Données des cartes modifiables et validées

**Objectif.** Sortir toutes les caractéristiques des cartes du code, pour que le propriétaire puisse modifier lui-même la **vie** et l'**attaque** des personnages (et plus tard les autres valeurs) sans jamais toucher au TypeScript.

**Livrables.**
- Le fichier [data/cartes/personnages.json](../data/cartes/personnages.json) devient la **seule source** des stats : aucun nombre de vie ou d'attaque n'est écrit en dur dans le code. Chaque carte reçoit un identifiant stable (`id`) pour que renommer une carte ne casse pas les collections et les decks.
- Un court guide [docs/modifier-les-cartes.md](modifier-les-cartes.md) : où est le fichier, quels champs changer, exemples, comment vérifier son changement.
- Un **module de chargement** (`src/donnees/`, qui couvre aussi les règles et les boosters) qui lit les JSON et les **valide au chargement** : champs obligatoires présents, vie entière et supérieure ou égale à 1, attaque entière et supérieure ou égale à 0 (ou `null` tant que la carte n'est pas finie), identifiants uniques, rareté et catégorie connues.
- En cas d'erreur, un message clair en français qui nomme la carte et le champ fautif (par exemple : « Carte "Kamp" : l'attaque doit être un nombre entier positif, reçu "trois" »), affiché au démarrage de l'appli plutôt qu'un plantage.
- La même validation lancée par un script (`npm run verifier-cartes`) et par la CI, pour qu'une erreur de saisie soit repérée avant fusion.
- Les réglages de partie qui restent à trancher (actions par tour, main de départ, taille du deck…) rangés de la même façon dans un fichier `data/regles.json`, validé lui aussi.

**Validation.**
- Changer la vie ou l'attaque d'un personnage dans le JSON suffit pour que la nouvelle valeur apparaisse dans l'appli après rechargement, sans autre modification.
- Une valeur invalide (texte, nombre négatif, champ manquant) produit le message d'erreur attendu, dans l'appli et dans la CI.
- Des tests couvrent chaque règle de validation.

## Étape 2 : Moteur de partie, plateau et circulation des cartes

**Objectif.** Représenter une partie en TypeScript pur (sans interface), dans `src/combat/`.

**Livrables.**
- Modèle de l'état d'une partie : deux joueurs, moyenne, pioche, main, salle des profs, salle de classe (3 places), licenciement.
- Mise en place : mélange des decks, main de départ, choix du premier joueur (valeurs lues dans `data/regles.json`).
- Déplacements autorisés : Main → Salle des profs → Salle de classe → Licenciement, sans saut d'étape, avec les exceptions de [regles.md](regles.md) (remplacement gratuit après une mort, première carte gratuite).
- Hasard injectable (graine) pour rendre les parties reproductibles en test.

**Validation.** Tests unitaires sur chaque déplacement autorisé et interdit, et sur les deux exceptions.

## Étape 3 : Tours, actions, attaques et victoire

**Objectif.** Pouvoir dérouler une partie complète sans effets spéciaux.

**Livrables.**
- Tour de jeu avec un budget d'actions : poser, avancer, attaquer, piocher, fin de tour.
- Résolution des attaques avec la vie et l'attaque lues dans les données de l'étape 1 : une carte arrivée à 0 de vie part au licenciement, l'attaque directe baisse la moyenne adverse.
- Fin de partie quand une moyenne passe sous 1.
- Liste des actions possibles à un instant donné (servira à l'interface et à l'adversaire ordinateur).

**Validation.** Une partie simulée entièrement par des tests arrive à une victoire ; aucune action illégale n'est acceptée ; les décisions de l'étape sont tranchées.

## Étape 4 : Effets des personnages et des sorts

**Objectif.** Faire fonctionner les effets décrits dans les cartes.

**Livrables.**
- Système d'effets : instantanés, de longue durée (compteur de tours), usage unique par partie pour les personnages, arrêt des effets quand la carte part au licenciement.
- Les effets de chaque personnage et chaque sort, décrits dans les données (type d'effet et paramètres) plutôt qu'écrits un par un dans le code quand c'est possible, pour qu'on puisse aussi ajuster leurs valeurs (par exemple « -3 de moyenne ») dans le JSON.
- Liste des cartes dont l'effet reste provisoire.

**Validation.** Un test par effet ; les décisions de l'étape sont tranchées ou leurs valeurs provisoires signalées dans le journal de `CLAUDE.md`.

## Étape 5 : Partie jouable en local

**Objectif.** Jouer une vraie partie dans l'onglet Combat, à deux sur le même appareil, avec une interface simple.

**Livrables.**
- Écran de plateau : zones des deux joueurs, main, moyenne, actions restantes, cartes avec leur nom, vie, attaque et effet.
- Choix des actions à la souris ou au doigt, uniquement parmi les actions légales.
- Decks de test générés à partir de toutes les cartes qui ont des stats.
- Écran de fin de partie.

**Validation.** Une partie complète se joue sur le web et sur téléphone (Expo Go) ; toutes les cartes utilisées ont une vie et une attaque saisies par le propriétaire.

## Étape 6 : Adversaire contrôlé par l'ordinateur

**Objectif.** Pouvoir jouer seul.

**Livrables.** Un adversaire simple qui choisit parmi les actions légales avec quelques priorités (attaquer quand c'est possible, protéger sa moyenne), et un mode « Partir en partiel » contre lui.

**Validation.** L'ordinateur termine toujours son tour sans erreur ; 100 parties simulées ordinateur contre ordinateur se terminent toutes.

## Étape 7 : Boosters

**Objectif.** Ouvrir des boosters dans l'onglet Boosters.

**Livrables.** Tirage de 5 cartes selon [data/boosters.json](../data/boosters.json) (probabilités modifiables dans ce fichier, validées au chargement comme à l'étape 1), cas particulier de la dernière carte, écran d'ouverture.

**Validation.** Un test statistique sur un grand nombre de tirages retrouve les probabilités du fichier ; la somme des chances est vérifiée au chargement.

## Étape 8 : Collection

**Objectif.** Garder les cartes obtenues et les afficher.

**Livrables.** Collection stockée sur l'appareil, onglet Collection avec tri par rareté et compteur d'exemplaires, détail d'une carte (vie, attaque, effet).

**Validation.** Les cartes d'un booster ouvert apparaissent dans la collection et y restent après redémarrage de l'appli.

## Étape 9 : Construction de deck

**Objectif.** Composer ses decks à partir de sa collection.

**Livrables.** Écran de construction (ouvert depuis l'onglet Collection, pour laisser l'onglet Combat au moteur), règles de deck lues dans `data/regles.json`, sauvegarde de plusieurs decks, choix du deck avant une partie.

**Validation.** Un deck invalide (trop de cartes, carte non possédée) est refusé avec un message clair ; une partie se lance avec le deck choisi. En attendant leurs stats, les personnages qui n'en ont pas entrent dans un deck avec les valeurs d'essai.

## Étape 10 : Comptes et sauvegarde en ligne

**Objectif.** Se connecter avec Google et retrouver sa collection sur tous ses appareils.

**Livrables.** Connexion Google, stockage en ligne de la collection, des decks et des statistiques, reprise de la collection locale lors de la première connexion.

**Validation.** Même compte sur le web et sur téléphone : même collection, mêmes decks.

## Étape 11 : Parties en ligne et classement

**Objectif.** Affronter d'autres joueurs.

**Livrables.** Recherche d'adversaire, partie en ligne où le serveur vérifie les actions avec le moteur des étapes 2 à 4, classement affiché dans l'onglet Combat.

**Validation.** Deux comptes jouent une partie complète en ligne ; une action illégale envoyée à la main est refusée ; le classement se met à jour.

**Réalisé (2026-10-02).** Sans serveur, faute de Cloud Functions sur le forfait gratuit de Firebase : chaque appareil rejoue la partie avec le moteur et refuse un coup interdit de l'autre, ce qui annule la partie ; les règles Firestore font respecter le tour, interdisent de réécrire les coups déjà joués et ne laissent bouger le classement que de +30 ou −20 après une partie finie. Limites et passage possible au forfait Blaze dans [questions-ouvertes.md](questions-ouvertes.md), fonctionnement dans `src/enLigne/README.md`.

## Étape 12 : Quêtes

**Objectif.** Remplir l'onglet Quêtes.

**Livrables.** Quêtes journalières, hebdomadaires, mensuelles et d'événement, définies dans un fichier de données (objectif, récompense, durée) et suivies sur les boosters ouverts, les combats et la collection.

**Validation.** Une quête se complète en jouant et donne sa récompense une seule fois ; elle se renouvelle à la bonne période.

## Étape 13 : Compte, profil, amis, vitrine

**Objectif.** Compléter l'onglet Compte.

**Livrables.** Nom et statistiques, photo de profil, amis (ajout, liste, défi), vitrine d'exposition de cartes, choix de personnalisation du plateau (sans les visuels définitifs).

**Validation.** Deux comptes deviennent amis et voient la vitrine l'un de l'autre.

## Étape 14 : Publication

**Objectif.** Mettre l'appli entre les mains des joueurs.

**Livrables.** Version web en ligne, builds Android et iOS avec EAS (`eas build`, `eas submit`), mises à jour à distance avec `eas update`.

**Validation.** L'appli s'installe depuis un lien de test sur Android et iOS et s'ouvre sur le web.

**Avant de publier.** Les boosters illimités (`BOOSTERS_ILLIMITES` de `src/boosters/modeTest.ts`, demandés par Mity le 2026-09-30 pour les tests) ne valent plus qu'en développement depuis le 2026-10-03, et seulement avec `EXPO_PUBLIC_BOOSTERS_ILLIMITES=1` depuis le 2026-10-05 : un booster par jour partout ailleurs. Les collections ont été remises à zéro le 2026-10-05 (`src/collection/remiseAZero.ts`).

**Version web.** Firebase Hosting, `npm run publier-web` ; marche à suivre dans [publier.md](publier.md).

## Étape 15 : Graphisme

Illustrations des cartes (`assets/cartes/`), rendu des raretés (holographique, full art…), thème, animations. Ouverte par Mity le 2026-09-30 avec des cartes d'exemple : le style retenu est décrit dans [graphisme.md](graphisme.md).

## Étape 16 : Outil d'équilibrage

Proposée par Claude et retenue par Mity le 2026-09-30.

**Objectif.** Aider à régler la vie, l'attaque et les effets des cartes avec des chiffres plutôt qu'au jugé.

**Livrables.** Une commande (par exemple `npm run equilibrage`) qui fait jouer l'ordinateur contre lui-même des milliers de parties avec des decks tirés au hasard, en s'appuyant sur le moteur (`src/combat/`) et l'adversaire ordinateur (`src/ordinateur/`). Elle produit un rapport lisible : taux de victoire des decks qui contiennent chaque carte, cartes jamais ou rarement jouées, effets les plus décisifs, durée moyenne des parties en tours. Le rapport se relance après chaque changement de `data/cartes/`.

**Validation.** Mity change la vie ou l'attaque d'une carte, relance la commande et voit le taux de victoire de cette carte bouger dans le rapport.

## Étape 17 : Première partie guidée

Proposée par Claude et retenue par Mity le 2026-09-30.

**Objectif.** Qu'un nouveau joueur comprenne le combat sans lire les règles.

**Livrables.** Au premier lancement de l'onglet Combat (et à la demande ensuite), une partie contre l'ordinateur avec un deck et un tirage fixés, découpée en étapes courtes qui expliquent une chose à la fois : poser en salle des profs, envoyer en salle de classe, attaquer, la moyenne sur 20, les effets et les sorts, les réactions. Le joueur ne peut faire que l'action demandée à chaque étape. Textes dans les données, pour pouvoir les modifier sans toucher au code.

**Validation.** Quelqu'un qui n'a jamais joué finit la partie guidée seul, puis gagne une partie normale contre l'ordinateur.

## Étape 18 : Recyclage des cartes en boosters

Proposée par Claude, précisée par Mity le 2026-09-30 : les cartes recyclées servent à acheter des boosters.

**Objectif.** Donner une utilité aux cartes en double.

**Livrables.** Recycler des cartes de sa collection rapporte des points, selon leur rareté ; avec assez de points, on achète un booster qui s'ajoute aux boosters bonus. Valeurs (points par rareté, prix d'un booster) dans les données. Écran de recyclage depuis la Collection, avec confirmation. Les cartes exposées dans la vitrine ou utilisées dans un deck sont protégées.

**Validation.** Recycler des doubles donne des points, les points achètent un booster, le booster s'ouvre normalement, et la collection comme les points restent justes après rechargement et sur un autre appareil.

## Étape 19 : Retours des joueurs

Demandée par Mity le 2026-09-30.

**Objectif.** Que les joueurs puissent signaler un bug ou donner leur avis depuis le jeu.

**Livrables.** Un bouton « Donner mon avis » accessible partout, qui envoie un message (type : bug, idée, autre), avec l'onglet ouvert, la version de l'appli et l'appareil, enregistré dans Firebase. Une façon simple pour Mity de lire ces retours.

**Validation.** Un testeur envoie un retour depuis son téléphone et Mity le lit.

## Étape 20 : Échanges entre amis

Proposée par Claude et retenue par Mity le 2026-09-30, comme les étapes 21 à 27.

**Objectif.** Échanger des cartes avec ses amis, le cœur d'un jeu de cartes à collectionner.

**Livrables.** Depuis la page d'un ami : proposer une de ses cartes (dans une rareté précise) contre une des siennes. L'ami accepte ou refuse ; celui qui propose peut annuler tant que ce n'est pas accepté. La carte proposée est mise de côté pendant l'attente, pour qu'elle ne soit pas échangée deux fois. Liste des échanges en cours dans l'onglet Compte.

**Validation.** Deux comptes échangent une carte ; chacun a la carte de l'autre, sur tous ses appareils.

## Étape 21 : Défi du jour

**Objectif.** Une raison de revenir chaque jour.

**Livrables.** Chaque jour, une partie contre l'ordinateur avec des decks imposés, la même pour tous les joueurs (tirée d'une graine liée à la date). Une victoire donne une récompense, une fois par jour. Réglages (récompense, taille des decks) dans les données.

**Validation.** Deux joueurs ont le même défi le même jour, un défi différent le lendemain, et la récompense ne se gagne qu'une fois.

## Étape 22 : Historique et statistiques de combat

**Objectif.** Voir ses progrès en combat.

**Livrables.** Chaque partie finie est enregistrée (date, mode, adversaire, résultat, nombre de tours, cartes jouées) et sauvegardée en ligne. L'onglet Compte montre victoires, défaites, série en cours et carte la plus jouée ; la page d'un ami montre ses victoires.

**Validation.** Après quelques parties, les chiffres du Compte correspondent aux parties jouées, aussi sur un autre appareil.

## Étape 23 : Succès

**Objectif.** Des objectifs à long terme, dans l'humour du jeu.

**Livrables.** Des succès décrits dans les données (nom, texte, condition), par exemple « Redoublant » (perdre 10 parties) ou « Major de promo » (gagner sans perdre de moyenne). Ils se débloquent automatiquement, s'affichent dans le Compte et sur la page d'un ami.

**Validation.** Un succès se débloque au bon moment, une seule fois, et reste débloqué après rechargement.

## Étape 24 : Garantie de rareté dans les boosters

**Objectif.** Éviter les longues séries de boosters sans carte rare.

**Livrables.** Après un nombre de boosters sans carte d'une rareté minimale (valeurs dans `data/boosters.json`, par exemple Full Art ou mieux tous les 10 boosters), le booster suivant en contient une. Le compteur est sauvegardé avec les boosters.

**Validation.** Test sur des milliers de tirages : jamais plus de N boosters d'affilée sans la rareté garantie, et les probabilités affichées restent justes.

## Étape 25 : Sons et vibrations

**Objectif.** Rendre l'ouverture des boosters et les combats plus vivants.

**Livrables.** Sons à l'ouverture d'un booster et au retournement des cartes, plus marqués pour les raretés hautes ; vibrations sur téléphone (plus fortes pour les cartes rares). Un réglage pour couper le son.

**Validation.** Sur téléphone, une carte Secrète sonne et vibre plus fort qu'une Commune ; le réglage coupe tout.

## Étape 26 : Animations de combat

**Objectif.** Que les coups se voient.

**Livrables.** La carte qui attaque s'avance vers sa cible, les dégâts s'affichent en chiffres qui s'envolent, la barre de moyenne tremble quand elle baisse, une carte qui meurt disparaît avec un effet.

**Validation.** Une partie contre l'ordinateur montre chaque attaque et chaque perte de moyenne, sans ralentir le jeu.

## Étape 27 : Écran d'accueil

**Objectif.** Une entrée soignée dans le jeu.

**Livrables.** Écran de démarrage avec le logo « Merge Conflict » pendant le chargement (configuration Expo), puis une courte animation d'entrée.

**Validation.** Au lancement, sur le web et sur téléphone, le logo s'affiche avant les onglets.
