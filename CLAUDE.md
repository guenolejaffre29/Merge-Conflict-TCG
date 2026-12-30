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
- 2026-09-30 : l'ordre du développement suit `docs/livre-des-etapes.md` ; le lire avant de choisir quoi faire.
- 2026-09-30 (GornSoup) : la vie et l'attaque des personnages doivent rester modifiables par le propriétaire ; elles vivent uniquement dans `data/cartes/personnages.json`, validé au chargement et en CI (étape 1 du livre).
- 2026-09-30 (Mity) : les cartes marquées `secrete` sont les cartes secrètes (rareté Secrète) ; toutes les autres existent en Commune, Holographique, Full Art, Alternative et Alternative Full Art. Remplacée le 2026-10-01, voir plus bas.
- 2026-09-30 : pour faire avancer les quêtes, le code appelle `signaler()` de `useQuetes()` (`src/quetes/QuetesProvider.tsx`). Le moteur de combat devra signaler `{ type: 'jouer_combats' }` à chaque partie finie et `{ type: 'gagner_combats' }` à chaque victoire.
- 2026-09-30 (GornSoup) : le graphisme est hors périmètre pour l'instant.
- 2026-09-30 (Mity) : le graphisme est lancé, dans le style de ses cartes d'exemple (violet et lavande, or pour les raretés hautes) ; décrit dans `docs/graphisme.md`. Les écrans utilisent `src/theme/theme.ts` et les briques de `src/components/ui.tsx`.
- 2026-09-30 (provisoire, sans réponse de GornSoup) : 3 actions par tour et main de départ de 5 cartes ; autres choix provisoires du moteur listés dans `docs/regles.md` (section 5 bis) et `docs/questions-ouvertes.md`.
- 2026-09-30 (GornSoup) : ce fichier est mis à jour à chaque push, comme journal de bord.
- 2026-09-30 : le code lit les fichiers de `data/` uniquement via `donnees()` de `src/donnees/`, qui les valide ; une règle ESLint interdit de les importer ailleurs. Valeurs provisoires des règles de partie dans `data/regles.json` (voir le livre des étapes).
- 2026-09-30 (provisoire, en attendant les stats de GornSoup) : un personnage sans vie ni attaque joue avec `partie_essai` de `data/regles.json` (3 / 2), en partie comme dans les decks ; l'écran l'affiche « essai ». Passer par `catalogueDePartie()` de `src/combat/preparation.ts`.

- 2026-09-30 (Mity) : garantie de rareté des boosters désactivée pour l'instant, on en reparlera ; le code reste (bloc `garantie` à remettre dans `data/boosters.json`).
- 2026-09-30 (Mity) : comptes et sauvegarde en ligne avec Firebase (projet `merge-conflict-tcg`, Authentication Google + Firestore). Le code passe par `src/enLigne/` ; règles de sécurité dans `firestore.rules`, à publier dans la console par Mity.
- 2026-10-01 (GornSoup, document de conception du 1er octobre) : chaque personnage a ses raretés dans `raretes` de `data/cartes/personnages.json` (profs de base en Commune / Holographique / Full Art, versions alternatives en Alternative / Alternative Full Art, secrètes en Secrète, les quatre créateurs en Secrète +). Les sorts sont dans `raretes_des_sorts` de `data/boosters.json` : Commune, Holographique et Full Art seulement (GornSoup, 2026-10-02). Le code passe par `raretesDeCarte()` et `estSecrete()` de `src/donnees/`. Vie et attaque restent à fixer après les tests d'équilibre.
- 2026-10-01 (GornSoup) : les cartes personnages sont aussi dans Figma, fichier « Merge Conflict TCG – Cartes » (https://www.figma.com/design/t6ICZKajbMmwD3R4nSyp6x) : une page par rareté, un composant par rareté dans la page Modèles (modifier le modèle met à jour toutes les cartes de la rareté). Les sorts y sont depuis le 2026-10-02 (voir plus bas).
- 2026-10-01 (GornSoup) : la rareté Secrète + s'appelle Légendaire (jeu et Figma). Les sauvegardes, vitrines et échanges qui portent encore « Secrète + » sont relus en Légendaire par `nomDeRarete()` de `src/collection/collection.ts`.
- 2026-10-01 (GornSoup) : les cartes du jeu et le booster suivent le fichier Figma (couleurs par rareté dans `theme.ts`, décors dans `src/components/carte/decor.tsx`, sachet dans `Paquet.tsx`, image `assets/booster.webp` exportée du Figma depuis le 2026-12-02) ; seules les données de `data/` changent le contenu des cartes. Dans la Collection et le catalogue, les cartes s'inclinent au survol ou au toucher (`CarteInclinable`).
- 2026-10-01 (GornSoup) : mise en page inspirée d'Hémicycle, dans nos couleurs (titres à empattements, bords fins, tuiles de chiffres, barre d'onglets flottante avec pastilles), sans rien ajouter au jeu qu'il n'a pas demandé. Le Boosters (page principale) tient sans défiler : 5 chiffres en pastilles avec petits logos en couleur et intitulé (depuis le 2026-12-03, `PastillesStats.tsx`) (plus de « Nouvelles » depuis le 2026-12-03, GornSoup ; jamais de texte coupé ; sur téléphone, 4 petites pastilles sans intitulé sur une ligne, sans Boosters : étiquette dorée du nombre de boosters sous le sachet et chances dans une fenêtre « Chances d'obtention »), le sachet en grand avec les chances sur le côté, sans bouton d'ouverture ; les autres chiffres sont dans le Compte. Logo et titre du jeu en haut de tous les onglets. La Collection est le catalogue, les decks s'ouvrent depuis elle. Un deck ne prend que les exemplaires possédés, deux au plus (`exemplairesPermis()` de `src/decks/decks.ts`). Décrit dans `docs/graphisme.md`.
- 2026-10-01 (GornSoup) : l'écran de combat tient sans défiler. Téléphone : camps à gauche (soi) et à droite, salles de classe face à face au milieu ; PC : adversaire en haut, soi en bas, chaque salle des profs sur une ligne. Les cartes de combat sont celles de la Collection (même dessin, inclinaison et reflets). Salle des profs limitée à 5 places (`places_salle_des_profs` de `data/regles.json`), main en éventail en bas, main adverse de dos en haut. Pas de bouton pour poser ni attaquer : on touche la carte puis la place ou la cible ; une carte du plateau ouvre un petit menu (Se déplacer, Attaquer, Jouer l'effet). Une carte posée s'affiche en grand avant d'aller à sa place. Décrit dans `docs/graphisme.md`.
- 2026-10-01 (GornSoup) : en combat, plus de mention « essai » sur les cartes ; le nombre d'actions restantes (« 2 actions ») est au-dessus du cadre du joueur dont c'est le tour, hors du cadre. Chaque joueur a sur le plateau une pioche (pile de dos de cartes, compteur à côté) et une défausse (cartes licenciées empilées face visible) de la taille d'une carte, dans une même colonne : à droite en miroir de l'en-tête sur PC, sous la salle de classe sur téléphone. Une carte piochée vole de la pioche à la main, une carte licenciée ou un sort joué vole à la défausse ; la barre d'onglets est cachée pendant une partie (`useDemanderPleinEcran()` de `src/components/PleinEcran.tsx`) ; le nom des cartes est toujours écrit en entier, plus petit s'il le faut. Sur PC, le journal de la partie est à gauche du plateau, sans cadre, un message après l'autre ; l'ordinateur joue plus lentement.
- 2026-10-01 (GornSoup) : l'ouverture des boosters suit le déroulé de Pokémon TCG Pocket (découpe au doigt, pile qu'on chasse, rares face cachée, récapitulatif), avec nos propres visuels et sons ; décrite dans `docs/graphisme.md`.
- 2026-10-02 (GornSoup) : les cartes sort ont leur propre design dans Figma (page « Sorts », 33 sorts × Commune, Holographique et Full Art) : cadre bleu nuit, nom dans un bandeau, hexagone + / − / ± (vert bonus, rouge malus, or au choix, gris sans type), illustration en arche, ruban « SORT · BONUS », effet centré. Pas d'attaque ni de cœur, pas de médaillon de catégorie en haut. Dans le jeu depuis le 2026-10-02 : `CarteSort` de `src/components/carte/CarteSort.tsx`, appelé par `CarteVisuelle` pour tout sort (Collection, boosters, combat, decks).
- 2026-10-02 (Mity) : les admins ajoutent et modifient les cartes depuis l'appli (Compte > « Modifier les cartes »). Ces cartes sont dans Firestore (`cartes/{id}`) et, au lancement, remplacent ou complètent celles de `data/cartes/`, avec la même validation (`avecModifs()` / `utiliserModifs()` de `src/donnees/`). `donnees()` renvoie donc les cartes du jeu avec celles en ligne ; `donneesDuJeu()` donne `data/` seul.
- 2026-10-02 (GornSoup) : chances de Full Art, Alternative et Alternative Full Art divisées par deux environ (5 / 5 / 2 %, dernière carte 8 / 7 / 4 %), le reste va à la Commune (62,5 %, dernière carte 60 %) ; Holographique, Secrète et Légendaire inchangées.
- 2026-10-02 (GornSoup) : les écrans suivent les pages Figma « Accueil » et « … (écran) » : ciel étoilé en image derrière tout (`FondEtoile`), titres en Playfair Display, bandeau, barre d'onglets flottante (`BarreOnglets`), panneaux, tuiles, puces et boutons de `ui.tsx` refaits ; plus d'hémicycle sur l'accueil (scène du sachet et panneau des chances). Détails dans `docs/graphisme.md`.
- 2026-10-02 (GornSoup) : un clic droit sur une carte, partout dans le jeu, l'affiche en grand (appui long en combat sur téléphone), sans action de jeu : `CarteEnGrandProvider` à la racine, `useCarteEnGrand()`. Une carte face cachée passe `agrandissable={false}` à `CarteVisuelle`.
- 2026-10-02 (Mity) : vie et attaque des personnages fixées par l'outil d'équilibrage (`npm run equilibrage -- --regler`), qu'on peut relancer après chaque changement de cartes ; les valeurs du document qui s'en écartent sont listées dans `docs/questions-ouvertes.md`.
- 2026-10-02 (Mity) : les sorts ne coûtent pas d'action (`"cout": 0` dans leur `regle`), sauf « Moins de budget pour l'éducation » (1) et Kiosque (2). Remplacée le 2026-10-05, voir plus bas.
- 2026-10-05 (GornSoup) : les sorts coûtent de nouveau 1 action (plus de `"cout": 0` dans `data/cartes/sorts.json`), Kiosque 2. Vie et attaque avaient été réglées avec des sorts gratuits : à relancer (`npm run equilibrage -- --regler`) si Mity valide.
- 2026-10-05 (GornSoup) : en combat, la pioche est juste avant la salle de classe et la défausse juste après (au-dessus et en dessous sur téléphone, à gauche et à droite sur PC) ; les cartes de la défausse sont tête en bas ; un bandeau prévient le joueur quand un effet ou un sort adverse le touche ; sons doux (`outils/generer-sons.py`).
- 2026-10-05 (Mity) : le site publié n'ouvre le jeu qu'aux comptes Google invités et aux admins. Invités dans `invites/{adresse}` (Gmail en minuscules), gérés par les admins dans Compte > « Gérer les invités » ; `firestore.rules` ferme toute la base aux autres, sauf l'envoi d'un retour. Le code passe par `src/invitations/` et `<PorteInvitation>` (racine) ; détails dans `docs/publier.md`.
- 2026-10-05 (GornSoup) : règles du semestre, chacune réglable ou désactivable dans `data/regles.json` : partiels en semaine 10 (mort subite depuis le 2026-10-05 : chaque attaque licencie la carte visée et chaque tour coûte 2 de moyenne, plus de verdict à la meilleure moyenne ; le second joueur a 1 action de plus à son premier tour), calendrier universitaire (un événement toutes les 3 semaines), machine à café (une tasse paie l'effet d'un prof), heures sup (1 action gardée), tours sans attaque, matières (combos de salle de classe, aucun prof n'a encore sa matière). Détail dans `docs/regles.md` (5 ter). Le moteur passe par `evenementEnCours()`, `semaineDuTour()`, `payeAuCafe()`, `bonusDeMatiere()` de `src/combat/partie.ts` ; la partie guidée et les tests d'effets jouent avec `reglesDeBase()`.
- 2026-10-05 (GornSoup) : en combat sur PC, survoler une carte ouvre à côté d'elle une bulle avec son effet écrit, sa vie, son attaque et sa description (`ApercuSurvol`, contexte `SurvolCarte` de `CarteJeu.tsx`), et les cartes de la main sont plus grandes ; le téléphone garde l'appui long.
- 2026-10-02 (provisoire, étape 11 choisie par Mity) : parties en ligne sans serveur (pas de Cloud Functions sur le forfait gratuit) : chaque appareil rejoue la partie avec le moteur et vérifie les coups de l'autre, les règles Firestore font respecter le tour et le classement (+30 / −20). Le code passe par `src/partiesEnLigne/` ; deux jeux dont les cartes ou `data/regles.json` diffèrent ne sont pas jumelés (`versionDuJeu()`). Limites et option Blaze dans `docs/questions-ouvertes.md`.
- 2026-10-03 (GornSoup) : la version web est en ligne sur Firebase Hosting (https://merge-conflict-tcg.web.app), publiée automatiquement à chaque push sur `main` (une fois par jour depuis le 2026-12-10, voir plus bas) par `.github/workflows/firebase-hosting-merge.yml`. Pas GitHub Pages : le dépôt est privé. Secret à créer une fois, voir `docs/publier.md`.
- 2026-10-05 (Mity) : collections de tout le monde remises à zéro avant l'ouverture aux invités, et un booster gratuit par jour partout, même avec `expo start` (boosters illimités seulement avec `EXPO_PUBLIC_BOOSTERS_ILLIMITES=1`, jamais dans la version publiée). La collection et la réserve de boosters sont sauvegardées, sur l'appareil et en ligne, avec la marque `REMISE_A_ZERO` de `src/collection/remiseAZero.ts` ; une sauvegarde sans elle est relue vide. Changer la marque refait une remise à zéro.
- 2026-10-06 (GornSoup) : les illustrations des cartes Commune, Holographique et Full Art viennent du Figma (calque « Illustration – image », même cadrage) : images dans `assets/cartes/<id>.webp` (Commune et Holographique) et `<id>-full-art.webp`, branchées par `illustrationDe(id, rarete)` de `src/components/carte/illustrations.ts`. Même chose pour Alternative (image cadrée, `<id>.webp`), Alternative Full Art, Secrète et Légendaire (image pleine, `<id>-full-art.webp`) depuis le 2026-10-06. Pour une image ratée, un admin la remplace dans l'éditeur de cartes (l'image en ligne passe avant). Sur une photo, le reflet holo est à 35 % de sa force (GornSoup) ; les cartes non obtenues de la Collection sont plus floues (`BlurView` à 60).
- 2026-11-27 (GornSoup) : boosters illimités pour tester sur le site publié, réservés aux admins (document `admins/{uid}`) : interrupteur « Boosters illimités (test, admins) » dans Compte > Réglages, gardé sur l'appareil (`boostersIllimites` de `src/sons/reglages.ts`, lu par `BoostersProvider`). Les cartes tirées vont dans la vraie collection du compte. Aucun e-mail dans le dépôt.
- 2026-11-27 (GornSoup) : numéros des cartes dans le Figma : « n / t », sans zéros devant, t = communes + alternatives de personnages (37). Communes 1 à 27 (Holographique et Full Art reprennent le numéro de leur Commune), Alternatives 28 à 37 (Alternative Full Art pareil), Secrètes à la suite (38/37…), Légendaires 0/37, −1/37… ; sorts à part, S1/33 à S33/33. Logo de rareté en bas à gauche : rond, losange, triangle, étoile, deux étoiles, trois petites étoiles dorées en pyramide (Secrète), petit dragon enroulé (Légendaire). Roussas passe d'Alternative à Commune / Holographique / Full Art, nouvelle secrète Le Hockeyeur. Le jeu suit depuis le 2026-11-27 (`numerotation()` et `texteNumero()` de `src/components/carte/infosCarte.ts`, `SymboleRarete.tsx`) ; Roussas est placé après Pham à Chypre dans `personnages.json` pour avoir le numéro 27 comme dans le Figma.
- 2026-12-02 (GornSoup) : les cartes personnages du jeu reprennent exactement le Figma (noms, noms et textes d'effet, descriptions, images) ; les sorts restent à part. La rareté Légendaire s'appelle Créateur (jeu et Figma) : sauvegardes, échanges, vitrines, cartes vues et cartes modifiées en ligne qui portent « Légendaire » (ou « Secrète + ») sont relues en Créateur (`nomDeRarete()` de `src/collection/collection.ts`, `avecRaretesRenommees()` de `src/donnees/index.ts`). Le reflet brillant (Holo, Full Art, Alternative Full Art, Secrète, Créateur, et sorts dans le Figma) est repoussé dans les coins pour ne plus passer sur le visage.
- 2026-11-27 (GornSoup) : god packs. Après 20 boosters d'affilée sans carte Alternative ou plus rare, tous ouverts dans les dernières 24 h, le booster suivant est un god pack : chaque carte est Alternative Full Art (75 %), Secrète (15 %) ou Légendaire (10 %), réglable dans `god_pack` de `data/boosters.json`. La série est dans la réserve de boosters sauvegardée (`sansAlternative`) ; un admin peut demander un seul god pack (Compte > Réglages, « Déclencher »). Code : `src/boosters/godPack.ts`, « ✦ GOD PACK ✦ » en haut de l'ouverture. Remplacée le 2026-12-03, voir plus bas.
- 2026-12-01 (GornSoup) : l'onglet Combat affiche « En cours de rodage » sur toute la page, sauf pour les admins (`admins/{uid}`) ; ouvert avec `expo start` pour les essais (`EXPO_PUBLIC_RODAGE=1` pour voir la page). Réglage « Cartes épurées » dans Compte > Réglages (appareil, éteint par défaut) : sur les cartes à pleine illustration (Full Art, Alternative Full Art, Secrète, Légendaire), plus d'effet écrit ni de voiles haut et bas, seulement le nom (en haut) et la description en blanc, tout en bas ; partout, combat compris. `cartesEpurees` de `src/sons/reglages.ts`, `ReglagesProvider` monté à la racine (`src/app/_layout.tsx`), lu par `useReglagesOuDefaut()` dans `CarteVisuelle`.
- 2026-12-01 (Mity, performances) : le site télécharge des fichiers allégés. Polices du web en WOFF2 réduites au français (`src/theme/polices.web.ts`, fichiers écrits par `outils/polices-web.py`, `metro.config.js` accepte `.woff2`) ; les applications gardent les TTF (`polices.ts`). Sons en MP3 (`outils/generer-sons.py` passe par ffmpeg). Chaque illustration a une miniature WebP moitié moins grande (`assets/cartes/mini/`, écrite par `outils/illustrations-figma.py`) que `illustrationDe(id, rarete, largeurCarte)` choisit tant que la carte fait au plus 446 pixels d'écran ; une nouvelle illustration passe donc par ce script. Illustrations en WebP depuis le 2026-12-01 (un tiers plus légères que les JPEG). Fichiers de `/assets/**` gardés un an par les navigateurs (`firebase.json`, noms avec empreinte). Tree shaking de Metro pour `expo export` (`.env.production`). Depuis le 2026-12-01 (cinquième passe), le site est pré-rendu (`web.output: static`, une page HTML par onglet, `cleanUrls` dans `firebase.json`) et chaque onglet a son fichier JavaScript chargé à la demande (`asyncRoutes` d'expo-router, web seulement) ; avec `web.output: single`, le découpage laissait les onglets vides. Les pages HTML ne sont jamais gardées en cache (sinon elles pointeraient vers des fichiers JavaScript supprimés par la publication suivante).
- 2026-12-02 (GornSoup) : une carte en petit est exactement la carte en grand, réduite : en dessous de 400 px de large, `CarteVisuelle` la dessine à 400 px puis la réduit d'un bloc (`CarteAEchelle`, `LARGEUR_DE_DESSIN`), personnages comme sorts ; seule la `miniature` garde son dessin à elle. Dans la Collection, une carte pas encore obtenue (floutée) ne s'ouvre pas, ni au toucher ni au clic droit.
- 2026-12-02 (GornSoup) : dans la Collection, plus de filtre « Secrètes » à côté de Tout / Profs / Sorts : Secrète est une puce de rareté comme les autres (seules les secrètes obtenues s'y montrent), et la puce Créateur n'apparaît qu'une fois une carte Créateur obtenue.
- 2026-12-03 (GornSoup) : le compteur de la Collection compte chaque version (carte × rareté où elle existe, 214), plus les cartes différentes (84) ; la pastille « Cartes » de l'accueil et du Compte aussi (`compterVersions()`).
- 2026-12-03 (GornSoup) : god packs sans condition : chaque booster a 0,1 % de chances d'en être un (`god_pack.chance` de `data/boosters.json`) ; la règle des 20 boosters sans Alternative est abandonnée (`sansAlternative` n'est plus sauvegardé, ignoré dans les anciennes sauvegardes). Contenu du pack et bouton admin inchangés.
- 2026-12-03 (GornSoup) : dos de carte du Figma (page 1) : colonnes de code drôles sur violet foncé, logo C au centre. `DosDeCarte` de `src/components/carte/CarteVisuelle.tsx` affiche l'image `assets/dos-de-carte.webp` (630 × 880, et `dos-de-carte-mini.webp` sous 210 de large), exportée du Figma sans l'ombre ; il sert partout (sachet de l'accueil, ouverture des boosters, combat, decks). Le logo du jeu (bandeau, accueil, icônes) n'a pas changé.
- 2026-12-04 (GornSoup) : logo définitif = le médaillon du dos de carte (Figma, page 1). Partout : écran de démarrage (`splash-icon.png`), écran d'accueil et écran d'invitation (`logo.webp`), bandeau des onglets (`logo-icone.webp`, branche seule), icône de l'appli, icônes Android, favicon ; tout est refait par `outils/logo-figma.py` depuis `outils/logo/` (cadres « Logo – complet (appli) » et « Logo – icône (appli) » de la page 1). Sachet : cadre « Booster – Face avant (nouveau logo) », même relief (`outils/booster-figma.py`).
- 2026-12-04 (GornSoup) : 8 cartes retirées du jeu, gardées dans le Figma : Tuffigo, Tuffigo en arrêt, Lemonnier, Ndreveloarisoa, Le Sommier, Raut en CDI, Reda, Samuel. Plus dans `data/cartes/personnages.json` (43 personnages, 76 cartes différentes, 198 versions) ; identifiants réservés dans `CARTES_RETIREES` de `src/donnees/cartesRetirees.ts` : ignorés à la relecture des collections et des decks, jamais ajoutés, refusés en carte modifiée en ligne et dans `data/`. Numéros du jeu en « n/32 » (Communes 1 à 24, Alternatives 25 à 32, Secrètes 33 à 39) : ils ne correspondent plus au Figma (n/37). Ndreveloarisoa est revenue le jour même (GornSoup) : 44 personnages, 201 versions, numéros en « n/33 » (Communes 1 à 25, Alternatives 26 à 33, Secrètes 34 à 40).
- 2026-12-04 (GornSoup) : une carte de l'éditeur peut être « Visible par les admins seulement ». La marque est `"admins_seulement": true` dans le JSON `contenu` du document `cartes/{id}` (les règles Firestore n'acceptent pas d'autre champ), relue dans `adminsSeulement` de `ModifCarte`. Au lancement, `CartesEnLigneProvider` vérifie `admins/{uid}` en même temps que les cartes ; `utiliserModifs(modifs, admin)` les retire du jeu des autres joueurs, même une carte qui existe dans `data/` (depuis le 2026-12-14 ; avant, ils gardaient la version de `data/`), qui ne les ont donc nulle part (leurs exemplaires restent dans leur sauvegarde, cachés). Chez les admins, pastille « ADMIN » (`estReserveeAuxAdmins()`, `CarteVisuelle`). Cachage côté jeu seulement : le document reste lisible par les invités dans Firestore. Ces cartes ne comptent dans aucun total ni numéro, même chez les admins (GornSoup, 2026-12-04) : `idsDesCartesComptees()` de `src/donnees/` pour les compteurs, numéro « ?/33 » sur la carte.
- 2026-12-10 (GornSoup, quotas gratuits Firebase) : le site n'est plus publié à chaque push mais une fois par jour à 5 h (heure de Paris en hiver), ou à la demande (Actions > « Publication web » > Run workflow, ou `npm run publier-web`) : chaque publication fait retélécharger ~500 Ko de JavaScript à tous les joueurs, et Hosting gratuit = 360 Mo par jour. Les cartes floutées de la Collection prennent une illustration de 40 px (`assets/cartes/flou/`, écrite par `outils/illustrations-figma.py`, `illustrationDe(id, rarete, largeur, floue)`, prop `floue` de `CarteVisuelle`) ; une carte réduite par `CarteAEchelle` choisit sa miniature d'après sa largeur à l'écran (`largeurAffichee`), plus celle du dessin (400).
- 2026-12-15 (GornSoup) : dans l'éditeur de cartes, l'illustration se cadre à la main (position et zoom ×1 à ×4), le même cadrage pour toutes les raretés : `ReglageCadrage.tsx` (glisser à la souris ou au doigt, molette, pincement, barre, flèches en boutons et au clavier, Maj ou « Réglage fin »), rendu par `ImageCadree` / `illustrationAffichee()` de `src/components/carte/ImageCadree.tsx`. Les images du jeu (`assets/cartes/`) se recadrent aussi, sans rien envoyer : le document ne garde que le cadrage, avec l'image `IMAGE_DU_JEU` (`data:image/x-jeu;…`). Firestore n'accepte que `image` et `haut` (entier) dans `illustrations/{id}` : le cadrage complet voyage dans l'image (`data:image/jpeg;cadrage=G_H_Z;base64,…`, `versDocument()` / `lireIllustration()` de `src/cartesEnLigne/illustrations.ts`), sans republier les règles.
- 2026-12-15 (GornSoup) : les quêtes rapportent des pièces au lieu de boosters (`recompense: { "pieces": n }` dans `data/quetes.json`, anciennes récompenses × 100) ; la boutique de l'onglet Quêtes (`Boutique` de `src/components/boutique/`) achète 1 ou 5 boosters bonus à `prix_booster_en_pieces` (100) de `data/boosters.json`. Le solde est `pieces` dans la réserve de boosters sauvegardée (`BoostersDuJour`, `gagnerPieces()` / `acheter()` de `useBoosters()`), sans changement de `firestore.rules` ; une ancienne sauvegarde a 0 pièce et garde ses boosters bonus. Le défi du jour rapporte toujours un booster.
- 2026-12-16 (GornSoup) : les pièces s'appellent « tokens Claude » à l'écran (logo `tokens` de `LogoStat` : jeton crème, rayons orange), un booster coûte 150 tokens (`prix_booster_en_pieces`). Dans le code, `data/` et les sauvegardes, le nom reste `pieces` pour garder les soldes.
- 2026-12-16 (GornSoup) : thème de Noël « Nuit de givre » affiché tout seul du 1er au 31 décembre (mois de l'appareil du joueur, vu au chargement) : voile bleuté, neige qui tombe (pas sur l'écran d'ouverture des boosters depuis le 2026-12-17 : elle y faisait sauter des images sur téléphone ; le voile y couvre tout l'écran), guirlande qui scintille sous le bandeau, neige sur le logo, la barre d'onglets et le bloc des chances, sachet avec ruban et nœud rouges (pas de neige sur le sachet), traîneau du père Noël caché sous la 26e ampoule. Code dans `src/noel/` (`NOEL`), images de `outils/noel-ruban.py` dans `assets/noel/` ; `EXPO_PUBLIC_NOEL=aucun` le coupe, `givre` le force hors décembre.
- 2026-12-16 (GornSoup) : thème de la Saint-Valentin « Lettre d'amour » affiché tout seul du 7 au 15 février (date de l'appareil du joueur, vue au chargement), jamais en même temps que Noël : voile rose, guirlande sous le bandeau (cœurs en papier sur une ficelle, lumières en cœur qui scintillent), cœurs en papier, pétales et trois roses posés sur la barre d'onglets et le bloc des chances, sachet avec ruban or et sceau de cire frappé d'un cœur, étiquette « ♥ 14 FÉVRIER », Cupidon caché sous la 14e lumière. Code dans `src/valentin/` (`VALENTIN`), images de `outils/saint-valentin.py` dans `assets/saint-valentin/` ; `EXPO_PUBLIC_VALENTIN=aucun` le coupe, `lettre` le force hors février.

- 2026-12-30 (GornSoup) : vie et attaque réajustées par simulation (8 personnages, détail dans `docs/questions-ouvertes.md`, section Cartes). L'outil compile une copie de `data/` dans `.equilibrage/` : toujours passer par `npm run equilibrage` (ou relancer `tsc -p outils/tsconfig.equilibrage.json`) après un changement de `data/`, sinon les simulations tournent sur les anciennes valeurs.

- 2026-12-24 (GornSoup) : la pastille de l'onglet Combat ne compte plus le défi du jour tant que le combat est en rodage (`useCombatEnRodage()` de `src/combat/rodage.ts`, qui décide aussi de la page « En cours de rodage ») ; pour les admins, elle s'éteint dès l'ouverture de l'onglet dans la journée (`defi` dans les vus, `marquerDefiVu()` de `useNotifications()`) et revient le lendemain.

## Conventions

- Code, commits, docs et interface en français.
- 2026-09-30 (GornSoup) : plus de pull requests. On pousse directement sur `main` : `git pull --rebase origin main` juste avant, `npm run verifier` vert, puis `git push origin HEAD:main`. Garder des commits petits et clairs.
- Avant de déclarer une tâche finie : `npm run verifier` (lint + typecheck + tests, comme la CI GitHub Actions).
- Tests : dans des dossiers `__tests__/` à côté du code testé (jamais dans `src/app/`), fichiers en `-test.ts`.
- Dans le conteneur cloud de Claude, `api.expo.dev` est bloqué : lancer `npx expo install` et `npx expo lint` avec `EXPO_OFFLINE=1` (versions tirées du SDK installé).
- Une règle de jeu qui change se reflète dans `docs/regles.md` ou `docs/questions-ouvertes.md` dans le même commit.
- Pour essayer les comptes, amis et échanges dans le conteneur (Google y est bloqué) : émulateurs Firebase et `EXPO_PUBLIC_EMULATEURS=1`, voir `src/enLigne/README.md`. On se connecte alors avec un nom de compte d'essai.

## À faire par la session Claude de Mathis (compte Firebase)

Demande de GornSoup (2026-10-05) : Mathis a le compte Google qui gère le projet Firebase `merge-conflict-tcg`, c'est donc sa session Claude, sur son PC, qui doit brancher la publication du site. But : le jeu s'ouvre sur un téléphone à l'adresse https://merge-conflict-tcg.web.app, sans PC allumé, et se met à jour à chaque push sur `main`.

**Mise à jour 2026-11-27 : le secret `FIREBASE_SERVICE_ACCOUNT_MERGE_CONFLICT_TCG` a été ajouté par GornSoup (clé de compte de service créée dans la console Firebase, collée dans GitHub) ; la publication automatique marche (run 33 de « Publication web »). Les étapes 1 à 3 et 5 ci-dessous ne servent plus.**

Déjà fait : le workflow `.github/workflows/firebase-hosting-merge.yml` (vérification, export web, publication) tourne à chaque push sur `main`, mais il saute la publication tant que le secret GitHub `FIREBASE_SERVICE_ACCOUNT_MERGE_CONFLICT_TCG` manque. Le site n'a encore jamais été publié (404 le 2026-10-03). Rien ne peut créer ce secret depuis un conteneur cloud : il faut la connexion Google de Mathis.

Étapes, dans le dossier du dépôt, sur le PC de Mathis (il doit valider lui-même les connexions dans son navigateur) :

1. `git pull origin main`, puis `npx firebase-tools login` avec le compte Google du projet Firebase.
2. `npx firebase-tools init hosting:github`. Elle demande une connexion GitHub : le compte doit avoir les droits d'administration sur `guenolejaffre29/merge-conflict-tcg` pour écrire un secret (sinon GornSoup ajoute Mathis comme collaborateur admin, ou c'est GornSoup qui se connecte à cette étape). Réponses : dépôt `guenolejaffre29/merge-conflict-tcg` ; « Set up the workflow to run a build script before every deploy? » **No** ; « Set up automatic deployment to your site's live channel when a PR is merged? » **No** (notre workflow le fait déjà). La commande crée un compte de service avec les droits Hosting et l'envoie comme secret `FIREBASE_SERVICE_ACCOUNT_MERGE_CONFLICT_TCG`.
3. Supprimer `.github/workflows/firebase-hosting-pull-request.yml` qu'elle crée (pas de PR sur ce dépôt). Ne pousser ni ce fichier ni un autre `firebase-hosting-merge.yml`.
4. Publier les règles Firestore à jour **avant** le site : elles ferment la base aux comptes non invités (décision de Mity du 2026-10-05), et sans elles parties en ligne, retours et éditeur de cartes sont refusés. `npx firebase-tools deploy --only firestore:rules --project merge-conflict-tcg`.
5. Lancer la publication : onglet Actions du dépôt > « Publication web » > Run workflow (ou `npm run publier-web` depuis le PC pour une première mise en ligne immédiate).
6. Créer les premiers admins, car le jeu en ligne est sur invitation : ouvrir https://merge-conflict-tcg.web.app, se connecter avec Google ; l'écran « Accès sur invitation » affiche l'« Identifiant du compte ». Dans la console Firebase, Firestore Database > Données, créer la collection `admins` avec un document de cet identifiant, sans champ, puis recharger la page. Même chose pour Mity et GornSoup avec leur identifiant. Les admins invitent ensuite les autres dans Compte > « Gérer les invités ».
7. Vérifier sur téléphone si possible : sans invitation on reste sur l'écran d'invitation, avec un compte admin ou invité le jeu s'ouvre. Puis retirer cette section et noter le résultat dans le journal.

Marche à suivre détaillée : `docs/publier.md`.

## Travaux en cours

Qui fait quoi en ce moment, pour éviter que deux sessions touchent les mêmes fichiers. Chaque session ajoute sa ligne en commençant et la retire quand sa PR est fusionnée.

| Branche | Sujet | Fichiers touchés |
| --- | --- | --- |

## Journal des sessions

Le plus récent en haut. Trois à cinq lignes par entrée : ce qui a été fait, ce qui a été appris, ce qui reste. Ne pas réécrire les entrées des autres sessions.

### 2026-12-30 · `main` · suite de la revue : React Compiler, thèmes chargés en saison, copie des cartes en ligne
- Propositions de la revue retenues par GornSoup (toutes sauf les retours réservés aux comptes, qui restent ouverts à tous). React Compiler actif (`experiments.reactCompiler` dans `app.json`, 66 composants mémoïsés dans l'export). Les dates lues au rendu passent par `useMaintenant()` de `src/boosters/useJourLocal.ts` (relue à minuit et au retour au premier plan) : le compilateur aurait figé un `new Date()` au rendu. Ne plus lire `new Date()` ou `Date.now()` dans le rendu d'un composant.
- Thèmes : ce qui décide de la saison est dans `src/noel/saison.ts` et `src/valentin/saison.ts` (chargés toute l'année) ; les décors passent par `src/saisons/decors.tsx` (`React.lazy`), fichiers JavaScript à part téléchargés seulement en saison. Importer les décors depuis `src/saisons/decors`, jamais `noel.tsx` ou `valentin.tsx` directement.
- Cartes de l'éditeur : la copie de l'appareil garde la date de chaque carte (`merge-conflict/cartes-en-ligne/dates/v1`, la copie elle-même ne change pas de format pour `--en-ligne`) ; au lancement seules les cartes modifiées depuis sont lues, plus un comptage ; tout est relu si le compte diffère (suppression). Vérifié à l'émulateur.
- « Défier » caché sur la page d'un ami tant que le combat est en rodage ; sons du booster préchargés à l'ouverture ; barre du navigateur violet nuit sur téléphone (`theme-color` dans `+html.tsx`).
- Vérifié sur l'export (porte d'invitation ouverte et Noël forcé le temps de l'essai) : accueil, Quêtes, Compte, Collection, page d'ami en 1920 × 1080, 960 × 1080 et iPhone 13, ouverture d'un booster ; aucune erreur. Visible après la prochaine publication.

### 2026-12-30 · `main` · revue complète : lectures Firestore, sauvegarde hors ligne, code mort
- Demande de GornSoup (« optimiser au maximum »). Bug corrigé : sans réseau au lancement, Firestore répond d'abord avec son cache (document absent), pris par `useSauvegardeEnLigne` pour une première connexion : la sauvegarde de l'appareil était envoyée et remplaçait la copie en ligne au retour du réseau. Les instantanés `fromCache` sont ignorés tant que le serveur n'a pas répondu (vérifié dans le code de Firestore : `shouldRaiseInitialEvent` en mode hors ligne).
- Lectures Firestore par lancement d'un joueur : illustrations gardées sur l'appareil (`src/cartesEnLigne/cacheIllustrations.ts`, seulement `modifie > dernière date` + un comptage pour voir les suppressions, vérifié à l'émulateur ; les admins suivent tout) ; plus de classement (50 documents), défis ni parties en ligne suivis tant que le combat est en rodage (`suivi` de `PartiesEnLigneProvider`, classement par `useClassement()` seulement quand il s'affiche) ; `estAdmin()` gardé pour la session ; profil public plus republié à l'identique. Environ 60 lectures et ~100 Ko par image de moins à chaque lancement.
- Porte d'invitation : le dernier compte entré sur l'appareil (`merge-conflict/acces/v1`) entre sans attendre Firestore ; une réponse du cache (« pas invité » sans réseau) ne ferme plus la porte. `useJourLocal()` (`src/boosters/useJourLocal.ts`) : boosters du jour, défi, quêtes et pastilles changent à minuit et au retour au premier plan.
- Code mort retiré (`Ecran.tsx`, `IconeMerge`, `Rayures`, `BordCrante`, `memesModifs`, branche « sort » de `CartePersonnage`). Collection comparée image par image avant / après (1920 × 1080, 960 × 1080, iPhone 13) : seuls la neige et les lumières diffèrent.
- Site : l'onglet du navigateur n'avait pas de titre et les pages se disaient en anglais (`lang="en"`, traduction proposée par Chrome). `src/app/+html.tsx` (page d'Expo avec `lang="fr"` et une description) et `Head` d'expo-router dans `src/app/_layout.tsx` (« Merge Conflict ») ; une balise `<title>` dans `+html.tsx` ne suffit pas, celle d'expo-router (vide) passe avant. Vérifié sur l'export (PC, demi-écran, iPhone 13) : rendu identique.
- Appris : le React Compiler n'était **pas** actif (activé depuis, voir l'entrée au-dessus). `expo export --dev` donne un site cassé (« Requiring unknown module ») : comparer avec `expo start --web`. Bundle web mesuré : 2,35 Mo (590 Ko compressés), dont expo-router 410 Ko, react-native-web 275 Ko, Firestore 360 Ko, code du jeu 255 Ko.

### 2026-12-30 · `main` · équilibrage de la vie et de l'attaque par simulation
- Demande de GornSoup. Nouveau mode `npm run equilibrage -- --mesurer` (decks jumeaux, tous les personnages, réglés à la main compris, rien n'est écrit) et option `--en-ligne <fichier>` pour simuler avec les cartes de l'éditeur (copie du localStorage du site, cartes « admins seulement » retirées comme chez un joueur).
- Changés : Raut et Ndreveloarisoa 4 / 2, Edward Torvalds 3 / 2, Staddon et Lamari 2 / 0, Godeux 3 / 1, Godin 4 / 2, Le Hockeyeur 4 / 2 (avant sans stats). Personnages entre 43 et 61 % (38 à 65 avant), premier joueur 53,1 %, 15,4 tours (8 000 parties, `docs/rapport-equilibrage.md`).
- Papa Nours (80 %), Sixteven (67 %, son effet) et Merciol (61 %) gardés tels quels (GornSoup). Reste : simuler avec les cartes en ligne quand on a la copie (Firestore refuse un compte non invité, donc le conteneur).
- Appris : `.equilibrage/` garde la copie de `data/` du dernier `tsc` (JSON compilés) ; une simulation lancée par `node .equilibrage/...` sans recompiler mesure les anciennes stats.

### 2026-12-24 · `main` · plus de « 1 » permanent sur l'onglet Combat
- Question de GornSoup (« pourquoi toujours un petit 1 sur l'onglet combat ? ») : la pastille comptait le défi du jour tant qu'il n'était pas gagné (`NotificationsProvider`). Or le combat est en rodage pour les non-admins depuis le 2026-12-01 : le défi n'était jamais jouable, donc la pastille restait à 1 pour toujours ; chez un admin, jusqu'à une victoire au défi.
- Correctif : rien sur Combat tant qu'il est en rodage ; sinon le défi s'éteint à l'ouverture de l'onglet dans la journée (`defiASignaler()` de `src/notifications/notifications.ts`, testé). Défis d'amis et partie en ligne qui attend comptent toujours. La règle du rodage est partagée par `src/combat/rodage.ts`.
- Aucun changement de mise en page (même pastille de `BarreOnglets` sur PC, demi-écran et téléphone). Visible sur le site après la prochaine publication.

### 2026-12-17 · `main` (PC de GornSoup) · ouverture des boosters sur téléphone : neige de Noël retirée, plus de bandes sombres
- Signalé par GornSoup (« sûrement à cause du thème de Noël », « encore le cache ») : pas le cache. Le téléphone chargeait bien les fichiers publiés (mêmes noms à empreinte que `index.html` en ligne), aucun service worker, pages HTML en `no-cache` et fichiers JavaScript à empreinte (`firebase.json`) : un rechargement suffit toujours à prendre la nouvelle version.
- Cause, mesurée par adb sur son Galaxy S25+ (`capture_complet.js` et `capture_lot.js` de `~/Merge Conflict/debug-telephone`, exports servis par `DIST`) : la neige (`Neige`, ~35 flocons flous animés) dessinée par-dessus les cartes. Ouverture d'un booster : 2 à 31 zones non peintes et 46 à 82 images sautées avec la neige (devant ou derrière les cartes), 0 à 1 et 19 à 49 sans. Sur la vraie vidéo de l'écran du site en ligne (« Ouvrir 5 »), une image où la barre du haut et le bouton du bas disparaissaient. `Neige` retirée de `OuvertureBooster.tsx` (elle reste sur les autres écrans).
- Bandes noires : `VoileNoel` / `VoileValentin` étaient dans la zone du milieu seulement, la barre du haut et le bas restaient sur le dégradé nu, plus sombre. Le voile couvre maintenant toute la scène. Vérifié sur le téléphone, en 1920 × 1080 et 960 × 1080 (émulation CDP sur le téléphone).
- Puis (GornSoup : « c'est surtout à l'ouverture 5 boosters ») : entre deux boosters, quand les cartes du suivant montent du bas de l'écran, la barre du haut et le bas (consigne, bouton) disparaissaient une image sur deux. Ils sont maintenant dans leur propre calque (`CALQUE_A_PART`) et le bas toujours devant les cartes (`zIndex` 2). Images où la barre ou le bas clignote, sur la vraie vidéo de l'écran de 2 lots de 5 (`glitch_bandes.py` de `debug-telephone`) : 25 et 18 avant, 0 et 0 après ; images sautées 430 à 790 → 260 à 270, zones non peintes 100 à 135 → 45 à 64 par lot.
- Puis (GornSoup : « quand je clique vite […] ça bug encore un peu ») : testé en touchant la carte toutes les 90 ms (`spam.js` de `debug-telephone`, touchers CDP). Quand deux cartes étaient en vol, elles échangeaient leur place dans la liste dessinée (ajoutées dans l'ordre des lancers après la pile) ; Chrome refaisait leur calque et la carte lancée disparaissait 5 images puis revenait à moitié peinte. Les cartes dessinées sont maintenant toujours triées par numéro décroissant (`dessinees`), l'ordre ne change plus : plus aucune disparition sur la vidéo d'un lot de 5 « spammé ».
- Puis (GornSoup : « tu peux même aller plus vite ») : touchers toutes les 40 ms, toujours propre. Les derniers touchers tombaient sur le récapitulatif tout juste arrivé et ouvraient une carte en grand (ils auraient pu lancer « Ouvrir encore 5 ») : le récapitulatif ignore les touchers pendant 700 ms (`ApresUnInstant`, `DELAI_RESUME`).

### 2026-12-17 · `main` · texte du pop-up d'avis lisible, bannière des succès au premier plan
- Signalé par GornSoup : le texte par défaut de « Donner mon avis » se voyait à peine, et la bannière « Succès débloqué ! » passait sous le bandeau du site. Cause du premier : sur le web, le dégradé de `Panneau` (`ui.tsx`, calque en position absolue) passait devant les champs de texte (`<textarea>`, `<input>` ne sont pas positionnés), il voilait aussi le texte tapé. Il est maintenant en `zIndex: -1` (`fondPanneau`) : corrige tous les champs dans un panneau (avis, pseudo du Compte…).
- Bannière : `PremierPlan` (`src/components/PremierPlan.tsx`, calque `zIndex` 1000 sur téléphone ; `PremierPlan.web.tsx`, portail `react-dom` dans `<body>` en position fixe, `zIndex` 10000) : devant le bandeau et devant l'écran d'ouverture des boosters (où les premiers succès se débloquent). `@types/react-dom` ajouté.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) : pop-up d'avis, booster ouvert qui débloque 3 succès, Compte. Visible sur le site après la prochaine publication.

### 2026-12-16 · `main` · thème de la Saint-Valentin prêt pour février
- Demande de GornSoup (« dans la même idée » que Noël, montré avant de pousser) : 3 propositions (cœurs, roses, lettre d'amour), il a gardé la lettre d'amour avec la guirlande de cœurs en papier, des roses posées sur la barre du bas et des cœurs à la place de certains éléments (lumières en cœur), puis « sauvegarde-le pour le 14 février ». Les deux autres propositions sont retirées.
- `src/valentin/valentin.tsx` (`VALENTIN`, `GuirlandeValentin` avec `Cupidon` sous la 14e lumière ou la dernière, `DecorLogoValentin`, `VoileValentin`, `DecorBarreValentin`), `src/valentin/SachetValentin.tsx` (sceau en relief qui suit l'inclinaison, étiquette). Branché à côté de Noël dans `FondEtoile`, `BandeauJeu` (suffixe « Lettre d'amour » du sous-titre caché sur téléphone, il passait sous le bouton d'avis), `BarreOnglets`, `Paquet`, `OuvertureBooster`, accueil. Ruban or et sceau rendus par `outils/saint-valentin.py`, qui reprend le satin de `outils/noel-ruban.py`.
- Rien ne change avant le 7 février. Vérifié avec Playwright en le forçant (1920 × 1080, 960 × 1080, iPhone 13, fenêtre des chances, secret) ; captures dans `captures/saint-valentin/lettre-final/` des fichiers du projet.

### 2026-12-16 · `main` · thème de Noël en ligne (décembre)
- Demande de GornSoup, après 3 propositions (Nuit de givre, Réveillon, Sapin doré) et plusieurs retouches : `src/noel/noel.tsx` (`NOEL`, `VoileNoel`, `Neige`, `Guirlande` avec halos qui scintillent en CSS et `PereNoel` caché sous la 26e ampoule, ou la dernière, `DecorLogo`, `DecorBarre` sur la barre d'onglets et le bloc des chances PC et fenêtre téléphone), `src/noel/SachetNoel.tsx` (nœud en relief qui se décale avec l'inclinaison, ombre qui glisse, reflet satiné sur le ruban, étiquette « ❄ NOËL »). Branché dans `FondEtoile`, `BandeauJeu`, `BarreOnglets`, `Paquet`, `OuvertureBooster`, accueil.
- Ruban et nœud rouges rendus en satin par `outils/noel-ruban.py` (ombrage de Blinn-Phong, plis, ruban qui suit le relief et les crans du sachet, « 5 CARTES » déplacé à droite du ruban) ; le ruban est cuit dans `assets/noel/booster-noel-rouge.webp`, donc se déchire avec la bande. Argent, or, variantes Réveillon et Sapin, et neige posée sur le sachet retirés à la demande de GornSoup.
- Poids : ~10 Ko de JavaScript compressé chargé toute l'année ; images (~75 Ko) chargées seulement quand le thème s'affiche. Vérifié avec Playwright (1920 × 1080, 1280 × 800, iPhone 13), ouverture de 5 boosters comprise ; publié à la main le jour même.
- Reste : vérifier la fluidité (neige, ampoules) sur le téléphone de GornSoup ; baisser les flocons si besoin.

### 2026-12-16 · `main` · bouton « Ouvrir 5 » dans le thème du jeu
- Demande de GornSoup : le bouton n'est plus un `Bouton` violet à angles droits mais une pilule propre à l'accueil (`boutonLot` de `src/app/(onglets)/index.tsx`) : dégradé violet, bord or, reflet en haut, lueur dorée, « OUVRIR 5 » en petites capitales dorées, comme l'étiquette des boosters. PC, demi-écran et téléphone. Puis (GornSoup) texte d'une seule couleur, sans les étoiles ✦.
- Sur PC, remonté de 44 px vers l'estrade du sachet (`boutonLotPc`) ; la place gardée sous la scène (`HAUTEUR_BOUTON_LOT`) ne change pas, donc le sachet garde sa taille. Animation d'ouverture pas touchée.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13). Captures dans `captures/bouton-ouvrir-5/` des fichiers du projet. Visible sur le site après la prochaine publication.

### 2026-12-16 · `main` · « Ouvrir 5 » sur le déroulé de la vidéo de Pokémon TCG Pocket
- Demande de GornSoup (« exactement comme » un Short YouTube d'ouverture de 10 boosters, récapitulatif final gardé). Vidéo récupérée par son PC (yt-dlp, images à 4 par seconde) sur une branche temporaire, supprimée ensuite : rien de la vidéo dans le dépôt.
- `OuvertureBooster.tsx`, plusieurs boosters seulement (booster seul inchangé) : éclair blanc (`blanc`) et tour de sachets qui arrive en biais du haut à gauche puis se redresse (`arrivee`, `faireArriver()`) ; sachets en tour vers le haut (`PAS_DE_PILE` 0,1) ; découpe : haut de chaque sachet qui s'envole puis sachet qui tombe tout droit, un par un (`PAS_CASCADE` 200) ; plus de piles de dos derrière : les cartes de chaque booster montent du bas de l'écran (`entrees`, `faireMonter()`, prop `entree` de `CarteDePile`). Cartes lancées tout droit vers la gauche, pastille « Booster n° X » en haut à gauche, « NOUVELLE » sur la carte.
- Appris : Metro a encore servi l'ancien code d'un onglet après une modification (vue `View` devenue `Animated.View`) ; vérifier le style dans le DOM avant de conclure. Vérifié avec Playwright (1280 × 720, 960 × 1080, iPhone 13), rafales de captures.

### 2026-12-16 · `main` · tokens Claude au lieu des pièces, booster à 150
- Demande de GornSoup : « Pièces » devient « Tokens » / « tokens Claude » partout à l'écran (pastilles de l'accueil PC et du Compte, boutique, étiquettes des quêtes, étiquette dorée de l'accueil sur téléphone, avec le logo à la place du point) ; nouveau logo `tokens`. Booster à 150 (`data/boosters.json`), lot de 5 à 750 ; récompenses des quêtes inchangées.
- Appris : sur le web, un SVG posé directement à côté d'un fond `absoluteFill` passe dessous (le fond est positionné, pas le SVG) : l'envelopper dans une `View`.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) : achat d'1 booster, 650 → 500 tokens, bonus 1 → 2.

### 2026-12-15 · `main` · « Ouvrir 5 » : sachets qui s'ouvrent en cascade
- Signalé par GornSoup (« tout part d'un bloc ») : les 5 sachets se déchiraient et tombaient ensemble. Chaque sachet de derrière a maintenant sa déchirure et sa chute (`dechiruresDerriere`, `chutesDerriere` dans `OuvertureBooster.tsx`), lancées l'une après l'autre (`PAS_CASCADE`, 110 ms), un sur deux vers la gauche ; seul celui de devant gonfle. Les piles de dos des boosters suivants montent quand leur sachet tombe.
- Appris : un `Animated.parallel` s'arrête en entier si une vue animée est retirée de l'écran en cours de route ; avec plusieurs boosters, la pile s'affiche à la fin de la chute du dernier sachet (rappel d'animation), plus par minuteur. Booster seul inchangé.
- Vérifié avec Playwright (1920 × 1080, iPhone 13, vidéos image par image). Publié à la main le jour même.

### 2026-12-15 · `main` · « Ouvrir 5 » : sachets les uns derrière les autres, récapitulatif dans l'ordre
- Demande de GornSoup : les 5 sachets sont les uns derrière les autres (décalés vers le haut et la droite, `PAS_DE_PILE` dans `OuvertureBooster.tsx`), on lance les cartes booster par booster (une pile de 5 ; les piles des boosters suivants de dos derrière, la suivante glisse en place).
- Récapitulatif du lot (`RecapitulatifLot.tsx`) : les 25 cartes dans l'ordre d'obtention, une ligne par booster (« Booster 1 »…), cartes dimensionnées pour tenir sans défiler sur PC (`hauteurEcran`) ; plus de regroupement ×N ni de « Les plus rares » (`regrouperCartes` reste testé, inutilisé).
- Vérifié avec Playwright (1920 × 1080 et 960 × 1080 au clavier, iPhone 13 au doigt). Visible sur le site après la prochaine publication.

### 2026-12-15 · `main` · cartes en grand à la fin de l'ouverture d'un booster
- Demande de GornSoup : dans le récapitulatif « Cartes obtenues » (`Resume` de `OuvertureBooster.tsx`), toucher une carte l'ouvre en grand comme dans la Collection (`useCarteEnGrand()`, inclinaison et reflets compris, fermeture en touchant à côté ou « Fermer »). Le récapitulatif de l'ouverture de plusieurs boosters le faisait déjà dans le code.
- Bug trouvé : sur le web, la carte en grand s'ouvrait derrière l'écran d'ouverture (une `Modal` de react-native-web passe sous celles créées après elle, et celle de `CarteEnGrandProvider` existe dès le lancement). Elle est recréée à chaque ouverture (`key`), donc toujours au-dessus : corrige aussi l'ouverture de plusieurs boosters et le clic droit pendant l'ouverture.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) en boosters illimités : booster simple et lot. Visible sur le site après la prochaine publication.

### 2026-12-15 · `main` · quêtes : des pièces au lieu de boosters, boutique
- Demande de GornSoup : chaque quête rapporte 100 pièces par booster qu'elle donnait (Présent en cours 100, Semaine chargée 200, Semestre complet 500…). Boutique en haut de l'onglet Quêtes : solde, « 1 booster · 100 » et « 5 boosters · 500 » (lots dans `LOTS_BOUTIQUE`), boosters achetés ajoutés aux bonus, ouverts depuis l'accueil.
- Solde affiché : pastille « Pièces » sur l'accueil PC (6 pastilles, la rangée dépasse un peu de la colonne pour tenir sur une ligne, `debord` de `RangeePastilles`), dans l'étiquette dorée sous le sachet sur téléphone, en premier dans le Compte. Logo `pieces` dans `LogoStat`.
- Comptes existants : rien de perdu (boosters bonus gardés, quêtes déjà récupérées restent récupérées, sans pièces rétroactives). Rien à publier par Mathis : les pièces voyagent dans la sauvegarde `boosters`, déjà acceptée par les règles.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) : achat de 5 boosters (650 → 150 pièces, bonus 1 → 6). Visible sur le site après la prochaine publication. Reste : recyclage des cartes (étape 18) pourrait rapporter des pièces plutôt que des points.

### 2026-12-15 · `main` · « Ouvrir 5 » façon Pokémon TCG Pocket
- Demande de GornSoup : « Ouvrir 10 » devient « Ouvrir 5 » (`BOOSTERS_PAR_LOT` = 5 dans `src/boosters/plusieurs.ts`, bouton visible à partir de 5 boosters). `OuvertureLot` est retiré : `OuvertureBooster` prend `nombre` (1 par défaut) et `tirer` renvoie une liste de `BoosterOuvert` ; avec 5, les sachets sont empilés (`PAS_DE_PILE`), se découpent ensemble, puis on lance les 25 cartes une à une, booster après booster (chacun de la plus commune à la plus rare), et le récapitulatif du lot (`Recapitulatif`, `RecapitulatifLot.tsx`) remplace celui du booster seul.
- `index.tsx` : un seul `tirer(nombre)` pour le booster seul et le lot (god pack par booster, demande d'un admin au premier, quêtes et succès par booster comme avant). Clavier sur PC pendant toute ouverture : Espace, Entrée, → (comme le bouton du bas), Échap ferme avant la découpe ; écouté en capture sur `window` pour ne pas déclencher aussi le bouton qui a le focus.
- Vérifié avec Playwright (1920 × 1080 et 960 × 1080 au clavier, iPhone 13 avec vrais événements tactiles : découpe au doigt, cartes lancées d'un glissement) en boosters illimités, booster seul compris. Appris : Metro n'avait pas vu la modification, relancer `expo start --clear` avant de conclure à un bug.

### 2026-12-15 · `main` · bouton « Ouvrir 10 » sur l'accueil
- Demande de GornSoup : avec au moins 10 boosters (ou en illimité), « Ouvrir 10 » sous le sachet (PC : sous le sachet, la scène rétrécit de `HAUTEUR_BOUTON_LOT` ; téléphone : sous l'étiquette des boosters) ; masqué sinon. `OuvertureLot.tsx` : sachets « ×10 », éclair, puis récapitulatif (chiffres par rareté, nouvelles, « Les plus rares » à partir de Full Art en grand, les autres regroupées ×N, toucher = carte en grand, « Ouvrir encore 10 »). Fermer avant d'ouvrir ne coûte rien.
- `index.tsx` : `noterOuverts()` partagé par l'ouverture simple et `tirerLot()` (collection en une fois, `noterBooster` et succès par booster, quête `ouvrir_boosters` avec `quantite: 10`, `cartes_obtenues` sur les 50 cartes). Chaque booster du lot a sa chance de god pack ; un god pack demandé par un admin sort au premier. `consommer(nombre)` de `useBoosters()` (mise à jour fonctionnelle de l'état). Logique pure testée : `src/boosters/plusieurs.ts` (`nouvellesDuLot`, `regrouperCartes`, `compterParRarete`).
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) en boosters illimités. Visible sur le site après la prochaine publication.

### 2026-12-15 · `main` · recadrer aussi les images du jeu
- Demande de GornSoup : les images d'origine (`assets/cartes/`) se recadrent dans l'éditeur comme les images envoyées. Sans image envoyée, la zone de réglage montre l'image cadrée du jeu (celle de la première rareté normale, sinon l'image pleine) ; le premier réglage prépare un document `illustrations/{id}` dont l'image est `IMAGE_DU_JEU` avec le cadrage, sans rien envoyer d'autre. « Cadrage d'origine » supprime ce document ; « Revenir à l'image du jeu » remplace « Retirer » quand une image envoyée cache celle du jeu.
- Cadrage d'origine des images du jeu : centré, ×1 (`CADRAGE_DU_JEU`). Elles sont déjà taillées pour leur place : on peut zoomer puis déplacer, pas montrer ce qui a été coupé dans le Figma.
- Appris : sur le web, une sélection de texte pendant le glisser arrête le geste (react-native-web, `selectionchange`) : `mousedown` sans action par défaut sur la zone. Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) : image du jeu de Kamp recadrée à la souris et au doigt, image envoyée toujours réglable.

### 2026-12-15 · `main` · cadrage des illustrations à la souris et aux flèches dans l'éditeur
- Demande de GornSoup : les 4 puces de hauteur (Haut, Un peu haut, Centre, Bas) sont remplacées par une zone de réglage (format de l'illustration d'une carte normale) : on tire l'image (souris, doigt), on zoome (molette, pincement à deux doigts, barre, − / +), flèches ↑ ↓ ← → en boutons et au clavier une fois la zone touchée (Maj : fin), « Réglage fin » pour les boutons, ⟲ pour recentrer. Trois petites cartes (raretés de la carte) suivent en direct sous le réglage.
- Cadrage = `gauche`, `haut` (0 à 100, comme `object-position`) et `zoom` ; le zoom agrandit autour du même point (`transformOrigin`), donc gauche 0 garde le bord gauche visible à tout zoom. Une image déjà en ligne sans cadrage est relue à gauche 50, zoom 1.
- Appris : sur le web, l'`<img>` d'expo-image se fait glisser par le navigateur (dragstart puis pointercancel) et coupe le geste du répondeur : l'image de la zone est en `pointerEvents="none"`.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13 avec vrais événements tactiles : glisser et pincement), admin forcé le temps de l'essai, sans enregistrer (Firestore injoignable du conteneur). Reste : essai d'un vrai enregistrement par GornSoup.

### 2026-12-14 · `main` · 20 nouveaux succès, succès cachés
- Demande de GornSoup : 20 succès ajoutés dans `data/succes.json` (24 en tout) : boosters (1, 50, 200 ouverts, god pack, 3 Alternative ou plus dans un booster), premières cartes par rareté, Créateur (une, puis toutes), toutes les versions d'un prof, tous les profs, tous les sorts, toutes les versions, 10 exemplaires d'une carte, 10 quêtes finies, toutes les quêtes du jour, premier échange, vitrine pleine.
- Nouveaux types de condition (`src/succes/succes.ts`, testés) : `versions`, `exemplaires_max`, `cartes_completes`, `boosters_ouverts`, `god_packs`, `rares_dans_un_booster`, `quetes_finies`, `quetes_du_jour`, `echanges`, `vitrine` ; filtres `genre`, `rarete`, `rarete_min`, `toutes` comme les quêtes (même mesure, `mesurerCollection()`), raretés vérifiées au chargement. `"cache": true` : « Succès caché » dans le Compte tant qu'il n'est pas débloqué (les deux Créateur, choix de GornSoup).
- Compteurs gardés avec les succès (`compteurs` dans la sauvegarde `succes`) : `noterBooster()` de `useSucces()` appelé à l'ouverture d'un booster (`index.tsx`), `noterEchange()` par `EchangesProvider`, quêtes terminées comptées une fois par période par `SuccesProvider` (qui lit `useQuetes()`). Ils partent de zéro : les boosters ouverts avant ne comptent pas.
- Les compteurs de succès (Compte, accueil, page d'un ami) ignorent les succès débloqués qui ne sont plus dans le fichier. Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) : liste du Compte, succès caché, booster ouvert qui débloque « Premier jour de cours ».

### 2026-12-14 · `main` · succès : plus de succès de combat
- Demande de GornSoup : les 10 succès liés au combat retirés de `data/succes.json` (8 de parties, plus les 2 du défi du jour, qui se joue dans l'onglet Combat en rodage). Restent Collectionneur, Archiviste, Dossier confidentiel, Délégué de classe.
- Les types de condition de combat (`parties`, `victoires`, `serie_defi`…) restent dans le code pour quand le combat ouvrira. Un succès déjà débloqué qui n'est plus dans le fichier ne s'affiche plus.
- Reste : GornSoup choisit parmi des propositions de nouveaux succès (boosters, collection, quêtes) ; il faudra de nouveaux types de condition dans `src/succes/succes.ts` et `useStatistiquesSucces()`.

### 2026-12-14 · `main` · quêtes : plus de combat, 19 nouvelles quêtes de boosters et de cartes
- Demande de GornSoup : Réviser en groupe, Partiel blanc et Major de promo retirées (combat en rodage pour les non-admins, elles ne pouvaient pas avancer), Rentrée 2026 aussi. 19 quêtes ajoutées dans `data/quetes.json` parmi 21 proposées (il a baissé 4 récompenses et refusé l'événement de Noël) : 22 quêtes (4 jour, 5 semaine, 3 mois, 10 objectifs).
- Nouveaux types d'objectif (`src/quetes/objectifs.ts`, testé) : `nouvelles_cartes` (versions jamais eues, comme le badge « Nouvelle » de l'ouverture), `obtenir_cartes`, `versions`, `exemplaires_max` ; filtres `genre`, `rarete`, `rarete_min` (cette rareté ou plus rare, ordre de `data/boosters.json`, vérifiée au chargement) ; `toutes: true` remplace `nombre` par le total du joueur (cartes réservées aux admins et retirées exclues), via `quetesDuJoueur()`. L'ouverture d'un booster signale `cartes_obtenues` (`index.tsx`) ; la collection est mesurée par `QuetesProvider`, qui donne maintenant `quetes` (à utiliser plutôt que `donnees().quetes`, déjà fait pour l'onglet, l'accueil et les pastilles).
- `jouer_combats` et `gagner_combats` restent pour quand le combat ouvrira. Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13).

### 2026-12-14 · `main` · reflet des sorts Holographique et Full Art dans les coins
- Demande de GornSoup : même correction que celle des personnages du 2026-12-02 (bande de lumière repoussée dans les coins, plus au milieu de l'illustration). `POSITIONS_REFLET` et `refletDansLesCoins()` sortent de `CarteVisuelle.tsx` vers `src/components/carte/reflet.ts` ; `CarteSort.tsx` les utilise pour la bande du `Holo` (0,85) et le reflet sur toute la carte (0,16). Irisation et force à 35 % sur photo inchangées. Personnages pas touchés.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13), Collection filtrée Sorts, Alternance en grand. Captures dans `captures/sorts-reflet/` des fichiers du projet. Publié à la main le jour même (Actions > « Publication web »).

### 2026-12-14 · `main` · Collection : toujours 3 cartes par ligne sur téléphone
- Signalé par GornSoup (capture d'un Android étroit) : la Collection n'affichait que 2 cartes par ligne. Cause : la largeur des cartes venait de la largeur de la fenêtre, calculée au pixel près ; quand la grille fait une fraction de pixel de moins (zoom du navigateur, densité d'écran non entière, fréquent sur Android), la 3e carte passe à la ligne. Reproduit avec Playwright (0,6 px de moins : 2 par ligne).
- `grilleDeCartes()` et `useLargeurDeGrille()` de `src/components/grilleCartes.ts` (testé) : largeur mesurée par `onLayout`, arrondie vers le bas avec une marge ; 3 par ligne jusqu'à 520 px de grille, puis 4 et 5. Utilisé par la Collection et l'éditeur de deck.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone SE, 360 px, iPhone 13, Pixel 7, avec et sans fraction de pixel) : 3 par ligne sur téléphone, PC inchangé (5), pastilles ×N lisibles.

### 2026-12-14 · `main` · cartes de `data/` réservées aux admins cachées aux joueurs
- Signalé par GornSoup (capture téléphone, compte non admin) : Le Sommer, passée « admins seulement » dans l'éditeur, s'affichait encore (108/201). Cause : pour un non-admin, `modifsVisibles()` ne faisait que laisser de côté la modification, donc la carte de `data/` restait. Elle devient maintenant un retrait (`avecModifs()` accepte `{ id, genre, retrait: true }`) : plus de carte dans `donnees()`, donc ni Collection, ni boosters, ni decks, ni compteurs (201 → 198 pour Le Sommer), ni numéros.
- Une carte retirée qui sert à la partie guidée (Kamp…) supprime la partie guidée pour ce joueur plutôt que de rester visible. Les admins ne peuvent plus préparer en privé la modification d'une carte de `data/` : « admins seulement » la cache aux autres.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13), copie des cartes en ligne posée sur l'appareil : sans la marque 4/201 et Le Sommer visible, avec 3/198 et Le Sommer absente. 477 tests.

### 2026-12-10 · `main` · capacité du site gratuit, trois allègements
- Question de GornSoup (combien de joueurs sans dépasser l'offre gratuite Spark). Mesuré sur un export de `main` servi en Brotli (le site est bloqué depuis le conteneur et la VM du PC) : écran d'invitation 650 Ko, accueil 850 Ko (PC) à 1 Mo, Collection d'un nouveau joueur jusqu'à 2,5 Mo sur téléphone, retour avec cache 10 à 50 Ko. Premier quota atteint : transfert Hosting (360 Mo par jour), bien avant Firestore (50 000 lectures, 20 000 écritures par jour, ~35 lectures par connexion). Inconnue : les illustrations de l'éditeur sont dans Firestore (~100 Ko chacune, relues à chaque visite, sortie gratuite 10 Gio par mois).
- Fait à sa demande : cartes floutées en image de 40 px (moins d'1 Ko), miniatures enfin choisies sur téléphone (depuis le 2026-12-02 les petites cartes passaient 400 au lieu de leur vraie largeur, donc toujours l'image entière à densité 3), publication une fois par jour. Nouveau joueur, accueil + Collection : 1,3 → 0,8 Mo sur PC, 2,5 → 0,8 Mo sur téléphone.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13, porte d'invitation ouverte le temps de l'essai) : cartes obtenues inchangées, floutées identiques à l'œil.
- Reste (proposé, pas fait) : sortir les illustrations de l'éditeur de Firestore ou les garder sur l'appareil.

### 2026-12-04 · `main` (PC de GornSoup) · ouverture des boosters sur téléphone : mémoire graphique pleine
- Signalé par GornSoup : l'ouverture buggait encore sur son téléphone. Mesuré par adb sur le site en ligne (Galaxy S25+, Chrome 158) : Chrome a 128 Mo conseillés (256 au plus) pour les tuiles et l'ouverture en demandait bien plus. À chaque carte lancée, il ne peignait plus le bas de l'écran (bas de la carte, consigne, bouton) une image sur deux pendant ~0,25 s, visible sur la vraie vidéo de l'écran. Environ 130 « pas assez de mémoire » et 160 tuiles en damier par ouverture.
- Correctif : `Rayons` (`dessins.tsx`) peints sur le web dans un canevas de 512 px que la carte graphique étire (en SVG, 3 400 × 3 400 px réels, 45 Mo ; sert aussi à la couronne Créateur et à l'écran de démarrage) ; cartes de la pile en calque à part (`CALQUE_A_PART` sur `CarteDePile`) : Chrome ne les repeint plus quand leur échelle change. Il faut les deux (canevas seul : moitié moins de manques). Après : 0 manque, 0 damier, aucune image trouée sur 3 ouvertures du vrai site avec le compte de GornSoup.
- Reste : révélation Créateur (forcée en local) ~10 fois mieux (500 → 30 à 90 manques), mais encore des trous à l'explosion ; la cause principale est l'onde de choc (`Onde` de `GloireCreateur.tsx`, agrandie ×3,5 en CSS). Onde en canevas ou dessinée à sa taille finale : pas de gain net, non gardé.
- Appris : `expo start` en local ne reproduit pas le défaut des ouvertures normales ; pour tester une version sur le vrai site et le vrai compte sans publier, `DIST=<export> node capture_complet.js` sert l'export local à la place des fichiers du site (`Fetch` du CDP). Mesures et scripts dans `~/Merge Conflict/debug-telephone` (`RAPPORT-memoire.md`, `analyse_memoire.py`, `calques.js`). Vérifié aussi en 1920 × 1080, 960 × 1080 et téléphone (rendu des rayons inchangé) ; lint, types, 475 tests.

### 2026-12-04 · `main` · cartes réservées aux admins hors des totaux
- Demande de GornSoup : une carte « admins seulement » ne compte plus dans les totaux, même chez un admin. `idsDesCartesComptees()` (`src/donnees/index.ts`, testé) sert au compteur de la Collection, aux pastilles de l'accueil, au Compte, aux succès et au profil public ; `numerotation()` les saute (total /33 inchangé, la carte affiche « ?/33 »).
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13), admin forcé : 2/201 avec la carte réservée visible et sa pastille « ADMIN ».

### 2026-12-04 · `main` · cartes de l'éditeur réservées aux admins
- Demande de GornSoup : interrupteur « Visible par les admins seulement » dans l'éditeur de cartes (`FormulaireCarte.tsx`, bouton « Enregistrer pour les admins », « · admins » dans la liste). Pour un non-admin, la carte n'existe pas : collection, boosters et god packs, compteurs (/201 inchangé), numéros, decks (« n'existe plus », retirable), échanges (« Carte indisponible »). Un admin la voit avec la pastille « ADMIN » ; ses totaux et numéros la comptent (une Commune réservée décale les numéros des Alternatives chez lui seulement).
- Rien à faire par Mathis : pas de changement de `firestore.rules`. Option plus solide si on veut un jour que les invités ne puissent même pas lire ces cartes dans la base : une collection à part (`cartesAdmins/{id}`, lisible par `estAdmin()`), à publier par Mathis.
- Parties en ligne : tant qu'une carte réservée existe, un admin et un non-admin n'ont pas la même `versionDuJeu()` et ne sont pas jumelés (le combat est encore en rodage pour les non-admins).
- Carte « gigganigga » déjà en ligne : à passer en « admins seulement » depuis l'éditeur (ouvrir la carte, allumer l'interrupteur, enregistrer). Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13), admin forcé le temps de l'essai : admin 3/204 avec la pastille, joueur 2/201 sans la carte.

### 2026-12-04 · `main` · Ndreveloarisoa revient dans le jeu
- Demande de GornSoup : remise dans `personnages.json` (après Munoz, comme le Figma ; vie 5, attaque 2 comme avant son retrait), retirée de `CARTES_RETIREES`. Textes du Figma : effet Bienveillance « + 1 de moyenne », programmé (`moyenne` +1 pour soi, comme Bouchelaghem dans l'autre sens) ; description « Calme apprécié. ». Pas d'illustration (initiale N).
- Conséquences : 201 versions, numéros en /33 (Ndreveloarisoa 20/33), tests de numérotation mis à jour. Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13).

### 2026-12-04 · `main` · textes des communes du Figma reportés sur Holographique et Full Art
- Demande de GornSoup. Figma : 5 communes avaient un texte que leurs Holographique et Full Art n'avaient pas (copies, pas des instances liées) : Tibermacine, Munoz, Merciol, Le Lain (effet écrit au lieu de « Effet pas encore écrit. ») et Ndreveloarisoa (effet « + 1 de moyenne », description « Calme apprécié. » au lieu de « Un vague souvenir. », aussi sur sa carte de la page Épurées). Recopiés sur les pages Holographique et Full Art.
- Jeu : un personnage a un seul texte pour toutes ses raretés ; `effet.texte` de Tibermacine, Munoz, Merciol et Le Lain ajouté dans `personnages.json` (Ndreveloarisoa est retirée du jeu). Effets pas programmés (pas de `regle`) : la carte affiche le texte, rien à jouer ; questions dans `docs/questions-ouvertes.md`. Stats pas touchées.
- Seul écart restant entre communes du Figma et jeu : Baudont (écart voulu, voir 2026-12-02). Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) : Le Lain en grand, texte entier.

### 2026-12-04 · `main` · 8 cartes retirées du jeu
- Demande de GornSoup : Tuffigo, Tuffigo en arrêt, Lemonnier, Ndreveloarisoa, Le Sommier (l'Alternative, pas Le Sommer), Raut en CDI, Reda, Samuel retirées de `personnages.json`, de leurs illustrations (`assets/cartes/`, manifeste `outils/illustrations-figma.txt`) et des docs. Figma pas touché.
- Conséquences : compteur de la Collection et pastille « Cartes » 214 → 198 versions ; numéros en /32 ; chances des raretés inchangées (chaque Secrète restante sort un peu plus souvent, 7 au lieu de 10, Alternatives 8 au lieu de 10) ; anciennes collections et decks relus sans ces cartes (un deck qui en avait devient incomplet) ; échange en cours qui en contient : on ne peut que le refuser ; nom d'une nouvelle carte de l'éditeur qui reprendrait un de ces identifiants : suffixe -2. Types d'effet gardés, testés avec des cartes d'essai dans `effets-test.ts`.
- Rapport d'équilibrage relancé (sans `--regler`) : premier joueur 53,1 %, 32 cartes hors zone sur 76. Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) avec une collection et un deck qui contenaient des cartes retirées : 4/198, aucune carte retirée affichée, deck « 1/20 incomplet », pas d'erreur.

### 2026-12-04 · `main` · barre d'onglets du bas en grande pilule
- Demande de GornSoup (« au même titre que les cases du haut ») : 3 propositions montrées (pastilles dans la barre, pilules séparées, grande pilule), il a choisi la grande pilule. `BarreOnglets.tsx` : pilule sombre aux bords fins, logos en couleur de `LogoStat` (nouveau logo `profil` pour Compte dans `PastillesStats.tsx`), noms en petites capitales, onglet choisi dans un rond bordé d'or avec point d'or ; les glyphes ✦ ▦ ⚔ de `_layout.tsx` ne servent plus qu'à repérer les onglets visibles.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13, iPhone SE) : aucun nom coupé. Captures dans `captures/barre-onglets/` des fichiers du projet (`finale/` pour la version gardée).

### 2026-12-04 · `main` · logo définitif partout, sachet avec le médaillon
- Demande de GornSoup : le médaillon du dos de carte (Figma, page 1, « Emblème (logo C) ») remplace l'ancien logo aux 7 endroits validés : écran de démarrage, écran d'accueil animé, écran « Accès sur invitation », bandeau des onglets (petit médaillon sans texte à la place de la pilule violette), icône iOS, icônes Android (premier plan, fond, monochrome), favicon. `outils/generer-logo.mjs` est remplacé par `outils/logo-figma.py` (Pillow + numpy), qui part de deux rendus du Figma gardés dans `outils/logo/`.
- Sachet : nouveau cadre Figma « Booster – Face avant (nouveau logo) » (validé par GornSoup), à droite de l'ancien, gardé. Export ×2 repassé dans `outils/booster-figma.py` sans rien changer au relief ; le cadrage (72, 40) tombe juste.
- Appris : les URL d'images du connecteur Figma (`figma.com/api/mcp/asset/…`) sont bloquées par le proxy, mais `get_screenshot` avec `enableBase64Response` enregistre le PNG dans les résultats d'outils ; pour un rendu en grand, cloner le cadre, `rescale(4)`, capturer, supprimer la copie.
- Puis (GornSoup) branche du médaillon sans texte décalée de 20 px vers la droite (12 puis 8) dans le Figma (« Logo – icône (appli) »), pour qu'elle paraisse centrée dans le rond : bandeau, icônes et favicon refaits.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) : démarrage, accueil, invitation (`EXPO_PUBLIC_INVITATION=1`). Captures dans `captures/logo-definitif/`. Reste : voir l'icône sur un vrai téléphone (prochaine version installée).

### 2026-12-03 · `main` · ouverture des boosters sur téléphone : vraie cause, les rayons géants
- Le correctif précédent (pile sans changement de taille) ne suffisait pas. Mesuré sur le téléphone de GornSoup (Samsung, Chrome Android, écran 3,75 px par px CSS) branché en USB, trace Chrome par adb : des zones pas encore peintes (checkerboarding) vers 430 et 1 220 ms après le bouton, à chaque ouverture ; pas de tâche JavaScript en cause.
- Cause : les rayons qui tournent (`Rayons` dans `OuvertureBooster.tsx`), agrandis le 2026-12-02 à 2,2 × la diagonale, faisaient un calque d'environ 6 500 px réels ; les ombres du sachet aggravaient. Rayons maintenant juste assez grands pour couvrir l'écran (`tailleRayons`, du centre de la zone du milieu au coin le plus loin), sachet en calque à part (`CALQUE_A_PART`, `willChange: transform`) et halo de `Paquet.tsx` aussi (`willChange: opacity`, web seulement).
- Vérifié sur le téléphone (4 ouvertures par version) : avant 2 à 3 images trouées par ouverture et sachet disparu 2 fois sur 4 ; après 0 et 0. Rendu inchangé (rayons jusqu'aux bords, sachet net).
- Appris : l'émulation Playwright ne reproduit pas ces trous (dessin logiciel) ; pour tester sur un vrai Android : `adb forward tcp:9222 localabstract:chrome_devtools_remote`, CDP (`Tracing`, `Page.startScreencast`), `adb reverse tcp:8081` pour une version locale. Scripts et rapports dans `~/Merge Conflict/debug-telephone` sur le PC de GornSoup.

### 2026-12-03 · `main` · ouverture des boosters sur téléphone : carte du dessus qui disparaissait
- Signalé par GornSoup (vidéo, son téléphone et ceux de ses collègues ; pas sur PC ni en émulation) : à la fin de la sortie des cartes, pendant une image, la carte du dessus disparaissait et on voyait celle d'en dessous, penchée et à moitié dessinée ; le haut de la carte sortait aussi de l'écran au plus haut de la montée.
- Cause probable (pas reproductible sans vrai téléphone) : Chrome Android redessine les cartes quand la pile passe de 82 à 100 % (`scale`) et affiche une image avant la fin du dessin. La pile garde maintenant toujours sa taille ; c'est le sachet qui gonfle (`gonfle`, `sachetGonfle` dans `OuvertureBooster.tsx`) pour la contenir. La montée (`sortieHaut`) est limitée pour que la carte reste dans l'écran (barre d'adresse comprise).
- Vérifié avec Playwright (Pixel 7, 839, 730 et 640 de haut). À confirmer par GornSoup sur téléphone.

### 2026-12-03 · `main` · pastille « Cartes » comptée par version
- Signalé par GornSoup : la pastille « Cartes » de l'accueil (PC et téléphone) et du Compte affichait encore les cartes différentes (/84) alors que la Collection compte les versions (/214). Les trois passent par `compterVersions()` de `src/collection/collection.ts` (testé) : même chiffre partout.
- Consigne de GornSoup : un changement général vaut pour le PC et le téléphone sans qu'il ait à le demander ; vérifier les deux à chaque fois.

### 2026-12-03 · `main` · plus de ligne « Booster de la rentrée » sur l'accueil
- Demande de GornSoup : la ligne d'ornement « ◆ Booster de la rentrée · 5 cartes ◆ » (filets dorés) au-dessus de « Touche le sachet pour l'ouvrir » est retirée, PC et téléphone (`index.tsx`, composant `Filet` et ses styles supprimés). Le titre d'appel monte juste sous les pastilles.
- Puis (GornSoup) « Touche le sachet pour l'ouvrir » plus grand et plus visible sur PC seulement (`appelPc` : 44 au lieu de 32, blanc pur, ombre plus sombre et plus nette) ; téléphone inchangé. Captures dans `captures/accueil-appel-pc/`.
- Vérifié avec Playwright (1920 × 1080, 960 × 1080, iPhone 13) : rien ne défile, rien ne se chevauche. Captures dans `captures/accueil-sans-rentree/` des fichiers du projet.

### 2026-12-03 · `main` · chiffres de l'accueil en pastilles avec petits logos
- Demande de GornSoup (capture d'Hémicycle) : sur PC, les 5 tuiles de l'accueil deviennent des pastilles arrondies (`RangeePastilles` de `src/components/accueil/PastillesStats.tsx`), centrées : petit logo en couleur dessiné en SVG (sachet, cartes en éventail, pile, liste cochée, coupe), chiffre en gras, total plus pâle, intitulé en petites capitales ; Boosters bordée d'or. Choisi parmi 3 propositions (couleur sans intitulé, trait, couleur avec intitulé : la dernière).
- Puis (GornSoup) les 8 chiffres du Compte (`StatsDuJoueur`) passent aussi en pastilles, alignées à gauche (`aGauche`), avec 6 nouveaux logos (épées, couronne dorée pour Victoires, flamme, cible, calendrier, boîte de deck) ; `Tuiles` est supprimé.
- Enfin (GornSoup) l'accueil sur téléphone retrouve ses chiffres : 4 pastilles `petites`, sans intitulé, sur une seule ligne (`flexWrap: nowrap`, encore plus serrées sous 380 px, vérifié avec 180 / 214 et 1690 sur iPhone SE) ; pas de pastille Boosters, l'étiquette dorée sous le sachet le dit déjà. Captures dans `captures/accueil-stats/` (`pastilles-*`, `compte-pastilles-*`, `mobile-pastilles-*`).

### 2026-12-03 · `main` (PC de GornSoup) · dos de carte : doc du graphisme
- Même demande que l'entrée suivante, faite en parallèle depuis le PC ; l'autre session a poussé la première, son code est gardé tel quel. Seule la section « Le dos des cartes » de `docs/graphisme.md` est ajoutée (elle décrivait encore les rayures).
- Vérifié aussi l'ouverture d'un booster dans le navigateur avec le nouveau dos : rien de cassé. Pages Figma créées par ce fil : « Logo (propositions) » et « Dos (propositions de fond) ».
- Reste : le logo du bandeau, de l'écran de connexion (`assets/logo.webp`) et du sachet n'est pas encore le médaillon C.

### 2026-12-03 · `main` · dos de carte du Figma dans le jeu
- Demande de GornSoup, après plusieurs propositions de fonds de dos faites dans le Figma (page « Dos (propositions de fond) ») : le dos de la Page 1 (16:2, fond « colonnes de code drôles » + logo C) remplace l'ancien dos dessiné en code. `DosDeCarte` n'est plus qu'une image : `assets/dos-de-carte.webp` et `dos-de-carte-mini.webp`, exportées du Figma en SVG puis rendues sans l'ombre (coins arrondis transparents). Un seul composant sert partout, donc rien d'autre à changer.
- Les images ne se régénèrent pas par script : si le dos change dans le Figma, exporter le cadre 16:2 en SVG, retirer le filtre d'ombre, rendre en 1260 × 1760 puis convertir en WebP.
- Vérifié dans le navigateur : l'éventail de dos de l'accueil. Combat et ouverture des boosters utilisent le même composant (non rejoués).

### 2026-12-03 · `claude/project-thread-rjxqw8` · révélation grandiose des cartes Créateur
- Demande de GornSoup (« l'animation la plus grandiose » pour les Créateur, validée sur vidéo puis « optimise au max ») : `GloireCreateur.tsx` monté par `OuvertureBooster.tsx` en trois étapes (`aspiration` pendant le tremblement, `eclat` au retournement, `gloire` tant que la carte est sur la pile) ; sons `createur-montee` et `createur` (`outils/generer-sons.py`), `revelationGrandiose()` dans `ouverture.ts` (testé). Décrit dans `docs/graphisme.md`.
- Optimisé : calques montés seulement pendant leur étape, `memo`, sur le web tout le décor animé en CSS (seuls voile, opacité de la couronne et du titre passent par Animated), voile à la taille de l'écran, rayons de fond retirés sous la couronne. PC ralenti ×4 : explosion 8 → 20 images/s (une Secrète reste à 60) ; le reste est le dessin logiciel des grands rayons qui tournent dans Chromium sans carte graphique.
- Bugs évités : « Passer » pendant le tremblement ne relance plus la révélation sur le récapitulatif ; deux Créateur à la suite (god pack) : l'extinction de la première ne coupe plus la seconde (`numeroGloire`) ; animations arrêtées à la fermeture.
- Plus de disque sombre derrière la carte : le halo (vue vide avec ombre) laissait voir le voile ; il est maintenant plein et caché derrière la carte, seule sa lueur dépasse.
- Titre « CRÉATEUR » remonté d'environ 30 px au-dessus de la carte (GornSoup : il la touchait presque).
- Vidéos dans `captures/ouverture-createur/` des fichiers du projet. Pour essayer : `chance_derniere_carte` du Créateur à 100 dans `data/boosters.json` le temps de l'essai.

### 2026-12-03 · `main` · accueil sur téléphone : sachet seul, étiquette de boosters, chances dans une fenêtre
- Demande de GornSoup : sur téléphone (moins de 640 px), plus aucune case de chiffres sur l'accueil (`StatsPrincipales` seulement sur PC). Sous le sachet, étiquette dorée « ✦ N booster(s) » (∞ en mode illimité) ; juste au-dessus de la barre d'onglets, « Chances d'obtention ▴ » ouvre une fenêtre opaque (`Modal`) avec les chances (`ListeChances` de `index.tsx`, partagée avec le panneau du PC).
- Les tuiles `petite` et la grille 2 × 2 du passage précédent sont retirées. PC inchangé ; le demi-écran (bande des chances quand la zone est trop basse) reste à retravailler avec GornSoup.

### 2026-12-03 · `main` · compteur de la Collection par version
- Question de GornSoup (« il me manque des Full Art mais j'ai 80/84 ») : le compteur comptait les cartes différentes (51 profs + 33 sorts), une carte cochée dès une rareté obtenue. À sa demande, il compte maintenant chaque version (carte × rareté de `raretesDeCarte()`) : 214 au total (115 de profs, Secrètes et Créateur compris, 99 de sorts). Les exemplaires dans une rareté qui n'existe plus (sort en Alternative, Roussas Alternative) ne comptent pas.

### 2026-12-03 · `main` · cases de chiffres de l'accueil sans texte coupé, flèches des chances
- Demande de GornSoup : plus aucun « … » dans les cases (`TuileStat` de `ui.tsx` : sur le web, ni le chiffre ni l'intitulé n'ont de `numberOfLines`, l'intitulé passe sur deux lignes s'il le faut). PC : 5 cases sur une ligne, 132 px au moins chacune, sinon elles passent à la ligne. Téléphone : plus de rangée qui défile, Boosters seule en haut sur toute la largeur puis 2 × 2, en tuiles `petite` (38 px de haut, chiffre et intitulé côte à côte) pour que le sachet reste l'élément principal.
- Chances par carte : flèche ↓ quand la dernière carte a moins de chances qu'une carte normale (Commune, Holographique), ↑ sinon (`fleche()` de `index.tsx`), légende « ↑ ↓ ».
- Vérifié avec Playwright (1920, 950, 800, 660 px, iPhone 13 et SE, chiffres longs forcés le temps de l'essai) : aucun texte qui déborde. Captures dans `captures/accueil-stats/` des fichiers du projet.

### 2026-12-03 · `main` · plus de case « Nouvelles » sur l'accueil
- Demande de GornSoup : la tuile du nombre de nouvelles cartes est retirée de `StatsPrincipales` (`BandeauStats.tsx`). Restent Boosters, Cartes, Exemplaires, Quêtes faites, Succès. Sur PC, les 5 tuiles se partagent toute la largeur de la ligne (`tuileSurUneLigne`) ; sur téléphone, toujours une rangée qui défile de côté. La pastille des nouvelles cartes sur l'onglet Collection reste.
- Captures (PC 1920 × 1080, PC demi-écran 960 × 1080, iPhone 13) dans `captures/accueil-stats/` des fichiers du projet. GornSoup veut retravailler ces cases ensuite.

### 2026-12-02 · `main` · rayons de l'ouverture qui dépassent l'écran
- Demande de GornSoup : les rayons de lumière qui tournent derrière le sachet et la pile (`OuvertureBooster.tsx`) s'arrêtaient avant les coins de l'écran (taille 1,1 × le plus grand côté). Ils font maintenant 2,2 × la diagonale de l'écran : leur bout n'est jamais visible, sur PC comme sur téléphone, même si le centre n'est pas au milieu de l'écran. Les rayons de l'écran de démarrage (`EcranAccueil.tsx`) ne sont pas touchés.

### 2026-12-02 · `main` · ombre et relief du booster
- Demande de GornSoup (exemple : sachet de WikiMasters, halo chaud autour) : relief cuit dans `assets/booster.webp` par le nouveau `outils/booster-figma.py` (export Figma ×2 → tranches plus sombres, léger reflet, ombre sous les soudures, détourage) ; halo orangé et ombre portée en `boxShadow` sur une vue derrière le sachet dans `Paquet.tsx`, à l'échelle de sa largeur, qui s'atténue à la déchirure. Pas de `filter` ni de tache de lumière : le sachet reste net (le flou de l'accueil ne revient pas).

### 2026-12-02 · `main` · plus de boule lumineuse sur la ligne de découpe
- Signalé par GornSoup (capture de l'ouverture) : la boule dorée qui montrait le geste le long de « Ouvrir ici » semblait bloquée sur le sachet ; elle est retirée pour de bon (`guide` et style `doigt` supprimés de `OuvertureBooster.tsx`). Le texte « Glisse le doigt le long de la ligne, ou touche le bouton » reste.
- Le trait de découpe, sans longueur au départ, laissait aussi un point lumineux au bord gauche du sachet (sa lueur) : il est invisible tant qu'il n'a pas de longueur.

### 2026-12-02 · `main` · trait noir en bas des cartes, raretés Secrète et Créateur dans la Collection
- Signalé par GornSoup (capture de Tonin DE en Secrète) : un trait sombre sous le liseré intérieur, en bas de toutes les cartes. Les SVG du décor (`decor.tsx`, et le contour des sorts dans `CarteSort.tsx`) n'avaient pas de taille : sur le web, un SVG en position absolue prend la hauteur de son `viewBox` (594 × 844), un peu plus court que le corps de la carte. Ils ont maintenant `width` et `height` à 100 %.
- Collection : filtre « Secrètes » retiré, Secrète devient une puce de rareté après Alternative Full Art ; Créateur n'est proposé qu'après la première carte Créateur obtenue.

### 2026-12-02 · `main` · petites cartes comme la grande, cartes floutées non cliquables
- Signalé par GornSoup (captures de la Collection) : les cartes de la grille n'avaient pas la même mise en page que la carte en grand (tailles minimales des textes, bords et badges qui jouaient en petit). `CarteVisuelle` dessine maintenant toute carte de moins de 400 px à 400 px et la réduit avec un `scale` (`CarteAEchelle`) : mêmes proportions partout (Collection, decks, combat, boosters). La `miniature` n'est pas touchée.
- Collection : une carte floutée (pas obtenue dans cette rareté) n'est plus cliquable ; le clic droit dessus ne fait rien (pas non plus le menu du navigateur, qui aurait montré l'image).
- À surveiller : les textes des petites cartes sont maintenant vraiment petits (plus de minimum de lisibilité) ; c'est voulu, la carte s'ouvre en grand au toucher.

### 2026-12-02 · `main` · booster du Figma dans le jeu, plus de flou sur l'accueil
- Demande de GornSoup : le sachet (`Paquet.tsx`, accueil et ouverture) est maintenant l'image de « Booster – Face avant » de la page 1 du Figma (`assets/booster.webp`, export ×2 réduit à 768 × 1296, bords crantés détourés par le contour du sachet). Le dessin SVG et les textes par-dessus sont retirés ; l'inclinaison 3D, le reflet qui balaie et la déchirure de la bande du haut restent.
- Flou de l'accueil retiré : la tache de lumière (fondu « screen »), les ombres de côté et le `drop-shadow` du sachet faisaient un voile flou dessus.
- Appris : avec `web.output: static`, Metro peut servir un ancien fichier de l'onglet (route chargée à la demande) même après `--clear` si on modifie le code pendant qu'il tourne ; relancer Expo avec `--clear` après la modification. Dans `Paquet`, l'image passe par `expo-image` avec une taille explicite (l'`Image` de React Native prenait la taille du fichier).
- Pour changer le sachet : le modifier dans le Figma et réexporter l'image au même cadrage.

### 2026-12-02 · `main` · bloc de l'effet comme dans le Figma
- Signalé par GornSoup (capture Godin, jeu à côté du Figma) : le bloc de l'effet des cartes personnages (`CarteVisuelle.tsx`) suit maintenant le calque « Texte » des modèles Figma, à l'échelle de la carte (630 de large) : contenu centré en hauteur, marges 20 / 26, 14 entre les lignes, pastille 11 gras, nom de l'effet 24 gras, texte 19 (interligne 1,4), trait de 2, citation 17 italique juste sous le trait, bord de 2 et ombre ; plus de filigrane. Les textes ne sont plus agrandis pour le téléphone, sauf des tailles minimales sur les petites cartes. Les Créateurs gardent `BlocEffetLegendaire`, les sorts `CarteSort`.
- Police : le Figma est en Inter, le jeu garde la police du système (pas chargée).
- GornSoup ne veut plus de captures jointes : il vérifie lui-même sur le site.

### 2026-12-02 · `main` · cartes du jeu alignées sur le Figma, Légendaire devient Créateur
- Demande de GornSoup. Figma : bande de brillance (« Holo – reflet ») repoussée dans les coins sur les 5 modèles, les Créateurs, la page Épurées, la page 1 et les 72 sorts ; ligne diagonale des Créateurs décalée. Jeu : 51 cartes comparées une à une (Commune, Holographique, Full Art, Alternative, Alternative Full Art, Secrète, Créateur, Épurées) : 15 textes repris du Figma dans `personnages.json` (Le Lain et « Efficient », Tibermacine « Toujours calme », Le Sommer « PTSD du web », textes d'effet raccourcis…), numéros déjà identiques (1 à 47/37, 0 à −3/37).
- Images : Godin (Commune et Full Art) et Godeux nouvelles, Tibermacine remplacée (`outils/illustrations-figma.txt`, script relancé ; les miniatures inchangées remises comme avant, le script les refait toutes quand les dates de fichiers changent). Reflet du jeu (`POSITIONS_REFLET` de `CarteVisuelle.tsx`) et reflets diagonaux des Secrètes / Créateurs (`Eclats` de `decor.tsx`, sens corrigé : ils allaient dans l'autre sens que le Figma) déplacés comme dans le Figma.
- Écarts laissés volontairement : Baudont, le Figma dit « Déplace une carte adverse » alors que l'effet déplace nos cartes (texte du jeu gardé) ; description de Roirand encore l'ancienne dans le Figma, gardée ; initiales de Le Lain « LL » (Figma : « L »), visibles tant qu'il n'a pas de photo ; sorts du jeu pas touchés (reflet encore au milieu). Une carte modifiée en ligne par un admin passe toujours avant `data/`.
- Appris : sur ce PC, npm et npx manquent (`node node_modules/...` pour tsc, jest, eslint, expo) ; `pkill -f` ou `pgrep -f` + kill avec le motif de la commande tue aussi le shell ; le navigateur intégré ne déclenche pas le clic droit de react-native-web, on passe par un `contextmenu` envoyé en JS.

### 2026-12-01 · `claude/lag-telephone` · lag sur téléphone (suite)
- Signalé par Mity : lancement, première ouverture de chaque onglet et ouverture des boosters lents sur son téléphone. Onglets préchargés en arrière-plan 4 s après l'affichage du jeu, un par un quand le téléphone est libre (`PrechargementOnglets`, `router.prefetch`) ; onglets cachés en `visibility: hidden` au lieu de `opacity: 0` (plus peints) ; la Collection préchargée reste au premier paquet de cartes tant qu'elle n'est pas ouverte. Première ouverture sur PC : Collection 450 → 260 ms, Compte 380 → 195 ms, Combat 365 → 67 ms.
- Rayons qui tournent (écran d'accueil, ouverture des boosters) : `Tournant`, animation CSS sur le web (les images clés doivent passer par `StyleSheet.create`, un style en ligne ne les crée pas), pilote natif sur téléphone. Va-et-vient de l'ouverture à 30 images/s sur le web. Gain mesuré faible sur PC ralenti.
- Suite (Mity : « optimise encore ») : `re2js` (140 Ko, embarqué par Firestore pour ses pipelines, jamais utilisés par le jeu) remplacé par un module vide dans `metro.config.js` (`outils/vide/re2js.js`) : −146 Ko de JavaScript au lancement, Firestore vérifié. Cartes floutées de la Collection sur le web : filtre CSS sur la carte et voile sombre (mêmes valeurs que BlurView) au lieu de `backdrop-filter`, plus léger pour les téléphones, rendu identique (captures comparées).
- Appris : le lancement saccade surtout pendant le chargement du JavaScript et le montage des 13 fournisseurs de `(onglets)/_layout.tsx`, pas à cause des animations ; mesures très bruitées avec le processeur ralenti ×4 sur ce PC.

### 2026-12-01 · `claude/performances` · performances du site
- Demande de Mity : rattrapé `main` (107 commits) puis allégé le site. Mesuré avec un export web servi en gzip, Edge sous Playwright, 4G et processeur ralenti ×4, 400 × 800 (porte d'invitation ouverte le temps de la mesure). Accueil : 1 093 → 824 Ko transférés, prêt en 2,3 s au lieu de 2,5 s. Collection pleine : 2 123 → 1 318 Ko, images 1 103 → 502 Ko, tas JS 42 → 32 Mo.
- Polices 566 → 92 Ko, sons 642 → 63 Ko, logo de l'accueil 102 → 37 Ko (`assets/logo.webp`, `splash-icon.png` reste pour le démarrage), JS 2,82 → 2,70 Mo grâce au tree shaking. React Compiler déjà actif : pas de mémoïsation à ajouter à la main.
- Appris : `asyncRoutes` d'expo-router casse les onglets avec `web.output: single` (écran vide, 15 s sans rien) ; le gros du JS est expo-router (430 Ko), Firestore (400 Ko, dont `re2js` 140 Ko) et react-native-web. Le temps d'affichage est surtout l'analyse du JS et l'écran d'accueil (durée fixe et cartes en ligne), pas le réseau.
- Deuxième passe (Mity : « optimiser un maximum ») : illustrations en WebP (9,0 → 5,8 Mo, miniatures gardées), cache d'un an pour `/assets/**` sur Firebase Hosting, écran d'accueil plus court (pause 800 → 300 ms ; avec une copie des cartes en ligne sur l'appareil, Firestore a 1 s au lieu de 2,5 s, sa réponse sert au lancement suivant). Jeu visible en 3,5 s au lieu de 4,3 s.
- Troisième passe : profil processeur (Playwright + source map). Le démarrage attend surtout (écran d'accueil, réseau) ; l'onglet Collection dessinait ses 60 cartes d'un coup (0,85 à 1,2 s sur PC). Grilles de la Collection et de l'éditeur de deck dessinées par paquets (12, puis 9 par image : `useAffichageProgressif` / `ParPaquets` de `src/components/affichageProgressif.tsx`) : onglet affiché en 0,35 s, toutes les cartes là en moins d'une seconde.
- Quatrième passe : fluidité mesurée en images par seconde (processeur ×4). Défilement de la Collection pleine à 21 images/s quand la souris est sur les cartes : les cartes qui passaient sous la souris immobile s'inclinaient puis revenaient en ressort. `CarteInclinable` ignore maintenant une souris qui n'a pas bougé : 77 images/s.
- Les 3 boucles de l'accueil (sachet qui flotte, balancement, reflet) prenaient ~28 % du processeur d'un PC, et continuaient sur les autres onglets (l'onglet Boosters reste dans la page sur le web). Elles s'arrêtent hors de l'onglet (`useIsFocused`, prop `anime` de `Paquet`) et tournent à 30 images/s sur le web (`src/components/boucles.ts`, mêmes courbes, testées) : accueil au repos 32 → 11 %, autres onglets ~29 → 5 %. Appris : react-native-web redessine par React chaque vue animée à chaque image (`useAnimatedProps` → `scheduleUpdate`) ; `willChange` n'y change rien.
- Cinquième passe : `web.output: static` + `asyncRoutes` (web) : chaque onglet a sa page pré-rendue et son JavaScript ; accueil affiché 0,3 à 0,9 s plus tôt, 805 Ko au lieu de 847. Vérifié : cinq onglets, collection pleine, porte d'invitation sans erreur, adresses propres avec l'émulateur Hosting (qui n'applique pas les en-têtes `headers`). Ouverture des boosters profilée : notre code ne coûte presque rien, le temps vient de react-native-web qui redessine les vues animées.
- Écarté : charger Firebase après le premier affichage. Sur le site publié, la porte d'invitation attend le compte Google et Firestore avant d'afficher quoi que ce soit, le gain serait nul. Reste possible : `web.output: static` pour retenter le découpage par onglet.

### 2026-12-01 · `claude/project-thread-scg2qg` · description de Lalande DE, captures de cartes
- Demande de GornSoup : description de Lalande DE « Comment va votre anus ? » dans `personnages.json`, comme dans le Figma (Alternative et Alternative Full Art).
- Captures propres des cartes (rendu du jeu, coins transparents) de Lolive, Naert, Lemaître et LA Maître, Lalande et Lalande DE, Munoz, dans `captures/cartes-<prof>/` des fichiers du projet, pour les envoyer aux profs. Méthode : collection d'essai dans `localStorage`, clic droit sur la carte dans la Collection, capture Playwright de la carte en grand (×3).
- Appris : Metro ne voit pas un changement de `data/` sans relancer `expo start --clear`.

### 2026-12-01 · `claude/project-thread-b1r33q` · combat en rodage, cartes épurées
- Demande de GornSoup : `Combat` (`combat.tsx`) montre `EnRodage` aux non-admins sur le site publié ; le jeu de combat est dans `CombatOuvert`. Interrupteur « Cartes épurées » dans les réglages du Compte (pour tous) : `CartePersonnage` retire `texte` et `etiquette` quand la rareté a `pleineIllustration` (la Légendaire garde ses places Figma, citation seule). Sorts pas touchés (ils n'ont pas de description).
- Lu « effets » comme le bloc de l'effet écrit (pastille, nom, texte) ; reflets et décors restent. Badges d'attaque et de vie et pied gardés (pas « au milieu »).
- Figma : nouvelle page « Épurées » (après « Légendaire ») avec les 51 cartes concernées (27 Full Art, 10 Alternative Full Art, 10 Secrètes, 4 Légendaires) : copies des cartes des pages de rareté, calques « Titre effet », « Effet – texte » et « Séparateur » cachés. Puis (GornSoup) voiles haut et bas cachés, description en blanc tout en bas (alignement du bloc Texte en bas), ombre portée sur la description et le pied ; le jeu suit. Les cartes des pages d'origine n'ont pas été touchées (vérifié : aucun calque d'effet caché ailleurs). Signalé ensuite par GornSoup : Tibermacine, Munoz, Ndreveloarisoa, Merciol, Lelain (Commune, Holographique, Full Art) et Papa Nours (Alternative, Alternative Full Art) n'avaient plus de bloc d'effet dans Figma depuis leur création (calques absents de l'instance, effets sans texte dans le document). Ces 17 cartes ont été refaites depuis leur modèle (textes, images et calques cachés repris) avec le nom de l'effet, « Effet pas encore écrit. » comme dans le jeu, et la description. Ce sont des copies : à refaire si les cartes changent.
- Vérifié avec Playwright (1280 × 800) : grilles Full Art et Secrètes, Général Kamp, Mathis, Papa Nours avant / après, page de rodage. Captures dans `captures/cartes-epurees/` des fichiers du projet.

### 2026-11-27 · `claude/project-thread-211zaz` · légendaires comme dans le Figma
- Signalé par GornSoup (captures Figma / site) : images, textes, numéros et logo des légendaires étaient déjà en ligne, mais pas leur rendu. Une Légendaire (en grand, dans la grille de la Collection, en combat ; pas en miniature) suit maintenant la page Figma « Légendaire » : bloc de l'effet aux places et tailles de texte du Figma (`BlocEffetLegendaire.tsx`, cotes dans `dispositionsFigma.ts`), blocs déplacés à la main par GornSoup compris (Mathis : titre à droite, plus bas ; Sixteven : plus bas ; Gaynolé : titre à gauche du texte, sans voile bas), nom à 54 / 630 au plus.
- Photo teintée comme dans Figma : irisation en incrustation à 38,5 % et lumière tamisée à 70 % (`holoPleinSurPhoto`), plus de bande blanche sur toute la carte (`brillance: false`). Les autres raretés ne changent pas.
- Appris : sur le web, react-native-web pose `z-index: 0` sur chaque `View` ; un `View` qui enveloppe un calque en `mixBlendMode` en fait un groupe à part, et le mélange ne voit plus l'image dessous (il se comporte comme un calque normal, d'où le voile laiteux). `CalqueMelange` doit être frère de l'image, sans conteneur. Le reflet holo des autres raretés a ce défaut depuis le début (laissé tel quel : les opacités ont été réglées avec).
- Le site est bloqué depuis le conteneur et la VM du PC ; rendu vérifié en local avec une collection d'essai dans `localStorage` (`merge-conflict/collection/v2`, marque `REMISE_A_ZERO`). Captures dans `captures/legendaires-effet/`.

### 2026-12-03 · `claude/project-thread-spnipg` · god packs à 0,1 %
- Demande de GornSoup : plus de série de 20 boosters, chaque booster a 0,1 % de chances d'être un god pack. `god_pack` de `data/boosters.json` devient `{ chance, raretes }` (validé) ; `prochainEstGodPack(etat, config, aleatoire)` tire au sort à l'ouverture, ou renvoie vrai si un admin en a demandé un.
- Testé sur 1 000 000 de tirages (0,1 %). Rien de changé à l'écran.

### 2026-11-27 · `claude/project-thread-spnipg` · god packs
- Demande de GornSoup : 20 boosters de suite sans Alternative ou plus (sur 24 h) donnent un god pack (0 % Commune à Alternative, 90 % Alternative Full Art ou Secrète, 10 % Légendaire). Lu comme les chances de chaque carte du pack ; 90 % partagés comme d'habitude entre AFA et Secrète (75 / 15). Bouton admin « Déclencher » dans Compte > Réglages : un seul god pack, au booster suivant, recliquable ensuite.
- `src/boosters/godPack.ts` (testé, simulation comprise) ; `BoostersDuJour` a `sansAlternative` (dates) et `godPackDemande`, relus vides dans les anciennes sauvegardes ; `noterBooster(booster, etaitGodPack)` et `estGodPack()` dans `useBoosters()`. Validation de `god_pack` dans `valider.ts`.
- Appris : sans god pack, 20 boosters de suite sans Alternative ou plus arrivent environ une fois tous les 10 000 boosters (6 sur 60 000 simulés) ; avec un booster gratuit par jour, presque personne ne le verra sans quêtes ou mode illimité. Le React Compiler refuse `Date.now()` dans un composant, `new Date().getTime()` passe.
- Vérifié dans le navigateur (admin forcé le temps de l'essai) : bouton, god pack ouvert, bouton revenu après. Captures dans `captures/god-pack/` des fichiers du projet.

### 2026-11-27 · `claude/project-thread-rjxqw8` · suspense des cartes secrètes à l'ouverture
- Demande de GornSoup (les animations jusqu'à Full Art lui vont, pas celles des secrètes) : avant de se retourner, une Secrète ou une Légendaire tremble de plus en plus fort, grossit un peu et une lumière de sa couleur monte autour d'elle ; vibrations de plus en plus rapprochées sur téléphone. Rien de changé jusqu'à Alternative Full Art.
- `dureeDeTremblement()` (Secrète 1,1 s, Légendaire 1,5 s) et `secousses()` dans `src/boosters/ouverture.ts`, testés ; valeur animée `tremble` par carte dans `OuvertureBooster.tsx` (tourne hors du fil JavaScript sur téléphone).
- Vérifié avec Playwright (1280 × 800 et iPhone 13) en forçant le temps de l'essai une Secrète en dernière carte dans `data/boosters.json` (remis ensuite). Vidéos dans les fichiers du projet, `captures/ouverture-secrete/`.
- Reste : d'autres renforts pour les secrètes si GornSoup en veut (son, fond qui s'assombrit, Légendaire à part).

### 2026-11-27 · `claude/project-thread-adqeh7` · boosters illimités pour les admins
- Demande de GornSoup (« ouvrir des boosters à l'infini, pour du test », sur son compte du site publié) : un admin a l'interrupteur « Boosters illimités (test, admins) » dans Compte > Réglages ; allumé, `BoostersProvider` ne décompte plus (∞ sur l'accueil). Réglage de l'appareil, sans effet pour un compte non admin, éteint par défaut.
- Pas de liste d'e-mails dans le code : on passe par `admins/{uid}` (Firestore), déjà utilisé pour l'éditeur. Pour donner le mode à quelqu'un, le faire admin dans la console.
- Rien à changer dans `firestore.rules` : la réserve de boosters est sauvegardée par le client.

### 2026-11-27 · `claude/project-thread-06bhhw` · nouvelles illustrations du Figma dans le jeu
- Signalé par GornSoup (« les images dans ma collection n'ont pas changé ») : 7 images ajoutées ou changées dans Figma importées. Nouvelles : Tonin (Commune, Holographique, Full Art), Tonin DE, Le Hockeyeur ; remplacées : Tonin Aviateur, Tonin Conteur, Mathis, Etanyahou, Gaynolé. Manifeste `outils/illustrations-figma.txt` mis à jour.
- `outils/illustrations-figma.py` garde maintenant les images déjà recadrées quand leur image brute manque : il suffit de fournir les images nouvelles.
- Appris : `download_assets` du connecteur Figma donne l'URL de chaque image brute (par `imageHash`), mais sur figma.com, bloqué ici (403) ; le PC de GornSoup les a téléchargées (Remote Control) sur la branche temporaire `claude/images-brutes-tmp`. Les URL expirent vite.

### 2026-11-27 · `claude/project-thread-06bhhw` · publication automatique du site
- GornSoup a ajouté le secret Firebase dans GitHub (clé générée dans la console Firebase > Comptes de service, collée telle quelle). Premier essai refusé (JSON abîmé au collage : il faut copier le `.json` depuis un éditeur de texte), second réussi : chaque push sur `main` publie maintenant https://merge-conflict-tcg.web.app (environ 3 min).

### 2026-11-27 · `claude/project-thread-06bhhw` · jeu aligné sur le Figma : numéros, logos, Le Hockeyeur, Roussas
- Demande de GornSoup (après le travail Figma ci-dessous) : `le-hockeyeur` ajouté (secrète, vie, attaque, effet et description vides : joue avec `partie_essai`) ; `roussas` passe en Commune / Holographique / Full Art. Les exemplaires de Roussas Alternative déjà obtenus restent dans les sauvegardes mais ne s'affichent plus.
- Pied des cartes : numéro sans zéros (« 8/37 », « S4/33 » pour les sorts) et logo de rareté dessiné en SVG (`SymboleRarete`, dans `CarteVisuelle` et `CarteSort`) à la place des caractères ●, ◆, ★… ; `symbole` de `theme.ts` n'est plus utilisé par les cartes.
- Vérifié dans le navigateur (clic droit sur les cartes de la Collection) : Naert 8/37 dans ses trois versions, Roussas 27/37, Le Sommier 28/37, Alternance S1/33, Le Hockeyeur 47/37, Mathis 0/37.

### 2026-11-27 · `claude/project-thread-06bhhw` · Figma : Le Hockeyeur, Roussas en Commune, numéros et logos de rareté
- Demande de GornSoup, dans le Figma seulement : secrète Le Hockeyeur (copie de Samuel, nom sur une ligne en taille 33, effet, description et image vides) ; Roussas retiré des pages Alternative et Alternative Full Art (grille recalée), ajouté en Commune, Holographique et Full Art (27) ; numéros et logos de rareté décrits dans les décisions, mis dans les modèles, sur toutes les pages de cartes, sur les 4 légendaires détachées et les 99 sorts. Page 1 (brouillons) pas touchée.
- Le jeu n'a pas été modifié, à la demande de GornSoup. Une version du jeu préparée puis annulée (ancienne numérotation sur 70, `SymboleRarete`) est dans les fichiers du projet, `patchs/numeros-jeu/` : à refaire avec la numérotation sur 37 si on aligne le jeu un jour.
- Appris : dans un `use_figma`, `outlineStroke()` pose le nouveau calque à la racine de la page, il faut le remettre dans son cadre ; `rescale()` (et non `resize()`) garde l'épaisseur des traits proportionnelle.

### 2026-10-06 · `claude/project-thread-d51gxs` · illustrations des raretés hautes, holo plus léger, flou
- Demande de GornSoup : les 21 cartes illustrées dans Figma en Alternative, Alternative Full Art, Secrète et Légendaire ont leur image (6 profs alternatifs en cadre et en pleine, 5 secrètes, 4 légendaires). `illustrationDe()` choisit l'image cadrée ou pleine d'après `pleineIllustration` du style de la rareté. Même circuit qu'avant (manifeste, images brutes par le PC de GornSoup, `outils/illustrations-figma.py`).
- Reflet holo à 35 % sur les photos (`CarteVisuelle` et `CarteSort`) ; cartes non obtenues de la Collection plus floues (`BlurView` 28 → 60, Android 6 → 12 px).
- Vérifié dans le navigateur : Staddon Holographique, Pham à Chypre Alternative, Papa Nours Alternative Full Art, grille floutée. Secrètes et Légendaires vues seulement en images recadrées (elles ne s'affichent qu'une fois obtenues).
- Reste : profs Tonin Aviateur et Tonin Conteur ont des photos petites (moins de 400 px), floues en grand.

### 2026-10-06 · `claude/project-thread-d51gxs` · illustrations du Figma dans le jeu
- Demande de GornSoup : les 16 profs et 29 sorts illustrés dans Figma ont leur image dans le jeu en Commune, Holographique et Full Art (90 fichiers, 6,7 Mo dans `assets/cartes/`). Recadrage refait d'après le calque Figma par `outils/illustrations-figma.py` (manifeste `outils/illustrations-figma.txt` : hash, mode, transformation et taille du calque), qui écrit aussi `src/components/carte/illustrationsFigma.ts`. Cartes sans illustration inchangées.
- Appris : `www.figma.com` est bloqué par le proxy du conteneur ; les images brutes ont été téléchargées par le PC de GornSoup (Remote Control). L'`imageHash` de Figma est le SHA-1 de l'image ; en `CROP`, la partie visible est x ∈ [tx, tx + a], y ∈ [ty, ty + d] de l'image. Sur le web, une image en `absoluteFill` garde sa taille d'origine : `IMAGE_PLEINE` (100 % en largeur et hauteur).
- Vérifié dans le navigateur : Collection (Staddon et Twix en Commune, Holographique, Full Art) et combat (main, défausse). Playwright : éloigner la souris avant la capture, sinon l'irisation au survol de `CarteInclinable` couvre tout.
- Reste : profs Tonin, Godin, Roirand, Tuffigo, Fleurquin, Lemaître, Lamari, Ndreveloarisoa, Lelain, Quilan et 4 sorts sans illustration dans Figma ; relancer le script après de nouvelles images (il faut les images brutes, voir sa docstring).

### 2026-10-06 · `claude/project-thread-55ji96` · carte en grand qui suit le doigt
- Signalé par GornSoup : sur téléphone (site web), la carte en grand ne suivait pas le doigt ; à la souris tout allait bien. Cause : le navigateur reprenait le doigt pour faire défiler, envoyait `pointercancel`, et la carte retombait à plat.
- `CarteInclinable` a une prop `suivreLeDoigt` (passée seulement par `CarteEnGrand`) : `touch-action: none`, capture du doigt au contact, relâche au lever. Souris inchangée ; les cartes de la grille de la Collection et du combat gardent le défilement.
- Vérifié avec Playwright (iPhone 13, vrais événements tactiles) : avant, inclinaison qui retombait vers 0 ; après, 14° vers le coin touché et retour à plat au lever. Souris à 1280 × 800 identique avant et après.

### 2026-10-06 · `claude/project-thread-wyirza` · decks avec des cartes qu'on n'a plus
- Signalé par GornSoup : « Fleurquin : le deck en demande 1, tu en possèdes 0 ». Les decks ont été gardés à la remise à zéro du 2026-10-05, mais l'éditeur n'affichait que les cartes possédées : impossible de retirer celles perdues. Elles restent maintenant affichées dans la grille (avec −), et un bouton « Retirer les cartes que tu n'as plus » (`garderLesCartesPossedees()` de `src/decks/decks.ts`, testé) ramène le deck à la collection.

### 2026-10-06 · `claude/project-thread-wyirza` · cartes entières dans l'éditeur de deck
- Signalé par GornSoup : dans la sélection des cartes d'un deck (`decks.tsx`), les cartes étaient en `miniature` (illustration qui remplit tout, pas d'effet). Elles sont maintenant dessinées comme dans la Collection (cadre, illustration, effet, pied), 5 par ligne sur PC au lieu de 6. L'aperçu en éventail de la liste des decks reste en miniature (48 de large).
- Vérifié dans le navigateur (1280 × 800 et iPhone 13) avec une collection d'essai. La source des images n'est pas touchée (fil des illustrations Figma).

### 2026-10-06 · `claude/project-thread-1z0r38` · illustrations des communes sur holo et full art (Figma)
- Demande de GornSoup : chaque commune illustrée dans Figma (calque « Illustration – image ») a maintenant la même image en Holographique (copie exacte, même cadrage) et en Full Art (recadrée pour remplir 594 × 844 sans déformer : même centre que la commune, environ 1,4 fois plus grand pour les profs, comme le Staddon Full Art fait à la main ; à l'échelle de la commune pour les sorts). 14 profs et 29 sorts ; Kamp et Staddon déjà faits à la main laissés tels quels. Alternatives et secrètes pas touchées.
- Restent sans illustration : profs Tonin, Godin, Roirand, Tuffigo, Fleurquin, Lemaître, Lamari, Ndreveloarisoa, Lelain, Quilan ; sorts Absence injustifiée, Absence justifiée, Intervenant de com, Kiosque pour Florence Henry. L'instance Kamp (Holographique) est cachée et vide.
- Appris : l'image transparente par défaut des modèles a le hash `356c3df5…` ; plusieurs photos sont petites (moins de 300 px) et floues en Full Art.

### 2026-10-05 · `main` · clic direct sur les cartes, bouton d'effet, marqueurs en pastilles
- Demande de GornSoup : plus de coche ✓ sur une carte qui a attaqué. Les autres états sont des pastilles de couleur en colonne sur le bord droit de l'illustration (`MARQUEURS` dans `CarteJeu.tsx`).
- Plus de menu de détail au clic (le survol suffit) : toucher sa carte allume ses places et cibles, on touche directement celle qu'on veut. « Jouer l'effet » (ou « Jouer le sort » sans cible) est un bouton posé sur la zone de l'effet de la carte (`boutonEffet`). `MenuCarte` ne sert plus qu'à choisir entre plusieurs options. Les cartes adverses ne se « choisissent » plus. Textes de `data/tutoriel.json` et `docs/graphisme.md` mis à jour.
- Vérifié dans le navigateur (partie guidée, 1280 × 720) : pose, déplacement, attaque directe, effet de Bouchelaghem. Appris : Metro ne voit pas toujours les fichiers modifiés sur ce PC, relancer Expo avec `--clear` après une modification.

### 2026-10-05 · `main` · Merciol et Papa Nours, les plus fortes du jeu
- Demande de GornSoup : leurs effets (« Il est juste costaud », « Il est encore plus costaud ») veulent dire les stats les plus hautes du jeu. Merciol 6 / 3, Papa Nours 8 / 3 (vie du document ; attaque 3 alors que le maximum des autres est 2). Écart retiré de `docs/questions-ouvertes.md`.
- Simulé ensuite (400 parties, deck avec 2 exemplaires contre le même sans) : Merciol 6 / 3 gagnait 71 %, 6 / 2 gagne 61 % ; Papa Nours 8 / 3 gagne 76 %. Choix de GornSoup : Merciol 6 / 2 (Commune, vite en double), Papa Nours reste 8 / 3 (Alternative seulement, rare).
- Pas simulé : à vérifier avec `npm run equilibrage` (sans `--regler`) si elles écrasent les parties. Prochaine étape : continuer le livre des étapes.

### 2026-10-05 · `claude/project-thread-me73dl` · coût des effets et des sorts affiché
- Question de GornSoup (« les effets coûtent du café ? », « les sorts doivent coûter une action ») : le moteur faisait déjà payer 1 action aux sorts (Kiosque 2) et aux effets, un café remplaçant l'action d'un effet quand on en a. `libelleAction()` affiche maintenant toujours le coût (« (1 action) », « (☕ 1 café au lieu d’1 action) »).

### 2026-10-05 · `claude/project-thread-me73dl` · un prof licencié coûte 3 de moyenne
- Demande de GornSoup : la mort subite ne doit arriver que dans 20 % des parties. Les stats des cartes n'y suffisent pas (la salle de classe se remplit gratuitement à chaque mort) : `cout_licenciement` (3) dans `data/regles.json`, appliqué dans `licencier()`. Simulé (600 parties) : 11 % des parties en mort subite, premier joueur à 54 %, parties d'environ 8 semaines. Gardé tel quel par GornSoup, cartes non réglées de nouveau (ne pas relancer `--regler` sans son accord).

### 2026-10-05 · `claude/project-thread-me73dl` · mort subite qui coûte de la moyenne, bonus du second joueur
- Demande de GornSoup : `partiels.perte_par_tour` (2) retire de la moyenne au début de chaque tour en mort subite (`commencerTour()`), et `second_joueur.actions` (1) donne des heures sup au second joueur dès la création de la partie. Validés, retirés par `reglesDeBase()`, 2 tests de plus.
- Simulé (500 parties) : premier joueur 66 → 53 %, 45 → 29 tours, plus de parties bloquées. Essais écartés dans `docs/questions-ouvertes.md` (café ou moyenne en plus pour le second joueur : sans effet).

### 2026-10-05 · `claude/project-thread-me73dl` · bulle d'infos au survol, main plus grande sur PC
- Demande de GornSoup : l'aperçu en grand dans la colonne du journal est remplacé par une bulle à côté de la carte survolée (`ApercuSurvol` placé d'après le `getBoundingClientRect` de la carte, ramené au repère du plateau dans `combat.tsx`). La carte de la main survolée se lève entière. Pas de « Sort · » ni « Effet · » devant le nom de l'effet ou la catégorie du sort (GornSoup).
- `disposition.ts` : main jusqu'à 140 de large sur PC (17 % de la hauteur), téléphone inchangé. Vérifié dans le navigateur à 1280 × 720.

### 2026-10-05 · `claude/project-thread-me73dl` · vie et attaque réglées avec les règles du semestre
- Demande de GornSoup : `npm run equilibrage -- --regler` relancé (4 tours, environ 35 min sur 4 cœurs), 29 personnages changés dans `personnages.json`. Résumé et cartes laissées de côté dans `docs/questions-ouvertes.md`.
- Appris : le premier joueur reste à 68 % après réglage (400 parties) ; c'est la mort subite, les stats n'y peuvent rien. Sixteven (1 / 1) gagne 70 % mais est au bas de l'échelle : son effet est à revoir.

### 2026-10-05 · `claude/project-thread-me73dl` · frise du semestre en combat
- Demande de GornSoup : `FriseSemaines.tsx` au début de la barre du tour, à la place de « Semaine X/10 » : points qui se remplissent, semaine en cours cerclée d'or, semaines à événement en bleu (`COULEUR_EVENEMENT`), case finale des partiels ou 💀. Vérifié dans le navigateur (1280 × 720 et iPhone 13).

### 2026-10-05 · `claude/project-thread-d24723` · page principale qui se chevauchait sur PC
- Signalé par GornSoup (capture, Chrome très zoomé) : sur un écran large mais bas, la scène du sachet gardait 220 de côté au moins et le panneau des chances 370 de haut, alors que leur zone (en `position: absolute`) était plus petite : ils débordaient sur le titre, les chiffres et sous la barre d'onglets.
- `index.tsx` : la scène ne dépasse plus sa zone ; si la zone fait moins de `HAUTEUR_CHANCES` (370), les chances passent dans la bande du téléphone (`enBande`). Téléphone inchangé.
- Vérifié sur le site exporté : 1838 × 962 à 100, 200, 250 et 300 % de zoom, 1366 × 657, iPhone (390 × 664). Au-delà de 200 % de zoom la page défile, faute de place.
- Appris : le zoom du navigateur réduit la fenêtre vue par l'appli (300 % sur 1920 × 1080 = environ 613 × 320) ; Ctrl+0 le remet à 100 %.

### 2026-10-05 · `claude/project-thread-me73dl` · mort subite en semaine 10, aperçu au survol sur PC
- Demande de GornSoup : `partiels.mort_subite` (`data/regles.json`, validé) ; `enMortSubite()` de `partie.ts` : dès le début de la semaine 10, une attaque sur une carte la licencie, plus de verdict des partiels, la partie va jusqu'à ce qu'un joueur perde (choix par défaut du coordinateur). Barre du tour « Mort subite · semaine N », puce 💀, bandeau à l'arrivée. 4 tests de plus dans `semestre-test.ts`.
- Simulé (300 parties) : 44 tours, premier joueur à 68 % (54 % avec le verdict), 2 % de parties bloquées. Détail et pistes dans `docs/questions-ouvertes.md`.
- Survol : `SurvolCarte` (contexte de `CarteJeu`, `onHoverIn` web seulement, désactivé sur téléphone) et `ApercuSurvol` par-dessus le journal. Vérifié dans le navigateur (1280 × 720 et iPhone 13, avec une partie raccourcie à 2 semaines le temps de l'essai).
- Reste : avis de GornSoup et Mity sur l'avantage du premier joueur en mort subite.

### 2026-10-05 · `claude/project-thread-me73dl` · combat : partiels, calendrier, café, heures sup, matières
- Demande de GornSoup (idées 4, 5, 7, 9, 10 et 12 de 12 proposées). Moteur (`partie.ts`) : `partiels`, `calendrier` (événements dans `data/regles.json`, tirés par `tirerCalendrier()`), `cafe`, `heures_sup`, `tours_sans_attaque`, `matieres` (+ `matiere` facultative des personnages, validée contre la liste, éditable dans l'éditeur de cartes). Tous facultatifs : `reglesDeBase()` les retire (partie guidée, tests d'effets). 23 tests dans `semestre-test.ts`.
- Plateau : « Semaine 3/10 » à la place du tour, puce du calendrier dans la barre du tour (toucher réaffiche l'annonce), bandeau doré à l'arrivée d'un événement (`AvertissementEffet` avec `annonce`), ☕ dans l'en-tête, « +1 heure sup » au-dessus du joueur qui attend, attaque avec bonus de matière sur les cartes (📚), message des partiels à la fin. Vérifié dans le navigateur (iPhone 13 et 1280 × 720).
- Simulé (500 parties par essai) : 37 → 20 tours, premier joueur 36 → 54 %. L'idée 12 telle que choisie (second joueur sans attaque) donnait 78 % au premier : c'est le tout premier tour qui est sans attaque (`[1]`), confirmé par GornSoup.
- Reste : matière de chaque prof (GornSoup ou Mity), relancer le réglage de vie et d'attaque si ces règles restent, avis de Mity.

### 2026-10-05 · `claude/project-thread-gprpha` · combat : effets annoncés, pioche et défausse, sorts payants, sons doux
- Demande de GornSoup. Bandeau « Effet sur toi » (`AvertissementEffet.tsx`, `avertissementDEffet()` de `scene.ts`, testé) quand un effet, un sort ou une réaction adverse change quelque chose chez le joueur ; non bloquant, 5 s ou un toucher ; à deux, montré au joueur visé quand il reprend l'appareil.
- `disposition.ts` : pioche avant la salle de classe, défausse après (téléphone : colonne pioche / 3 places / défausse ; PC : même ligne). Défausse et cartes qui y volent tournées de 180°. Compteur de pioche toujours sur la pile.
- Sorts : `"cout": 0` retiré des 31 sorts (1 action, Kiosque 2) ; tests ajustés. Équilibrage pas relancé (choix de Mity d'origine, voir `docs/questions-ouvertes.md`).
- Sons refaits par `outils/generer-sons.py` : sinusoïdes feutrées, attaques adoucies, plus de bruit strident, volume bas. Vérifié dans le navigateur (export web, iPhone 13 et 1280 × 720) : plateau et bandeau. Appris : pour cliquer dans le site exporté avec `--dev`, neutraliser `console.error` (Firestore hors ligne ouvre LogBox par-dessus).
- Reste : écouter les sons sur téléphone, avis de Mity sur les sorts payants.

### 2026-10-05 · `claude/mobile-en-ligne-fotxzo` · page principale sans défiler sur téléphone
- Demande de GornSoup : sur téléphone comme sur PC, la page principale tient sans défiler vers le bas. Les 6 chiffres passent sur une seule rangée qui défile de côté (`enLigne` de `Tuiles` dans `BandeauStats.tsx`), et la scène du sachet peut descendre à 120 de haut (`placeTelephone` dans `index.tsx`). PC inchangé.
- Vérifié sur le site exporté en émulation téléphone (390 × 664, 360 × 640, 375 × 560, 390 × 844) : rien ne défile vers le bas, la bande des chances reste au-dessus de la barre d'onglets.
- Reste : Collection, Quêtes et Compte défilent toujours vers le bas (listes longues).

### 2026-10-05 · `claude/mobile-en-ligne-fotxzo` · site en ligne à l'échelle d'un téléphone
- Signalé par GornSoup : sur téléphone, le site publié s'affichait à la taille d'un PC (il fallait dézoomer pour ouvrir un booster). Cause : `FondEtoile` (`ImageBackground`) laissait sur le web l'image du ciel à sa taille d'origine (1440 × 900), et le navigateur du téléphone élargissait la page à 1440 de large. Corrigé par `imageStyle` à 100 % et `overflow: 'hidden'` dans `ui.tsx`.
- Vérifié avec Playwright en iPhone 13 (390 de large) sur le site exporté : page à 390 au lieu de 1440, accueil, ouverture du booster, Collection, Combat, Quêtes, Compte et écran d'invitation à la bonne taille.
- Appris : pour un test fidèle au téléphone, émuler un appareil (`devices['iPhone 13']`, `isMobile`) ; une simple fenêtre de 390 ne montre pas l'élargissement.

### 2026-10-05 · `claude/project-thread-nwnj7d` · collections remises à zéro, un booster par jour
- Demande de Mity : `src/collection/remiseAZero.ts` (`marquer()`, `lireMarquee()`), utilisé pour la collection (`lireCollectionSauvegardee()`, aussi pour la collection d'un ami dans les échanges) et la réserve de boosters (`lireBoostersSauvegardes()` : booster du jour disponible, bonus à 0). Clés de l'appareil en v2, les v1 restent ignorées ; les documents en ligne gardent leur nom, `firestore.rules` ne change pas.
- `BOOSTERS_ILLIMITES` vaut `__DEV__ && EXPO_PUBLIC_BOOSTERS_ILLIMITES === '1'`. Decks, quêtes, succès et historique gardés (les decks se refont jouables avec les cartes retrouvées).
- Vérifié dans le navigateur avec les émulateurs : appareil avec une ancienne collection et 12 bonus repart à 0 carte et 1 booster, sans ∞ en développement ; compte dont la copie en ligne est ancienne : vide, et la copie en ligne remplacée à la connexion ; booster du jour ouvert puis rechargé : 5 cartes, 0 booster.
- Reste : la remise ne compte qu'avec le site publié dans cette version (et `git pull` pour `expo start`).

### 2026-10-05 · `claude/project-thread-nwnj7d` · jeu en ligne sur invitation
- Choix de Mity : `firestore.rules` (`connecte()` = connecté et invité : adresse vérifiée dans `invites/` ou document `admins/{uid}`), collection `invites/{adresse}` ; cartes modifiées, photos et classement ne sont plus lisibles sans invitation, les retours restent ouverts. 41 nouveaux cas à l'émulateur, les 186 anciens repassés avec des comptes invités.
- `CompteProvider` monté à la racine, `<PorteInvitation>` (`src/components/PorteInvitation.tsx`) devant les cartes en ligne : écran « Accès sur invitation » sur le site publié (`ACCES_SUR_INVITATION` de `src/invitations/acces.ts`, ou `EXPO_PUBLIC_INVITATION=1`), invitation suivie en direct. Page admin `src/app/(onglets)/invites.tsx` (bouton « Gérer les invités » dans le Compte).
- Vérifié dans le navigateur avec les émulateurs : compte pas invité bloqué, admin qui invite, invitée qui entre sans recharger, retrait qui referme la porte ; site exporté bloqué, développement ouvert.
- Reste : règles à publier avant le site, premiers admins à créer dans la console (étapes de Mathis ci-dessus). Le code du site (texte des cartes) reste lisible par qui a l'adresse.

### 2026-10-05 · `claude/jeu-en-ligne-7ypw2z` · consignes pour la session de Mathis
- Demande de GornSoup : c'est Mathis qui a le compte Firebase. Section « À faire par la session Claude de Mathis » ajoutée plus haut (création du secret, règles Firestore, première publication, vérification du lien).

### 2026-10-03 · `claude/jeu-en-ligne-7ypw2z` · publication web automatique
- Demande de GornSoup : ouvrir le jeu sur son téléphone sans le PC. Workflow `firebase-hosting-merge.yml` (vérification, `npm run exporter-web`, `FirebaseExtended/action-hosting-deploy` sur le canal live), lançable aussi à la main ; sauté sans erreur tant que le secret `FIREBASE_SERVICE_ACCOUNT_MERGE_CONFLICT_TCG` manque.
- Le secret se crée depuis le PC avec `npx firebase-tools init hosting:github` (marche à suivre et réponses dans `docs/publier.md`) : rien ne peut le créer depuis le conteneur.
- Appris : https://merge-conflict-tcg.web.app répondait 404 le 2026-10-03 (jamais publié) ; `firebase.tools` est bloqué par le proxy du conteneur, les API Google non.

### 2026-10-03 · `claude/project-thread-nwnj7d` · version web prête à publier (étape 14)
- En attendant le choix de Mity : `npm run exporter-web` (site statique dans `dist/`) et `npm run publier-web` (envoi sur Firebase Hosting, https://merge-conflict-tcg.web.app), bloc `hosting` dans `firebase.json`, `.firebaserc`. Rien n'est publié : il faut que Mity se connecte (`npx firebase-tools login`), marche à suivre dans `docs/publier.md`.
- `BOOSTERS_ILLIMITES` vaut maintenant `__DEV__` : illimités avec `expo start`, comptés dans la version publiée.
- Vérifié : le site exporté se joue en entier (partie guidée jouée dessus au format téléphone), les adresses profondes (`/combat`) renvoient l'appli à l'émulateur Hosting.
- Appris : le dépôt est privé, et GitHub Pages sur un dépôt privé demande un forfait payant ; Firebase Hosting est gratuit et ses adresses sont déjà autorisées pour la connexion Google.

### 2026-10-03 · `claude/equilibrage-simulation-ig1cux` · simulations du déroulé des parties
- Demande de Mity : critiques du combat. Variantes de règles essayées dans le moteur le temps des simulations, rien de changé dans le jeu ; résultats et propositions dans `docs/questions-ouvertes.md` (section Règles).
- Appris : la partie se décide sur le plateau, la pioche se vide presque toujours et la moyenne ne bouge qu'à la fin ; la piste la plus prometteuse est « un prof licencié coûte 2 de moyenne ». En attente de Mity.

### 2026-10-02 · `claude/equilibrage-simulation-ig1cux` · sorts gratuits
- Choix de Mity : `"cout": 0` sur 31 sorts de `data/cartes/sorts.json` (pas « Moins de budget pour l'éducation » ni Kiosque) ; tests du moteur et `docs/regles.md`, `docs/effets.md` alignés. Réglage relancé : seul Fleurquin change (3 / 1, il annule les sorts, devenus plus nombreux).
- Rapport : premier joueur à 50,2 % (34,5 % avant), profs entre 48 et 53,5 %. Les sorts d'actions (+1 / −1 action) sont un peu forts (52 à 54 %), les sorts de moyenne à ±1 ou ±2 faibles (44 à 46 %) : proposition à Mity dans `docs/questions-ouvertes.md`.

### 2026-10-02 · `claude/equilibrage-simulation-ig1cux` · étape 16 (outil d'équilibrage) et vie / attaque de tous les personnages
- Demande de Mity : `npm run equilibrage` (`outils/equilibrage.ts`, compilé par `tsc` dans `.equilibrage/`, parties réparties sur les cœurs) écrit `docs/rapport-equilibrage.md` ; `--regler` mesure chaque personnage contre un deck jumeau sans lui et règle vie et attaque dans `personnages.json` (`src/equilibrage/reglage.ts`). Ordinateur de test dans `src/equilibrage/joueur.ts` : celui du jeu, plus un coup d'avance pour les effets (il bat celui du jeu 84 % du temps) ; `score` de `src/ordinateur/` exporté.
- Résultat : la plupart des profs à 3 / 2, sans effet à 4 / 2, effets qui tuent à 3 / 0, Sixteven 1 / 1, Tuffigo en arrêt 5 / 0 ; écarts au document dans `docs/questions-ouvertes.md`. Godeux ne se recopie plus sans fin (une copie d'un `copier` arrive avec son effet utilisé).
- Appris : passer sous 3 de vie coûte très cher (mort en un coup de 2) ; un point de moyenne vaut peu tant que le plateau tient ; le joueur qui commence perd 65 % du temps avec un ordinateur malin ; les sorts sont plus faibles qu'un personnage. Les parties bloquées (pioches vides, personne ne peut attaquer) sont rares mais lentes : la simulation les arrête à 600 actions.
- Reste, à décider par Mity : sorts gratuits (testé : remet sorts et premier joueur à 50 %), effet de Sixteven.

### 2026-10-02 · `claude/project-thread-nwnj7d` · étape 17 (première partie guidée)
- Choisie en attendant la réponse de Mity. `data/tutoriel.json` (validé par `src/donnees/tutoriel.ts`) : decks dans l'ordre de la pioche, vie et attaque propres (l'équilibrage ne casse pas le déroulé), moyenne de l'ordinateur à 5, 15 étapes (explication, action du joueur, coups de l'ordinateur). Deux actions payantes par tour au plus, pour tenir avec 2 ou 3 actions par tour.
- `src/tutoriel/tutoriel.ts` (testé) : `partieDuTutoriel()`, `actionsDeLEtape()` (seule l'action demandée est permise), `erreurDuTutoriel()` qui rejoue tout jusqu'à la victoire ; le jeu ne propose pas une partie guidée cassée (cartes modifiées en ligne). `useTutorielVu()` : vue ou remise à plus tard, sur l'appareil.
- `combat.tsx` : panneau « Première fois ? » puis « Revoir la partie guidée », consigne en haut sur téléphone et à la place du journal sur PC, carte à toucher en surbrillance, explications par-dessus le plateau, l'ordinateur joue ses coups écrits. Pas de quêtes ni d'historique. Joué en entier dans le navigateur, téléphone et PC.
- Reste : avis de Mity sur les textes ; le menu d'une carte cache parfois la cible tant qu'on n'a pas choisi « Attaquer » (les consignes le disent).

### 2026-10-02 · `claude/clic-droit-carte-grand-x4vikd` · clic droit pour voir une carte en grand
- Demande de GornSoup : `src/components/carte/CarteEnGrand.tsx` (fenêtre partagée, montée dans `src/app/_layout.tsx`) et `contexteCarteEnGrand.ts` (`useCarteEnGrand().montrer({ carte, rarete, legende })`). `CarteVisuelle` agrandit d'elle-même au clic droit sur le web (Collection, decks, vitrines, échanges, booster, éditeur…) ; prop `agrandissable` (fausse sur la face d'une carte du booster encore cachée).
- Combat : `CarteJeu` agrandit au clic droit (web) ou à l'appui long (téléphone), avec la vie et l'attaque du moment et les états en légende ; aucune action de jeu. La Collection utilise la même fenêtre (son zoom à elle a disparu), avec le nombre d'exemplaires.
- Appris : react-native-web transmet `onContextMenu` aux `View`, et le clic droit ne lance pas les gestes (`isPrimaryPointerDown`). Vérifié dans le navigateur (Collection, main en combat). Reste : essai de l'appui long sur téléphone.

### 2026-10-02 · `claude/project-thread-sz7ff1` · illustrations remplaçables dans Figma
- Demande de GornSoup : chaque carte du Figma a un calque « Illustration – image » (rectangle transparent, au-dessus des initiales ou de l'étoile, sous les reflets et les voiles) : dans les 7 modèles de personnages (donc les 163 cartes) et dans les 99 cartes sort (copies, calque ajouté une par une). On le sélectionne, on clique sa couleur et on choisit Image, ou on y glisse le fichier.
- Les photos de Kamp (Commune, Holographique, Full Art) et de Général Kamp (Secrète) ont été recopiées dans ce calque. Dépôt pas touché hormis ce fichier.

### 2026-10-02 · `claude/ouverture-boosters-j4lsdb` · sachet en relief
- Demande de Mity : le sachet faisait « image à plat ». `Paquet.tsx` : volume dessiné dans le SVG (dégradé de gauche à droite, ombres sous les soudures, soudures brossées, plis, liserés) et inclinaison 3D (`perspective`, `rotateX` / `rotateY`) qui se balance seule et suit la souris ou le doigt sans prendre les gestes du parent ; ombre du côté qui fuit et tache de lumière. Les lumières s'éteignent quand la bande s'arrache.
- Appris : `mixBlendMode` ne donne rien de propre ici sur le web (un arc-en-ciel en `overlay` délavait tout le sachet) ; rester sur des calques en opacité simple.
- Figma : le connecteur de cette session est le compte de Mity (place « View »), sans droit sur le fichier de GornSoup.

### 2026-10-02 · `claude/project-thread-nwnj7d` · succès et victoires en ligne sans combat
- Une partie en ligne gagnée par abandon, temps écoulé ou coup refusé compte comme une victoire (série comprise), mais plus pour « victoires parfaites » ni « victoire la plus rapide » (`surLePlateau` d'`enregistrerPartie()`, faux quand la partie rejouée n'a pas le vainqueur du document). Avant, abandonner au tour 2 débloquait « Major de promo » et « Partiel éclair » chez l'autre.

### 2026-10-02 · `claude/ouverture-boosters-j4lsdb` · ouverture des boosters plus fluide, boutons
- Demande de Mity : ouverture moins buggée et plus satisfaisante, et un bouton pour ne pas devoir glisser. Dans `OuvertureBooster.tsx` : bouton « Ouvrir le booster » sous le sachet, puis « Retourner la carte » / « Carte suivante » / « Voir mes cartes » sous la pile (`actionDePile()`). La page principale reste sans bouton (on touche le sachet).
- Bugs corrigés : geste repris par le navigateur ou le système (`onResponderTerminate` et `touch-action: none` sur le web) qui laissait la carte en plan ; carte lancée qui rétrécissait et perdait sa lueur d'un coup (soulèvement et lueur propres à chaque carte) ; carte qui sortait de l'écran en un éclair (`dureeDeLancer()`, 320 à 480 ms) ; carte en vol qui bloquait les touchers ; récapitulatif affiché deux fois avec « Passer » ; double découpe. Les cartes de la pile sont mémorisées (`memo`) pour ne pas tout redessiner à chaque carte.
- Plus satisfaisant : cartes du dessous qui dépassent et penchent, ombre qui grandit quand on soulève, éclair blanc et gerbe d'étincelles au retournement d'une rare, petites vibrations à la découpe et à chaque carte. Logique testée dans `ouverture.ts`. Reste : essai sur téléphone.

### 2026-10-02 · `claude/project-thread-nwnj7d` · textes des cartes d'après le document
- Demande de Mity : effets et descriptions ajoutés au document de conception reportés dans `data/cartes/` (textes de Kamp, Général Kamp, Staddon, Edward Torvalds, Le Sommer, Le Sommier, Baudont, Roirand, Godeux, Tuffigo en arrêt, Raut, Lalande DE, Lemonnier, Quilan ; descriptions de Tibermacine et Lelain ; effets de Semestre à l'étranger et d'Eduroam). Vie et attaque pas touchées (fil d'équilibrage).
- Six effets n'ont qu'un nom dans le document (Tibermacine, Munoz, Ndreveloarisoa, Merciol, Papa Nours, Lelain) : la carte affiche « Effet pas encore écrit. ». « Il est encore plus costaud » était lu comme la description de Papa Nours : c'est le nom de son effet, il n'a pas de description.
- Effets programmés d'après ces textes (`docs/effets.md`) : Raut au choix (`rapprocher_moyenne`), Baudont sur ses propres cartes et Kamp même salle des profs vide (`echanger` généralisé), Le Sommer sur ses cartes isolées (zone `isolees_alliees`), Le Sommier réveillé si attaqué (`endormir`), Godeux pas jouable salle des profs pleine, Reda (`voir_main` : main adverse face visible et en grand pendant le tour), Gaynolé (`seule_attaquante`), Semestre à l'étranger (`vol_de_vie`), Eduroam (`attaque_couteuse`). Roirand : premier effet permanent (`attaque_de`, `TYPES_PERMANENTS`, `estPermanent()`), son attaque est un dé à 4 faces plus ses bonus, il peut attaquer avec 0 d'attaque.
- Appris : `docs.google.com` est bloqué pour `curl` ; WebFetch passe, sur `…/export?format=txt` ou `…/mobilebasic` (tableaux gardés), mais résume : demander des citations courtes, cellule par cellule, et recouper. Le document a deux onglets (le second : règles à discuter et corrections, pas de cartes).
- Reste : Roussas (vie et attaque de chaque face), Mathis (quels profs sont des femmes), Etanyahou (texte à préciser), les six effets qui n'ont qu'un nom.

### 2026-10-02 · `claude/project-thread-nwnj7d` · onglets qui se voyaient les uns à travers les autres
- Signalé par Mity (capture) : depuis le fond transparent du style Figma, les onglets déjà ouverts se voyaient derrière l'onglet choisi sur le web. Sur le web, `react-native-screens` est désactivé : les onglets non choisis restent dans la page, juste derrière (`zIndex: -1`).
- `SceneOnglet` (`screenLayout` des `Tabs` dans `(onglets)/_layout.tsx`) les rend invisibles (`opacity: 0`, sans clics) sans les retirer, pour qu'ils gardent leur défilement. Vérifié dans le navigateur, PC et téléphone.

### 2026-10-02 · `claude/project-thread-nwnj7d` · étape 11 (parties en ligne, classement, défis entre amis)
- Choix de Mity. `src/partiesEnLigne/` : logique pure testée (`partieEnLigne.ts` : `rejouer`, `verifierCoup`, `aQuiApres`, `versionDuJeu`, `avecPseudos` ; `attente.ts` : jumelage, le plus récent prend le plus ancien), Firestore (`enLigne.ts` : `attente/{uid}`, `parties/{id}` avec `deck0`/`deck1`, `graine`, `coups`, `aQui`, `classement/{uid}`), `PartiesEnLigneProvider` (sous `EchangesProvider`). Écrans : choix « En ligne » et `PanneauEnLigne` dans `combat.tsx`, « Défier » dans `ami.tsx` ; l'historique a le mode `en_ligne`.
- `firestore.rules` : tour, coups ajoutés un par un sans réécrire les anciens, fin par le perdant ou après 5 min sans jouer, classement +30 / −20 vérifié d'après la partie (71 cas à l'émulateur, anciens tests verts). Mity doit republier les règles.
- Appris : Firestore refuse les tableaux de tableaux ; dans les règles, `liste[0:0]` lève une erreur ; l'émulateur d'authentification peut s'arrêter seul (relancer les émulateurs si « auth/network-request-failed »).
- Vérifié dans le navigateur avec deux comptes d'essai : recherche, partie complète (moyenne de départ baissée le temps de l'essai), reprise après fermeture, coup interdit refusé, abandon, temps écoulé, défi d'ami, classement et historique. Reste : essai avec deux vrais comptes, et la triche possible sans serveur (voir `docs/questions-ouvertes.md`).

### 2026-10-02 · `claude/project-thread-sz7ff1` · style Figma des pages dans le jeu
- Demande de GornSoup : le style des pages Figma est dans le jeu, PC et téléphone. Fond `assets/fond-nuit.jpg` (le décor Figma exporté puis posé sur le dégradé du cadre), Playfair Display (`expo-font`, `@expo-google-fonts/playfair-display`), `BandeauJeu` et `DonnerAvis` refaits, nouvelle `BarreOnglets` (barre personnalisée de `Tabs`), `ui.tsx` refait (`Panneau`, `TuileStat`, `Puce`, `Gemme`, `PastilleIcone`, `Bouton`, `FondEtoile`), dégradés et gemmes dans `theme.ts`.
- Accueil : `Hemicycle` supprimé, `SceneBooster` à sa place ; Collection, Quêtes et Compte restylés ; Combat : écran de départ (`Choix`, défi) et voile du plateau, rien d'autre (une autre session y travaille).
- Appris : un dégradé Figma avec `gradientTransform` `[[0,-1,1],[1,0,0]]` va du bas (arrêt 0) vers le haut ; un `boxShadow` dans une `ScrollView` horizontale est coupé sans marge verticale (`RangeeDefilante` en a une) ; `figma.com` est bloqué par le proxy, les images Figma passent par `get_screenshot` en base64.
- Reste : essai sur téléphone ; les autres écrans (decks, ami, retours, éditeur) prennent le style par les briques communes mais n'ont pas de maquette.

### 2026-10-02 · `claude/project-thread-sz7ff1` · autres pages dans Figma
- Demande de GornSoup : Collection, Combat (écran de départ et plateau), Quêtes et Compte dessinés dans Figma dans le style de la page « Accueil » (nuit étoilée, panneaux à liseré doré, tuiles, barre d'onglets), PC et téléphone, une page Figma « … (écran) » chacune. Contenu et disposition de l'appli gardés, rien d'ajouté.
- Accueil : le bouton « Ouvrir le booster » et le panneau « Ta réserve » proposés par la session du PC ont été retirés du Figma (GornSoup avait refusé le bouton le 1er octobre).

### 2026-10-02 · `claude/project-thread-sz7ff1` · sorts limités à Full Art
- Demande de GornSoup : `raretes_des_sorts` de `data/boosters.json` passe à Commune, Holographique, Full Art (Alternative et Alternative Full Art retirées) ; les boosters ne tirent donc plus de sort dans ces raretés. Dans la Collection, le filtre « Sorts » ne propose plus que ces trois raretés (`collection.tsx`). Docs `cartes.md` et `questions-ouvertes.md` alignées.
- Reste : un sort déjà obtenu en Alternative ou Alternative Full Art reste dans la sauvegarde et compte dans les chiffres, mais n'est plus affiché.

### 2026-10-02 · `main` (PC de GornSoup) · page d'accueil dans Figma
- Demande de GornSoup : la page principale (Boosters) refaite dans Figma, page « Accueil » du fichier des cartes, sans l'hémicycle et avec le soin des cartes : fond de nuit étoilée (nébuleuses, poussière, étoiles à 4 branches, reflets en diagonale), sachet du Figma sur une estrade dorée avec halo, rayons et dos de cartes en éventail, bouton « Ouvrir le booster », panneau « Ta réserve » (boosters, booster du jour, quêtes) à gauche, « Chances par carte » à droite (gemme et jauge par rareté). Deux cadres : « Accueil – Bureau » (1440 × 900) et « Accueil – Téléphone » (390 × 844, chances en bandeau qui défile).
- Composants locaux sous les écrans : « Accueil / Tuile stat », « Ligne chance », « Onglet ». Titres en Playfair Display (Georgia n'existe pas dans Figma), chiffres et textes en Inter comme les cartes.
- Dépôt pas touché hormis ce fichier. Reste : faire valider par GornSoup, puis mettre ce design dans `src/app/(onglets)/index.tsx` (retirer `Hemicycle`) si on le demande. Le bouton « Ouvrir le booster » et le panneau « Ta réserve » sont des ajouts proposés, pas encore dans le jeu.

### 2026-10-02 · `claude/project-thread-sz7ff1` · cartes sort dans le jeu
- Demande de GornSoup : le design Figma des sorts est dans le jeu. `src/components/carte/CarteSort.tsx` dessine la carte dans le repère Figma (630 de large, tout mis à l'échelle) ; `CarteVisuelle` lui passe la main quand `genre === 'sort'`, donc Collection, ouverture des boosters, combat, decks et éditeur l'ont tous. Commune, Holographique (reflet sur l'arche) et Full Art ; couleurs du type tirées de `STYLES_TYPE_SORT`, gris pour les sorts sans type. L'illustration de l'éditeur (`useIllustrationEnLigne`) ou d'`illustrations.ts` remplace l'étoile dans l'arche (ou sur toute la Full Art).
- `EFFET_A_ECRIRE` exporté par `infosCarte.ts` : un sort sans effet affiche « Effet à écrire ». La branche `sort` restée dans `CartePersonnage` ne sert plus, on peut la retirer.
- Appris : `npx expo lint` peut garder une erreur `import/no-unresolved` sur un paquet tout juste installé (`expo-blur` après `npm install`) alors que `npx eslint .` passe.

### 2026-10-02 · `claude/project-thread-nwnj7d` · illustrations depuis l'éditeur de cartes
- Demande de Mity : « Choisir une image » sous l'aperçu de l'éditeur (`src/components/editeur/ChoixIllustration.tsx`) change seulement la place de l'illustration. `expo-image-picker` (plugin dans `app.json`, sans caméra), `expo-image-manipulator` (réduite pour couvrir 540 × 756, JPEG 0,7) et `expo-image` (`contentPosition` pour le cadrage) installés avec `EXPO_OFFLINE=1`.
- Images dans Firestore (`illustrations/{id}`, texte « data:image/jpeg;base64,… », pas de Storage sur le forfait gratuit), suivies en direct par `IllustrationsProvider` (racine, après les cartes) ; `useIllustrationEnLigne(id)` dans `Illustration` de `CarteVisuelle.tsx` passe avant `illustrations.ts`. `ApercuIllustration` montre l'image pas encore enregistrée.
- Règles : `illustrations` lisible par tous, écrite par les admins (11 cas de plus testés à l'émulateur). Vérifié dans le navigateur : image choisie, cadrage, Full Art, enregistrement, image visible dans la Collection d'un autre joueur. Reste : essai sur téléphone (choix de photo), pas de copie des images sur l'appareil.

### 2026-10-02 · `claude/project-thread-sk0kl2` · chances des raretés
- Demande de GornSoup : `data/boosters.json` seulement. Full Art 10 → 5 %, Alternative 10 → 5 %, Alternative Full Art 4,5 → 2 % (dernière carte 16 → 8, 15 → 7, 8 → 4) ; Commune 50 → 62,5 % (dernière carte 40 → 60) pour garder 100 %.
- La page principale lit ces chiffres (`chancesAffichees()`), rien à changer dans le code. Une Full Art ou mieux sort maintenant dans un booster sur deux environ (4 sur 5 avant).

### 2026-10-02 · `claude/project-thread-nwnj7d` · éditeur de cartes pour les admins
- Demande de Mity : page `src/app/(onglets)/editeur.tsx` (onglet caché, bouton « Modifier les cartes » dans le Compte pour les admins). Liste des personnages et des sorts, formulaire avec aperçu dans chaque rareté (`src/components/editeur/`), effet programmé choisi par type avec ses champs (`FORMES` de `effets.ts`, maintenant exporté ; listes d'effets en JSON).
- Cartes en ligne : documents `cartes/{id}` (carte en JSON dans `contenu`), lus au lancement par `CartesEnLigneProvider` (racine, 2,5 s au plus pendant l'écran d'accueil, sinon copie de l'appareil) puis appliqués par `utiliserModifs()` ; `(onglets)/_layout.tsx` attend `pret`. Une modification pendant que le jeu est ouvert compte au lancement suivant (bouton « Relancer le jeu » dans l'éditeur).
- `infosCarte(id, d)` et `raretesDeCarte(id, d)` acceptent d'autres données (aperçu). Logique pure testée : `avecModifs()` et `src/cartesEnLigne/edition.ts` (toutes les cartes du jeu font l'aller-retour formulaire → carte sans changer).
- `firestore.rules` : `cartes` lisible par tous, écrite par les admins seulement (17 cas testés à l'émulateur). Vérifié dans le navigateur avec les émulateurs : Kamp modifié, valeur refusée, nouveau personnage avec effet, sort modifié, retour à la version du jeu, joueur sans compte qui reçoit la nouvelle carte. Reste : republier les règles ; les cartes en ligne ne vont ni dans `data/` ni dans Figma.

### 2026-10-02 · `claude/project-thread-sz7ff1` · cartes sort dans Figma
- Demande de GornSoup : design des sorts proposé sur la page Figma « Sorts (proposition) » (3 exemples par version), retouché (médaillon de catégorie retiré), puis décliné sur la page « Sorts » : 33 sorts en Commune, Holographique et Full Art d'après `data/cartes/sorts.json` (numéros 051/83 à 083/83). Dépôt pas touché hormis ce fichier.
- Les 3 sorts sans type (Semestre à l'étranger, Eduroam, Kiosque) sont en gris avec « ? » ; ceux sans effet affichent « Effet à écrire ».
- Les cartes sont des copies, pas des instances : si `sorts.json` change, il faut les regénérer. Reste : mettre ce design dans le jeu (`CarteVisuelle`, branche `sort`) si GornSoup le demande.

### 2026-10-02 · `claude/project-thread-nwnj7d` · étape 19 (retours des joueurs)
- Bouton 💬 « Donner mon avis » à droite de `BandeauJeu` (donc sur tous les onglets, combat compris) : `src/components/DonnerAvis.tsx`, fenêtre bug / idée / autre. Partent avec : `usePathname()`, version (`expo-constants`), appareil (`decrireAppareil()`), uid et pseudo si connecté. Envoi possible sans compte (les téléphones ne peuvent pas encore se connecter).
- `src/retours/` : logique pure testée (`retours.ts`), Firestore (`enLigne.ts`, documents `retours/{id}`), `useEstAdmin()`. Admins = documents `admins/{uid}` créés à la main dans la console ; page `src/app/(onglets)/retours.tsx` (onglet caché, bouton dans le Compte pour les admins) : non lus / tous, marquer lu, supprimer.
- `firestore.rules` : `retours` et `admins`, 28 cas testés à l'émulateur (anciens tests toujours verts). Mity doit republier les règles et créer son document admin (marche à suivre dans `src/enLigne/README.md`).
- Appris : `Platform.constants` est `undefined` sur le web. Vérifié dans le navigateur avec les émulateurs : envoi sans compte, envoi connecté, lecture et « marquer lu » par un admin.

### 2026-10-01 · `claude/project-thread-xblo4z` · journal à gauche du plateau, ordinateur plus lent
- Demande de GornSoup : `Disposition.journal` (PC seulement, entre les deux en-têtes ; `null` sur téléphone, où la dernière ligne reste dans la barre du tour), composant `src/components/combat/Journal.tsx` (messages qui apparaissent l'un après l'autre à partir de `scene.journalAvant`, fondu en haut).
- `DELAI_ORDINATEUR` 1400, `DELAI_ACTION` 1200, `DELAI_APRES_COUP` 1700 dans `combat.tsx`.

### 2026-10-01 · `claude/project-thread-xblo4z` · trajets vers la main et la défausse, plein écran, noms entiers
- Demande de GornSoup : `Scene` a `piochees` et `jetees` (`evenementsVisuels`, testé) ; `Trajet` d'`Animations.tsx` fait voler une carte d'un rectangle à l'autre (pioche → main, plateau ou main → défausse) et reste à l'arrivée jusqu'à la fin de la scène, la carte de la main ou de la défausse étant cachée pendant ce temps. `Disparition` a disparu.
- Barre d'onglets cachée pendant une partie : `PleinEcranProvider` (dans `(onglets)/_layout.tsx`, autour d'`Onglets`), `useDemanderPleinEcran(partie !== null)` dans `combat.tsx`.
- Noms des cartes : `tailleNom(nom, place, echelle)` calcule la taille d'après la place réelle (badges, bandeau BONUS / MALUS des sorts) sans taille minimale ; c'était le minimum de 8 qui coupait les noms sur les petites cartes.

### 2026-10-01 · `claude/project-thread-xblo4z` · pioche en pile, défausse, actions hors du cadre
- Demande de GornSoup : `Camp` a `pioche`, `defausse` (taille d'une carte) et `compteurACote` dans `disposition.ts`. PC : colonne de droite (pioche à hauteur de la salle des profs, défausse à hauteur de la salle de classe). Téléphone : quatre colonnes de 5 cartes de même taille, la défausse et la pioche sous les 3 places de la salle de classe.
- La pioche est une pile de dos décalés (épaisseur selon le nombre), compteur à côté sur PC et sur la pile sur téléphone ; la défausse montre les 3 dernières cartes de `licenciement`, face visible, avec leur vie et attaque de base. Compteur d'actions au-dessus du cadre de l'en-tête (`HAUTEUR_ENTETE` 62).

### 2026-10-01 · `claude/project-thread-xblo4z` · actions dans l'en-tête, pioches sur le plateau
- Demande de GornSoup : les points et « N actions » passent de la barre du tour à l'en-tête du joueur actif, au-dessus de sa barre de moyenne (`HAUTEUR_ENTETE` 50).
- `Camp.pioche` dans `disposition.ts` (la `pioche` globale à gauche de la main a disparu) : miroir de l'en-tête à droite sur PC ; sur téléphone, sous la salle de classe (la colonne des profs garde toute la hauteur). La pioche adverse y est aussi, à la place de « Pioche N » près de sa main. Testé dans `disposition-test.ts`.

### 2026-10-01 · `claude/project-thread-xblo4z` · plus de « essai », nombre d'actions
- Demande de GornSoup : la prop `essai` de `CarteJeu` a disparu (les valeurs `partie_essai` restent appliquées, seul l'affichage change) ; « N actions » à côté des points dans la barre du tour.

### 2026-10-01 · `claude/project-thread-xblo4z` · plateau sur PC, cartes de la Collection en combat
- Demande de GornSoup : `disposer()` a deux sens (`sens: 'cote'` sur un écran en hauteur, `'face'` en largeur : adversaire en haut, soi en bas, salles des profs sur une ligne de 5) ; camps renommés `soi` / `adverse`. Sur PC, la main adverse est dans la bande de la barre du tour et la main dépasse plus du bas, pour agrandir les cartes.
- `CarteJeu` dessine la carte de la Collection (`CarteVisuelle` + `CarteInclinable`, rareté de `plusHauteRarete` pour ses cartes, de base pour l'adversaire) ; `FORMAT_CARTE_JEU` = format de la Collection (1,4). Sous 80 de large, pastille « ⚔ ♥ ». `Elan` prend une `Direction` (haut, bas, gauche, droite).
- Reste : sur un PC de 720 de haut, les cartes font environ 75 de large (sans en-tête) ; à partir de 900 de haut, elles dépassent 100.

### 2026-10-01 · `claude/project-thread-xblo4z` · plateau de combat sans défilement
- Demande de GornSoup : `combat.tsx` refait. Tout est placé à la main d'après `disposer()` de `src/components/combat/disposition.ts` (testé : rien ne dépasse ni ne se chevauche en téléphone comme en PC) ; `eventail()` pour les mains, `rangerSalleDesProfs()` garde chaque carte à la place où on l'a posée (côté écran seulement, le moteur garde une liste).
- Moteur : `places_salle_des_profs: 5` dans `data/regles.json` ; `poser` refusé quand la salle est pleine, l'effet `copier` n'ajoute rien (testé). Les fixtures `Regles` des tests ont le nouveau champ.
- Sélection : `gestes.ts` (Se déplacer, Attaquer, Jouer l'effet, testé), `MenuCarte.tsx`, `PoseAnimee.tsx` (sortie de la main, carte en grand, arrivée) ; `Elan` s'élance maintenant de côté (`versLaDroite`). Les boutons « Piocher », « Annuler », le journal complet et l'en-tête de l'onglet ont disparu (on touche la pioche ; la dernière ligne du journal est dans la barre du tour).
- Appris : Playwright fait défiler les conteneurs `overflow: hidden` pour cliquer une carte de la main (fausse capture décalée) ; dans le conteneur, `pkill -f "[e]xpo start"` évite de tuer son propre shell.
- Reste : essai sur téléphone (taille des cartes, gestes), le menu par défaut peut cacher une place de la salle de classe (choisir le geste le range).

### 2026-10-01 · `claude/project-thread-7ocpr2` · page principale plus sérieuse
- Demande de GornSoup : « plus sérieux et moins simple ». `Rayons`, `Etincelles` et `Amphi` retirés ; `Hemicycle` (sièges colorés selon les chances des raretés, comme une répartition des groupes), estrade sous le sachet, doubles filets, chances en registre.
- `TuileStat` : intitulé en petites capitales au-dessus du chiffre, filet en haut, plus de dégradé ni de lueur ; `Bouton` : angles plus droits, ombre au lieu de lueur. Bandeau du jeu sans lueur, double filet doré.
- Reste : sur un téléphone haut (390 × 800), l'hémicycle est surtout caché par le sachet ; il se voit bien sur les écrans plus courts et sur PC.

### 2026-10-01 · `claude/project-thread-7ocpr2` · page principale avec plus de personnalité
- Demande de GornSoup : page principale moins sobre, ambiance d'assemblée comme Hémicycle. Décor dans `src/components/accueil/` (`Amphi` gradins en arcs sous un projecteur, `Rayons` qui tournent, `Etincelles`), ligne d'ornement, appel « Touche le sachet » en grand, puces de chances avec tranche de couleur et jauge (mode `compact` sous 560 px de haut).
- `ui.tsx` : `TuileStat` avec `icone`, dégradé et reflet ; `Bouton` avec reflet et lueur. Bandeau du jeu plus grand (« Conflict » en or), icône d'onglet active dorée. Détails dans `docs/graphisme.md`.
- L'animation d'ouverture n'a pas été touchée : elle revient à un autre fil (`OuvertureBooster.tsx`).

### 2026-10-01 · `claude/project-thread-7ocpr2` · version téléphone de Boosters, Collection, Quêtes, Compte
- Demande de GornSoup : « Mode test », Gratuits et Bonus retirés de la page principale ; Combat pas touché.
- `ui.tsx` : `Titre` à 24, `Bouton petit`, `RangeeDefilante` (une ligne qui défile de côté, jusqu'aux bords). Collection : en-tête compact, filtres en rangées, 3 cartes par ligne. Quêtes : encadré « Tout récupérer » sur une ligne, boutons de type en rangée, plus de titre de section. Compte : profil en premier, connexion compacte.

### 2026-10-01 · `claude/project-thread-7ocpr2` · page principale sans défilement, bandeau du jeu
- Demande de GornSoup : `BandeauJeu` (logo `assets/splash-icon.png` et titre) en haut de tous les onglets, monté dans `(onglets)/_layout.tsx` ; il gère l'encoche, les écrans reçoivent `top: 0` par `SafeAreaInsetsContext`.
- Page principale sans défilement : `EcranDefilant remplir`, 6 tuiles (`StatsPrincipales`), sachet dimensionné sur la hauteur restante (`onLayout`). Les 6 autres chiffres vont dans le Compte (`StatsDuJoueur`).
- Collection : cartes non découvertes floues (`expo-blur` installé, filtre `blur` sur Android). Quêtes : boutons par type en haut, une section à la fois.

### 2026-10-01 · `claude/project-thread-7ocpr2` · style Hémicycle, catalogue, decks, pastilles
- Demande de GornSoup (capture d'Hémicycle en modèle) : `ui.tsx` refait (`Titre` et `SousTitre` en police à empattements `polices.titre`, `Surtitre`, `TuileStat`, panneaux aux bords fins `couleurs.bord`), barre d'onglets flottante dans `(onglets)/_layout.tsx`.
- Boosters : `BandeauStats` en haut (12 chiffres), sachet plus grand avec la colonne des chances à côté, bouton « Ouvrir un booster » retiré (on touche le sachet). Quêtes : « Tout récupérer » (`reclamerTout` de `progression.ts` et `useQuetes()`).
- Collection = ancien catalogue (`cartes.tsx` supprimé) avec exemplaires par rareté, cartes absentes en retrait, « Nouvelle » ; Decks : bouton + rond, recherche par nom (`chercherCartes`), limite `exemplairesPermis`.
- Pastilles : `src/notifications/` (`NotificationsProvider` sous `EchangesProvider`, `useNotifications()`), ce qui est vu est gardé dans `merge-conflict/vus/v1` ; rien n'est marqué nouveau avant la première visite de la Collection ou du Compte avec cette version.
- Reste : essai sur téléphone ; sur un téléphone de 390 px le sachet garde à peu près sa taille (la colonne des chances prend la place), il grandit sur les écrans plus larges.

### 2026-10-01 · `claude/project-thread-u925dn` · vignettes de la Collection et holo
- Demande de GornSoup : la grille de la Collection montre la carte complète (nom, badges, illustration, effet, pied) comme le zoom et le catalogue ; la prop `miniature` n'y est plus utilisée (elle reste pour Vitrine, Decks, Échanges).
- Holographique : reflet étendu à toute la carte, puis remis sur l'illustration seulement à la demande de GornSoup (composant `Holo` de `CarteVisuelle.tsx`). L'irisation au survol de `CarteInclinable` couvre toujours toute la carte.
- Appris : dans le conteneur, `pkill -f "expo start"` tue aussi le shell qui le lance (sa ligne de commande contient le motif) ; relancer Metro depuis un petit script.

### 2026-10-01 · `claude/project-thread-c6wd3e` · ouverture des boosters plus fluide
- Demande de GornSoup : animation d'ouverture « plus fluide et naturelle ». `OuvertureBooster.tsx` : valeurs animées par carte (fini le saut de la carte du dessus remise au centre avant de disparaître), cartes du dessous visibles face visible et qui remontent avec un ressort, carte lancée avec l'élan du doigt (vitesse lissée), carte soulevée au toucher, retournement 3D (`rotateY`), sortie du sachet en étapes qui se chevauchent, bande qui se soulève pendant la découpe, sachet qui flotte, récapitulatif en cascade.
- `useNativeDriver` sur téléphone pour tout ce qui est transformation ou opacité ; le trait de découpe (`left`/`width`) reste sur le fil JavaScript, dans un calque à part.
- Appris : dans le conteneur, Metro ne recharge pas les fichiers modifiés, il faut relancer `expo start --clear` (et `pkill -f "expo start"` tue aussi le shell qui le lance).

### 2026-10-01 · `claude/project-thread-c6wd3e` · ouverture des boosters façon TCG Pocket
- Demande de GornSoup : l'ouverture reprend le déroulé de Pokémon TCG Pocket (avec nos visuels, aucun élément de Pokémon). Plein écran dans `src/components/booster/OuvertureBooster.tsx` (monté seulement pendant une ouverture) : découpe du sachet au doigt le long de « Ouvrir ici », cartes qui sortent par le haut, pile qu'on chasse d'un glissement, cartes Full Art et plus face cachée à retourner, récapitulatif 3 + 2 avec « Nouvelle ».
- Logique pure testée dans `src/boosters/ouverture.ts` (`ordreDeRevelation`, `arriveCachee`, `cartesNouvelles`, `avancerDecoupe`). Le booster n'est consommé qu'une fois le sachet découpé (fermer avant ne coûte rien).
- Appris : le lint (React Compiler) refuse `PanResponder.create` dans le rendu quand il lit des refs ; les gestes passent par les props `onResponder*` de `View`, qui marchent aussi à la souris sur le web.
- Reste : essai sur téléphone (sensation du glissement, vibrations).

### 2026-10-01 · `claude/project-thread-sz7ff1` · design Figma dans le jeu
- Cartes redessinées d'après les modèles Figma : `StyleRarete` refait (cadre, fond, liseré, badges, cœur, irisation, voiles, décor, halo), décors SVG dans `decor.tsx` (formes, nuit étoilée, nébuleuses, éclats, reflets en diagonale), cotes de `gabarit.ts` alignées sur Figma. Légendaire dans son style prismatique.
- `CarteInclinable` (Collection, catalogue et leurs zooms) : inclinaison, reflet qui suit le pointeur, irisation sur les raretés brillantes ; `inclinaison()` testée. Dans le zoom, toucher la carte ne ferme plus la fenêtre.
- Booster `Paquet.tsx` refait comme « Booster – Face avant » du Figma (la prop `vedette` a disparu).
- Appris : dans le conteneur, Metro ne voit pas les fichiers modifiés ; relancer `expo start --clear` pour essayer. Reste : vraies illustrations (les photos de Kamp ne sont que dans Figma), dos de carte pas encore dans Figma.

### 2026-10-01 · `claude/project-thread-sz7ff1` · Légendaire et retouches Figma
- Secrète + renommée Légendaire partout (`data/`, `theme.ts`, `RARETES_SECRETES`, `RARETES_CACHEES`, tests, docs) ; ancien nom relu par `nomDeRarete()` dans `lireCollection`, `lireProfil`, échanges et profils d'amis (testé).
- Figma : modèles Secrète et Légendaire redessinés (cadre irisé, fond étoilé, éclats, halo), effet holo ajouté aux Alternative Full Art, voiles sombres des Full Art allégés, photos de Kamp et Général Kamp remises sur leurs cartes.

### 2026-10-01 · `claude/project-thread-sz7ff1` · cartes dans Figma
- Fichier Figma de GornSoup complété (via le connecteur Figma, dépôt pas touché hormis ce fichier) : 163 versions des 50 personnages d'après `raretes` de `data/cartes/personnages.json`, sans illustrations (initiales à la place).
- Modèles tirés des cartes déjà faites (Kamp, Général Kamp) ; Secrète et Secrète + dérivées de Full Art Alternative avec le reflet holo. Page 1 d'origine gardée telle quelle.
- Les cartes sont des instances : si `personnages.json` change, il faut regénérer les textes (le connecteur ne lit un fichier que par son lien).

### 2026-10-01 · `claude/project-thread-5k9rlq` · secrètes cachées
- Demande de GornSoup : le catalogue (`cartes.tsx`) n'affiche une carte Secrète ou Secrète + qu'une fois obtenue ; l'onglet Boosters n'affiche pas Secrète +, ses chances sont comptées avec Secrète (`chancesAffichees()` et `RARETES_CACHEES` de `src/donnees/`).
- Merciol n'a pas d'effet, juste des stats plus hautes (à saisir après les tests d'équilibre) ; description « Lemaître au masculin. ».

### 2026-10-01 · `claude/project-thread-5k9rlq` · personnages du document du 1er octobre
- `data/cartes/personnages.json` aligné sur le nouveau document (noms, descriptions, effets, raretés) ; stats et sorts pas touchés. Kamp Eclipse retiré ; Roussas, Reda et Lalande DE ajoutés ; Paf Godin devient Godeux et Hétéroouieau Gaynolé (ids `paf-godin` et `heteroouieau` gardés pour les collections).
- `secrete` remplacé par `raretes` (validé, et vérifié contre `data/boosters.json`) ; nouvelle rareté Secrète + (0,1 % pris sur Secrète, provisoire) avec son style dans `theme.ts`. Le tirage choisit la rareté puis une carte qui existe dans cette rareté ; le catalogue (`cartes.tsx`) n'affiche que les cartes de la rareté choisie.
- Nouveaux effets programmés : `degats_de` et `chaque_tour` (Roirand), `effet_du_deck` (T-shirt de Roirand), `fixer_stats` (Sixteven), cible `carte_adverse_au_hasard` (Raut en CDI), Lalande DE avec `actions`. Pas programmés : Roussas, Reda, Mathis, Etanyahou, Gaynolé, et la moitié « retirer les bonus adverses » du Maire de ScrumCity (voir `docs/effets.md`).
- Reste : stats du document (Merciol 6, Papa Nours 8, Roirand « 0 ») après les tests d'équilibre ; une collection qui contient `kamp-eclipse` garde la carte mais elle n'est plus affichée.

### 2026-09-30 · `claude/project-thread-nwnj7d` · étapes 26 et 27 (animations de combat, écran d'accueil)
- `evenementsVisuels(avant, apres, action)` de `src/components/combat/scene.ts` (testé) dit ce qu'une action change à l'écran : attaquant, vies et moyennes qui bougent, cartes licenciées avec leur place ; `retourDAction()` en tire le son et la vibration.
- `src/components/combat/Animations.tsx` : élan de l'attaquant, secousse et éclat rouge, chiffres qui s'envolent, moyenne qui tremble et barre qui glisse, carte licenciée qui s'efface à sa place. Dans `combat.tsx`, toute action passe par `appliquer()` ; l'ordinateur calcule son tour puis le rejoue action par action (`fileOrdinateur`).
- Écran d'accueil : `expo-splash-screen` réglé dans `app.json` (fond `#160920`), relayé par `src/components/EcranAccueil.tsx` monté dans `src/app/_layout.tsx`. Logo et icônes provisoires fabriqués par `outils/generer-logo.mjs` (Playwright).
- Vérifié dans le navigateur (partie complète contre l'ordinateur, écran d'accueil). Reste : essai sur téléphone (vibrations, écran de démarrage natif), vrai logo si Mity en a un.

### 2026-09-30 · `claude/project-thread-nwnj7d` · étape 25 (sons et vibrations)
- `expo-audio`, `expo-haptics` (et `expo-splash-screen` pour l'étape 27) installés avec `EXPO_OFFLINE=1 npx expo install` ; `docs.expo.dev` est bloqué dans le conteneur, les API ont été lues dans `node_modules/*/build/*.d.ts`.
- `src/sons/` : `jouerSon(nom)` et `vibrer(force)` utilisables partout, `retourDeCarte(rarete, raretes)` (plus la carte est rare, plus le son et la vibration sont marqués, testé), réglages de l'appareil (`ReglagesProvider`, tout en haut de `(onglets)/_layout.tsx`, interrupteurs dans le Compte).
- Sons provisoires `assets/sons/*.wav` fabriqués par `outils/generer-sons.py` (synthèse, pas de fichier extérieur). Vérifié dans le navigateur : déchirure puis un son par carte retournée ; les vibrations ne marchent que sur téléphone.

### 2026-09-30 · `claude/project-thread-nwnj7d` · étape 24 (garantie de rareté)
- `garantie` dans `data/boosters.json` (`rarete_min`, `tous_les`, validée) ; `tirerBooster(cartes, config, aleatoire, garanti)` tire alors la dernière carte parmi la rareté garantie et les plus rares, avec leurs proportions habituelles. `contientRareteGarantie()` et `prochainBoosterGaranti()` dans `tirage.ts`.
- Compteur `sansRare` dans `BoostersDuJour` (sauvegardé avec les boosters), `noterBooster()` et `garanti` dans `useBoosters()`. L'onglet Boosters dit dans combien de boosters au plus arrive la garantie.
- Réglé sur Alternative Full Art (Full Art sort déjà 4 fois sur 5). Testé sur 20 000 boosters ; vérifié dans le navigateur avec un compteur à 9.

### 2026-09-30 · `claude/project-thread-nwnj7d` · étape 23 (succès)
- Succès décrits dans `data/succes.json` (validés par `src/donnees/succes.ts`, 13 types de condition). Logique pure dans `src/succes/succes.ts` (`avancee`, `aDebloquer`, `debloquer`), chiffres rassemblés par `useStatistiquesSucces()`.
- `SuccesProvider` (au-dessus d'`AmisProvider`) garde les succès débloqués ; `<SuccesAutomatiques />` (dans `Onglets` de `_layout.tsx`) les débloque et affiche une bannière. L'historique compte aussi les victoires sans perte de moyenne et la victoire la plus rapide.
- Compte : section Succès avec avancée ; page d'un ami : ses succès (publiés dans le profil public). Vérifié dans le navigateur : bannière, sauvegarde, pas de nouvelle bannière après rechargement.

### 2026-09-30 · `claude/project-thread-nwnj7d` · étapes 21 et 22 (défi du jour, historique des combats)
- Défi du jour dans `src/defi/` : graine tirée de la date (`graineDuJour`), variante et decks imposés tirés de `data/defi.json` (validé par `src/donnees/defi.ts`), partie identique pour tous (`partieDuDefi`). `useDefi()` : défi, série de jours gagnés, `victoire(jour)` qui donne les boosters bonus une fois par jour. Panneau en haut de l'onglet Combat.
- Historique dans `src/historique/` : `enregistrerPartie` (20 dernières parties, victoires, défaites, séries, cartes jouées par partie), `useHistorique()`. Section Combats dans le Compte ; victoires et meilleure série publiées dans le profil public (page d'un ami).
- `useEtatSauvegarde()` (`src/enLigne/`) : état sauvegardé sur l'appareil et en ligne en une ligne, pour les prochaines sauvegardes (succès…). Les règles Firestore acceptent maintenant tout nom de sauvegarde en minuscules.
- Vérifié dans le navigateur : défi lancé, défaite enregistrée et affichée dans le Compte. Une victoire au défi n'a pas été jouée en vrai (la logique est testée).

### 2026-09-30 · `claude/project-thread-nwnj7d` · étape 20 (échanges entre amis)
- `src/echanges/` : un échange est un document `echanges/{id}` (`de`, `a`, `donne`, `demande`, `statut`). La carte proposée quitte la collection tout de suite ; l'ami accepte (il donne sa carte et reçoit l'autre) ou refuse ; l'appareil de celui qui propose termine l'échange dans une transaction, pour qu'un seul de ses appareils reçoive la carte. Logique pure testée dans `echanges.ts`.
- `useCollection()` donne maintenant `aJour` (collection comparée à la copie en ligne) et `modifier()` ; `retirerCarte()` dans `collection.ts`. Les amis peuvent lire la collection en ligne d'un joueur (`firestore.rules`, 35 nouveaux cas testés à l'émulateur) ; Mity doit republier les règles.
- Écrans : « Proposer un échange » sur la page d'un ami (sa carte, puis la sienne, puis vérification), échanges en cours dans le Compte, badge sur l'onglet Compte (demandes d'amis et échanges reçus).
- Mode émulateurs (`EXPO_PUBLIC_EMULATEURS=1`, `firebase.json`) : échange accepté, annulé et refusé essayés avec deux comptes d'essai dans le navigateur.

### 2026-09-30 · `claude/project-thread-nwnj7d` · livre des étapes (suite)
- Ajouté les étapes 20 à 27 retenues par Mity : échanges entre amis, défi du jour, historique de combat, succès, garantie de rareté, sons et vibrations, animations de combat, écran d'accueil.

### 2026-09-30 · `claude/project-thread-nwnj7d` · livre des étapes
- Ajouté les étapes 16 (outil d'équilibrage : parties ordinateur contre ordinateur et rapport par carte), 17 (première partie guidée), 18 (recyclage des cartes en points pour acheter des boosters, précisé par Mity) et 19 (retours des joueurs), retenues par Mity.

### 2026-09-30 · `claude/project-thread-tys06y` · étape 15 (peaufinage : Collection, Decks, Quêtes)
- Collection : barre de progression, pastilles par rareté, sections avec symbole, état vide avec pile de cartes ; bouton « Catalogue » vers l'écran Cartes.
- Decks : aperçu en éventail dans la liste, éditeur en grille de cartes (plus haute rareté possédée, via `plusHauteRarete()` de `src/collection/collection.ts`, testée).
- Quêtes : en-têtes de section avec icône et rythme, encadré des récompenses à récupérer, quêtes finies atténuées.
- Chantier graphique libéré dans le tableau. Reste : Compte (étape 13) et Combat laissés à leurs sessions, illustrations des profs, maquette Figma si Mity en fournit une (ajuster `gabarit.ts`).

### 2026-09-30 · `claude/project-thread-tys06y` · étape 15 (peaufinage : cartes et boosters)
- Cartes redessinées : cotes dans `src/components/carte/gabarit.ts` (maquette 260 × 364, à ajuster là si une maquette Figma arrive), illustration de hauteur fixe, noms longs sur deux lignes, symbole de rareté au pied, filigrane dans le bloc effet.
- Sorts distincts : icône de catégorie à la place de l'attaque, bandeau BONUS / MALUS / AU CHOIX, illustration bleu nuit. `infosCarte()` donne `categorie`, `typeSort` et `secrete`.
- Place réservée aux illustrations (silhouette et initiales) ; une image se branche dans `src/components/carte/illustrations.ts`.
- Nouvel écran Cartes (`cartes.tsx`, onglet caché, bouton dans Collection) : les 81 cartes par rareté. Booster retravaillé (sachet, compteurs, chances par rareté, rayons sur les cartes rares).
- Reste : peaufiner Quêtes, Decks et Collection ; Compte et Combat laissés aux autres sessions.

### 2026-09-30 · `claude/project-thread-nwnj7d` · étape 13 (amis et photo)
- Photo de profil : `avatar` dans le profil (`initiale`, `google` ou `carte` = un prof possédé), composant `src/components/Avatar.tsx`, choix en touchant la photo dans l'onglet Compte. Pas d'envoi de photo : Firebase Storage demande le forfait Blaze.
- Amis dans `src/amis/` : code ami de 6 caractères (`codes/{code}`), profil public publié à chaque changement (`profils/{uid}`), demandes et amis (`joueurs/{uid}/demandes`, `joueurs/{uid}/amis`). `AmisProvider` sous `ProfilProvider` ; page d'un ami `src/app/(onglets)/ami.tsx` (onglet caché) avec sa vitrine (`src/components/Vitrine.tsx`).
- `firestore.rules` complété et testé avec l'émulateur Firestore (21 cas) ; Mity doit republier les règles. Connexion à deux comptes pas testée en vrai (Google bloqué dans le conteneur).
- Reste : défi entre amis (étape 11), personnalisation du plateau, système de retours des joueurs demandé par Mity.

### 2026-09-30 · `claude/project-thread-43wxbf` · étape 15 (écran Combat)
- Écran Combat habillé : plateau en miroir, cartes de partie redessinées (`src/components/combat/CarteJeu.tsx`), moyennes en barres, écran d'accueil, de passage et de fin dans le thème ; en-tête de l'onglet retiré.
- Demande de Mity : on vise en touchant la carte (ou la moyenne, ou une place libre) au lieu de boutons ; tri des actions par cible dans `src/components/combat/cibles.ts` (testé). Les réactions de l'étape 4 gardent leurs boutons.
- Intégré la fin de l'étape 4 (réactions, `joueurQuiJoue`) sans toucher `src/combat/`.
- Reste : animations d'attaque, photos des profs.

### 2026-09-30 · `claude/project-thread-nwnj7d` · étape 10 (début)
- Firebase (`firebase` 12) : `src/enLigne/` avec `CompteProvider` (au-dessus des autres fournisseurs dans `(onglets)/_layout.tsx`) et `useSauvegardeEnLigne()`, branché dans les 5 fournisseurs (collection, decks, profil, quêtes, boosters). Document `joueurs/{uid}/sauvegardes/{nom}`, contenu en JSON.
- Première connexion : l'appareil part en ligne ; sinon la copie en ligne remplace celle de l'appareil ; ensuite synchronisation en direct (`onSnapshot`). Règles pures dans `synchro.ts`, testées.
- Onglet Compte : bouton « Se connecter avec Google » (web seulement, fenêtre Google). Pas pu tester la connexion dans le conteneur (Google bloqué pour le navigateur) : à vérifier par Mity.
- Reste : publier `firestore.rules`, connexion Google sur téléphone (étape 14, identifiants Android et iOS), amis et photo (étape 13).

### 2026-09-30 · `claude/project-thread-nwnj7d` · étape 4 (fin : réactions)
- Réactions dans le moteur : un effet ou un sort adverse attend (`partie.reaction`) si l'adversaire a une réaction utile ; il répond par `reagir` ou `laisser_passer`. `joueurQuiJoue(partie)` dit qui doit jouer (le joueur actif, ou celui qui réagit).
- Nouveaux types d'effet : `annuler_effet` (Fleurquin), `attenuer` (Godin corrige l'évaluation), `condamner_lanceur` (Général Kamp), `choix` (Barème révisé, `action.option`). Interprétations dans `docs/effets.md`.
- L'ordinateur réagit toujours quand il peut ; son tour s'arrête quand c'est au joueur de réagir. Écran Combat : encadré « Tu peux réagir », écran caché à deux. Vérifié dans le navigateur (réaction avec Général Kamp).
- Reste pour l'étape 4 : C'est trivial, Etanyahou, Semestre à l'étranger, Eduroam (textes à écrire par Mity).

### 2026-09-30 · `claude/project-thread-43wxbf` · étape 15 (suite)
- Dos de carte (`DosDeCarte`) d'après le visuel de Mity, cartes plus travaillées (dégradés, cœur SVG, reflets), dessins dans `src/components/carte/dessins.tsx` avec `react-native-svg`.
- Sachet de booster `Paquet` et ouverture en trois temps dans l'onglet Boosters : déchirure, cartes retournées une par une (halo pour les rares), récapitulatif.
- Boosters illimités pour les tests : `BOOSTERS_ILLIMITES` dans `src/boosters/modeTest.ts`, à repasser à `false` avant l'étape 14 (noté dans le livre).
- Reste : photos des profs, habillage de l'écran Combat avec ces composants.

### 2026-09-30 · `claude/project-thread-upi5j2` · étape 5 (et fin des étapes 6, 9, 12)
- Onglet Combat jouable : « Partir en partiel » contre l'ordinateur ou à deux sur l'appareil (écran qui se cache au changement de joueur), plateau, main, moyennes, actions restantes, journal, écran de fin. On touche une de ses cartes pour voir ses actions permises (`actionsPossibles`, textes dans `src/combat/libelles.ts`).
- Joueur 1 prend le deck choisi (`useDecks().choisi`) s'il est valide, sinon un deck tiré au hasard (`deckAuHasard`). Fin de partie : `signaler` `jouer_combats`, et `gagner_combats` sur une victoire contre l'ordinateur.
- Valeurs d'essai `partie_essai` dans `data/regles.json` (validées) pour les 47 personnages sans stats ; l'écran Decks les accepte aussi. Vérifié dans le navigateur : parties complètes contre l'ordinateur et à deux, quête « Jouer des combats » à 1/5.
- Reste pour valider l'étape 5 : essai sur téléphone (Expo Go) et vraies stats des personnages. Ensuite : étape 10 (comptes en ligne) ou effets non programmés (réactions).

### 2026-09-30 · `claude/project-thread-43wxbf` · étape 15 (début)
- Thème (`src/theme/theme.ts`), carte dessinée par rareté (`src/components/carte/CarteVisuelle.tsx`, `infosCarte()`), briques d'écran (`src/components/ui.tsx`), `expo-linear-gradient` pour les dégradés.
- Écrans Boosters (paquet, cartes à retourner), Collection (grille, zoom), Decks, Quêtes, Compte habillés ; vérifiés dans le navigateur en 400 px de large. `combat.tsx` n'est pas touché : il garde un en-tête sombre.
- Pour l'étape 5 : l'écran Combat peut réutiliser `CarteVisuelle` (prop `miniature` pour le plateau) et les briques de `ui.tsx`.
- Reste : photos des profs (initiales en attendant), écran Combat, animations.

### 2026-09-30 · `claude/project-thread-upi5j2` · étape 4
- Effets décrits dans les données : champ `regle` (effet de personnage) ou `regle` (sort) dans `data/cartes/`, 23 types (`src/donnees/effets.ts`, validés au chargement), appliqués par `src/combat/effets.ts`. Référence et interprétations provisoires : `docs/effets.md`.
- Moteur : actions `effet` (personnage posé, 1 fois par partie) et `sort` (depuis la main, part au licenciement) ; états temporaires (endormie, immunisée, sans effet, moyenne gelée…) arrêtés quand leur source est licenciée ; hasard reproductible dans `partie.hasard`.
- 33 effets de personnages sur 37 et 29 sorts sur 33 programmés, un test par effet, parties au hasard avec toutes les cartes. `src/ordinateur/` : score provisoire de 300 pour effets et sorts.
- Reste : réactions (Général Kamp, Fleurquin, Godin corrige l'évaluation), Barème révisé, effets sans texte ; puis étape 5 (partie jouable dans l'onglet Combat).

### 2026-09-30 · `claude/project-thread-43wxbf` · étape 6
- Adversaire ordinateur dans `src/ordinateur/ordinateur.ts` : `choisirAction(partie)` choisit parmi `actionsPossibles` (moyenne, puis éliminer, avancer, attaquer, poser, piocher, finir) ; `jouerTourOrdinateur(partie)` joue tout un tour.
- Testé : 100 parties ordinateur contre ordinateur se terminent sans action refusée. Le moteur `src/combat/` n'est pas touché.
- Pour l'étape 5 : le mode « Partir en partiel » de l'onglet Combat peut appeler `jouerTourOrdinateur` quand c'est au tour de l'ordinateur. Les sorts (étape 4) apparaîtront tout seuls dans ses choix via `actionsPossibles`, avec un score de pose à revoir.

### 2026-09-30 · `claude/project-thread-upi5j2` · étapes 2 et 3
- Moteur de partie en logique pure dans `src/combat/partie.ts` : `creerPartie`, `actionsPossibles`, `jouer` (état immuable, erreurs en français), hasard injectable (`aleatoireAvecGraine` de `src/boosters/tirage.ts`).
- Couvre poser (première carte gratuite), avancer, attaquer (carte ou moyenne), piocher, finir le tour, remplacement gratuit après une mort, victoire sous 1 de moyenne. 23 tests, dont des parties complètes simulées.
- Règles provisoires (GornSoup n'a pas répondu) : voir `docs/regles.md` section 5 bis. Les sorts ne se jouent pas encore.
- Reste : étape 4 (effets et sorts), puis étape 5 (partie jouable dans l'onglet Combat, avec le deck choisi `useDecks().choisi` et `signaler()` des quêtes en fin de partie).

### 2026-09-30 · `claude/project-thread-43wxbf` · étape 13 (hors ligne)
- Onglet Compte : pseudo, statistiques tirées de la collection et vitrine de 6 cartes (provisoire), sauvegardés sur l'appareil (`src/profil/`, clé `merge-conflict/profil/v1`, `useProfil()`).
- La vitrine garde une carte dans une rareté précise ; une carte qui n'est plus dans la collection n'est plus affichée.
- Reste : photo de profil, amis et personnalisation du plateau (après l'étape 10), statistiques de combat (après le moteur).

### 2026-09-30 · `claude/project-thread-43wxbf` · étape 9
- Decks : logique dans `src/decks/` (`erreursDeck` lit `data/regles.json` et la collection), sauvegarde locale de plusieurs decks, `useDecks()`.
- L'écran est `src/app/(onglets)/decks.tsx`, un onglet caché (`href: null`) ouvert depuis « Mes decks » dans Collection ; l'onglet Combat n'est pas touché.
- Pour le moteur de combat : le deck choisi est `useDecks().choisi` (identifiant), à retrouver dans `useDecks().decks`. Reste à lancer une partie avec.

### 2026-09-30 · `claude/project-thread-43wxbf` · étape 12
- Quêtes décrites dans `data/quetes.json` (période jour, semaine, mois, événement avec dates, ou unique ; objectif ; récompense en boosters bonus, provisoire), validées dans `src/donnees/quetes.ts`.
- Progression pure dans `src/quetes/progression.ts` (semaines ISO, remise à zéro par période, récompense une fois par période), sauvegardée sur l'appareil ; `QuetesProvider` et `BoostersProvider` dans `src/app/(onglets)/_layout.tsx`.
- Les boosters bonus se gardent d'un jour à l'autre et s'ouvrent après les gratuits du jour. Vérifié dans le navigateur.
- Reste : brancher les quêtes de combat quand le moteur de partie existera (voir la décision sur `signaler()`).

### 2026-09-30 · `claude/project-thread-43wxbf` · étape 7 (fin)
- Gain de boosters provisoire : `boosters_gratuits_par_jour` dans `data/boosters.json` (validé par `src/donnees/`, 1 par défaut), non cumulables d'un jour à l'autre.
- Logique pure dans `src/boosters/boostersDuJour.ts`, sauvegarde sur l'appareil dans `src/boosters/stockage.ts` (clé `merge-conflict/boosters-du-jour/v1`).
- Onglet Boosters : compteur du jour, bouton grisé à zéro. Vérifié dans le navigateur, y compris après rechargement.
- Étape 7 marquée validée ; l'habillage de l'écran d'ouverture attend l'étape 15 (graphisme).

### 2026-09-30 · `claude/project-thread-43wxbf` · étape 8
- Collection en logique pure dans `src/collection/collection.ts` (exemplaires par carte `id` et par rareté), sauvegardée sur l'appareil avec `@react-native-async-storage/async-storage` (clé `merge-conflict/collection/v1`, marche aussi sur le web).
- `CollectionProvider` (dans `src/app/(onglets)/_layout.tsx`) partage la collection entre onglets ; ouvrir un booster l'ajoute à la collection.
- Onglet Collection : sections de la plus rare à la plus commune, compteur d'exemplaires, détail d'une carte au toucher. Vérifié dans le navigateur : la collection reste après rechargement.
- Reste pour l'étape 7 : écran d'ouverture soigné et règles de gain de boosters (1 gratuit par jour, provisoire).

### 2026-09-30 · `claude/project-thread-43wxbf` (étape 7, partie 1)
- Tirage des boosters en logique pure dans `src/boosters/tirage.ts` (hasard injectable, graine mulberry32), testé : bornes, probabilités sur 200 000 tirages, dernière carte, cartes secrètes.
- Onglet Boosters : bouton « Ouvrir un booster » qui affiche les 5 cartes et leur rareté (rien n'est encore sauvegardé).
- Modèle confirmé par Mity : rareté Secrète = carte `secrete`, les autres raretés = versions d'une carte non secrète. Reste ouvert : les sorts sont-ils dans les boosters (oui pour l'instant).
- Rebasé sur l'étape 1 : le tirage lit les cartes via `donnees()` et garde leur `id`. Passé par la PR #5 : le push direct sur `main` est bloqué pour cette session.

### 2026-09-30 · `claude/project-thread-upi5j2` · étape 1
- Ajouté un `id` stable à chaque carte (`data/cartes/*.json`), créé `data/regles.json` (valeurs provisoires) et `src/donnees/` : validation de tous les fichiers de `data/` avec messages en français (fichier, carte, champ, valeur reçue), `donnees()` et `estJouable()`.
- L'appli affiche les erreurs de données à la place des onglets ; l'onglet Combat liste provisoirement la vie et l'attaque des personnages. `npm run verifier-cartes`, guide `docs/modifier-les-cartes.md`.
- Appris : les données réelles ont des `description`, textes d'effet et effets de sorts à `null` ; la validation les accepte comme « pas encore écrit ».
- Poussé directement sur `main` (plus de PR, consigne de GornSoup) ; la PR #6 est donc close par ce push.
- Reste : étape 2 (moteur de partie, plateau et circulation des cartes), après décision sur les actions par tour et la main de départ.

### 2026-09-30 · `claude/project-thread-43wxbf` (suite)
- PR #2 et #3 fusionnées ; tableau des travaux en cours vidé. Prochaine étape du livre : étape 1.

### 2026-09-30 · `claude/project-thread-upi5j2` (PR #2, fusionnée)
- Rédigé `docs/livre-des-etapes.md` : 16 étapes avec objectif, livrables, validation, tableau d'avancement et décisions à trancher avant chaque étape.
- Étape 0 : ESLint (`eslint-config-expo`, flat config), Jest (`jest-expo` 57, Jest 29, `@react-native/jest-preset` 0.86.3), premier test sur `data/boosters.json`, workflow `.github/workflows/verification.yml` (Node 22).
- Appris : `npx expo lint` et `npx expo install` échouent sans `EXPO_OFFLINE=1` dans le conteneur ; `@types/jest` doit rester en 29 pour coller à Jest 29.
- Reste : CI verte et fusion de la PR, puis étape 1 (données des cartes modifiables et validées).

### 2026-09-30 · `claude/project-thread-43wxbf`
- Ajouté ce CLAUDE.md pour que les sessions Claude se passent le relais.
- Lu le doc de conception : il cite ~51 profs (13 secrets) et ~35 sorts, dont une quinzaine sans effet défini ; déjà reporté dans `docs/questions-ouvertes.md`.
- Point à surveiller : le doc hésite entre 2 et 3-4 actions par tour, et entre 5, 7 ou pas de limite pour la main.

### 2026-09-30 · `claude/project-thread-mnv8et` (PR #1, fusionnée)
- README, docs, données des cartes et appli Expo avec les cinq onglets (écrans vides).
- Reconstitué depuis l'historique git par la session suivante.
