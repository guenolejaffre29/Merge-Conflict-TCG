# Graphisme

Le style vient des cartes d'exemple que Mity a montrées le 2026-09-30 (maquettes de Kamp et Général Kamp). Les couleurs vivent dans [src/theme/theme.ts](../src/theme/theme.ts) : on les change là, pas dans les écrans.

## Les cartes

Une carte ([src/components/carte/CarteVisuelle.tsx](../src/components/carte/CarteVisuelle.tsx)) a, de haut en bas :

- l'en-tête : badge carré (attaque) à gauche, le nom en capitales au centre (sur deux lignes, plus petit, s'il est long), un cœur (vie) à droite ;
- la place de l'illustration, de hauteur fixe pour que toutes les cartes soient alignées ;
- le bloc effet, qui prend le reste : pastille « EFFET », nom de l'effet, texte, puis la description entre guillemets en italique, calée en bas, avec l'emblème du jeu en filigrane ;
- le pied : symbole et nom de la rareté, numéro (`001/81`) et « MERGE CONFLICT TCG ».

Les sorts ont leur propre dessin, celui de la page « Sorts » du fichier Figma ([src/components/carte/CarteSort.tsx](../src/components/carte/CarteSort.tsx)) : cadre bleu nuit, nom en blanc dans un bandeau arrondi, hexagone du type en haut à droite (+ vert pour un bonus, − rouge pour un malus, ± or au choix, ? gris sans type), illustration en arche bleu ciel avec une étoile, ruban « SORT · BONUS », puis l'effet centré sous « CATÉGORIE · MOYENNE » (filigrane de l'icône de catégorie). Pas d'attaque ni de cœur. En Holographique l'arche prend un reflet arc-en-ciel ; en Full Art l'illustration couvre toute la carte et l'effet s'écrit en blanc sur un voile sombre. Un effet pas encore écrit affiche « Effet à écrire ».

### Gabarit réglable

Toutes les cotes (marges, hauteur de l'illustration, tailles de texte…) sont dans [src/components/carte/gabarit.ts](../src/components/carte/gabarit.ts), en pixels pour une carte de 260 × 364, comme une maquette. La carte les met à l'échelle de la largeur demandée. Pour ajuster la mise en page d'après une maquette (Figma ou autre), on change ces valeurs, pas le composant.

### Illustrations

Tant qu'une carte n'a pas d'illustration, sa place montre un fond à points, une silhouette de prof avec ses initiales (ou une étoile pour un sort). Pour ajouter une illustration : mettre l'image dans `assets/cartes/` et ajouter une ligne dans [src/components/carte/illustrations.ts](../src/components/carte/illustrations.ts). Elle remplace alors la place réservée, dans toutes les raretés.

### Selon la rareté

Depuis le 2026-10-01, chaque rareté reprend son modèle du fichier Figma « Merge Conflict TCG – Cartes » (page Modèles) : couleurs dans `STYLES_RARETE` de `theme.ts`, décors (formes, ciel étoilé, éclats, reflets en diagonale, liseré) dans [src/components/carte/decor.tsx](../src/components/carte/decor.tsx).

| Rareté | Symbole | Cadre | Fond | Illustration |
| --- | --- | --- | --- | --- |
| Commune | ● | prune | gris lavande, formes rondes | dans le cadre |
| Holographique | ◆ | prune | gris lavande, formes rondes | dans le cadre, irisation arc-en-ciel |
| Full Art | ★ | prune | – | toute la carte, irisation, voiles légers pour lire le texte |
| Alternative | ★★ | or | prune sombre, liseré et cercles dorés | dans le cadre |
| Alternative Full Art | ★★★ | or | – | toute la carte, irisation |
| Secrète | ♛ | or irisé, halo doré | nuit étoilée, nébuleuse, éclats | toute la carte |
| Légendaire | ♛+ | prismatique, halo rose et bleu | nuit étoilée, deux nébuleuses, éclats colorés | toute la carte |

Les textes restent un peu plus grands que dans Figma pour être lisibles sur téléphone. Le nom, l'attaque, la vie et l'effet viennent toujours de `data/cartes/`.

### Cartes inclinables

Dans la Collection et le catalogue, les cartes sont enveloppées dans `CarteInclinable` ([src/components/carte/CarteInclinable.tsx](../src/components/carte/CarteInclinable.tsx)) : au survol (web) ou au toucher (téléphone), la carte s'incline vers le pointeur, une tache de lumière le suit et, sur les raretés brillantes, une irisation arc-en-ciel glisse dans l'autre sens. Elle revient en place quand on lâche.

### Booster

Le sachet ([src/components/carte/Paquet.tsx](../src/components/carte/Paquet.tsx)) reprend « Booster – Face avant » du Figma : aluminium prune, sertissages striés, bandes en diagonale, logo, pastilles « 5 CARTES » et « ÉDITION 1 ». La bande au-dessus de « Ouvrir ici » part quand on déchire le sachet.

### Catalogue

L'écran Cartes ([src/app/(onglets)/cartes.tsx](../src/app/(onglets)/cartes.tsx)), ouvert depuis « Toutes les cartes » dans la Collection, montre les 81 cartes, possédées ou non (✓ vert si on l'a), dans la rareté choisie, avec un filtre Profs, Sorts ou Secrètes. C'est l'endroit pour vérifier d'un coup d'œil le rendu de toutes les cartes.

## Le dos des cartes

`DosDeCarte` reprend le dos montré par Mity : fond violet à rayures diagonales, rond sombre cerclé de blanc au centre avec l'icône de merge git, « MERGE CONFLICT » et « TCG ». Les dessins (cœur, icône merge, rayures, bords crantés) sont dans [src/components/carte/dessins.tsx](../src/components/carte/dessins.tsx), avec `react-native-svg`.

## Le booster

Le sachet ([src/components/carte/Paquet.tsx](../src/components/carte/Paquet.tsx)) imite un booster Pokémon ou Magic : soudures argentées et crantées en haut et en bas, aluminium violet avec des plis sur les côtés et un reflet qui passe, logo, rayons dorés qui tournent lentement derrière un éventail de cartes (deux dos et la carte vedette, Général Kamp en Secrète), bandeau « ÉDITION RENTRÉE 2026 » et mention « 5 CARTES ».

L'onglet Boosters est la page principale : en haut, le bandeau de statistiques (voir « Les écrans »), puis le sachet en grand qui flotte au-dessus d'un halo, et sur son côté les chances de chaque rareté (lues dans `data/boosters.json`, avec celles de la dernière carte). Il n'y a pas de bouton : l'ouverture se lance en touchant le sachet. L'ouverture se joue en plein écran ([src/components/booster/OuvertureBooster.tsx](../src/components/booster/OuvertureBooster.tsx)), sur le modèle de l'ouverture de Pokémon TCG Pocket mais avec nos visuels et nos sons : on découpe le sachet en glissant le doigt le long de la ligne « Ouvrir ici » (un trait lumineux suit le doigt ; un simple toucher le découpe tout seul), la bande du haut s'envole, la pile de cartes sort par le haut et le sachet tombe. On chasse ensuite les cartes une à une d'un glissement (ou d'un toucher), de la plus commune à la plus rare. À partir de Full Art, la carte arrive face cachée avec une aura qui pulse et se retourne au toucher, avec des rayons et le nom de sa rareté. Enfin, les cartes obtenues s'affichent 3 en haut et 2 en bas, avec « Nouvelle » sur celles qu'on n'avait pas dans cette rareté. La logique (ordre de la pile, cartes cachées, cartes nouvelles, découpe) est dans `src/boosters/ouverture.ts`. Pour que les gestes paraissent naturels : la bande se soulève à mesure qu'on découpe, les étapes de la sortie se chevauchent, la carte lancée garde l'élan du doigt et chaque carte a ses propres valeurs animées (pas de saut quand la suivante prend la place), les cartes du dessous sont déjà visibles et remontent d'un cran avec un ressort, le retournement des cartes cachées se fait en 3D et le récapitulatif arrive carte par carte. Sur téléphone, ces animations tournent hors du fil JavaScript (`useNativeDriver`).

## Les écrans

Depuis le 2 octobre (demande de GornSoup), les écrans suivent les pages « Accueil », « Collection (écran) », « Combat (écran) », « Quêtes (écran) » et « Compte (écran) » du fichier Figma, en version PC et téléphone :

- Fond : un ciel de nuit (nébuleuses, poussière, étoiles à quatre branches, reflets en diagonale) tiré du Figma en image (`assets/fond-nuit.jpg`), peint une seule fois derrière le bandeau, les écrans et la barre d'onglets (`FondEtoile`, dans `(onglets)/_layout.tsx`) ; `Fond` et `EcranDefilant` sont transparents. Sur le web, les onglets déjà ouverts restent dans la page derrière l'onglet choisi : ils sont rendus invisibles (`SceneOnglet` de `(onglets)/_layout.tsx`), sinon on les verrait au travers. Le plateau de combat n'a plus qu'un voile léger.
- Titres en Playfair Display (`@expo-google-fonts/playfair-display`, chargée par `src/app/_layout.tsx` ; `polices.titre`, `titreGras`, `titreItalique` de `theme.ts`, sans `fontWeight`). Le reste garde la police du système.
- Bandeau (`BandeauJeu.tsx`) : voile violet translucide, filet doré, logo « branche de git » dans un cadre doré, « Merge » blanc et « *Conflict* » doré en italique, bouton « ✎ Donner mon avis » (rond avec ✎ seul sur téléphone).
- Barre d'onglets (`src/components/BarreOnglets.tsx`, passée à `Tabs` par `tabBar`) : flotte en bas (88 de haut avec sa marge, `HAUTEUR_BARRE_ONGLETS`), onglet choisi brun doré, pastilles dorées ; sur téléphone, le bas de l'écran s'assombrit dessous.
- Briques de `ui.tsx` : `Panneau` (sombre en haut, violet en bas, liseré doré en bas ; `or` brun doré avec cadre d'or et halo), `TuileStat` (pastille d'icône, chiffre en gras, intitulé en capitales ; `compact` sur téléphone), `PastilleIcone`, `Puce` (pilule, dorée quand elle est choisie), `Gemme` (losange de couleur de chaque rareté, `GEMMES` de `theme.ts`), `Bouton` (or : pilule en capitales précédée de ✦ ; violet : angles arrondis), `Surtitre` (◆ et capitales dorées).
- Accueil : plus d'hémicycle. Le sachet est mis en scène (`src/components/accueil/SceneBooster.tsx` : halo, rayons, dos de cartes en éventail, estrade dorée), le panneau « Chances par carte » à droite sur PC, une bande de chances qui défile sous le sachet sur téléphone. Pas de bouton d'ouverture ni de panneau « Ta réserve ».
- Collection : compteur doré en grand, puces, 5 cartes par ligne sur PC, pastilles « ×1 » et « ✦ Nouvelle » dorée et rouge. Quêtes : chaque quête a sa pastille d'icône, sa récompense en pilule dorée, sa jauge (verte une fois la récompense reçue). Compte : profil en panneau doré, 8 tuiles avec icônes, cartes par rareté avec leur gemme. Combat : choix de l'adversaire en panneaux avec pastille, nom du défi à empattements.

Ce qui suit décrit la mise en page d'avant, dont la disposition est restée.

Mise en page inspirée d'Hémicycle et pensée pour le téléphone (titres de page plus petits, `Bouton petit` dans les lignes et les en-têtes, filtres et boutons de type sur une seule ligne qui défile de côté avec `RangeeDefilante`) (demande de GornSoup du 1er octobre), dans nos couleurs : fond nuit (dégradé violet très foncé), titres en police à empattements (`polices.titre` de `theme.ts`, police du système), petites lignes en capitales espacées au-dessus des titres (`Surtitre`), blocs aux bords fins et arrondis (`couleurs.bord`, or quand ils demandent l'attention), chiffres encadrés (`TuileStat`), puces arrondies, boutons or pour l'action principale et violets pour le reste. La barre d'onglets flotte en bas, arrondie, avec l'onglet actif sur fond doré et une pastille or sur chaque onglet qui attend quelque chose. Les briques communes sont dans [src/components/ui.tsx](../src/components/ui.tsx) : `EcranDefilant`, `Titre`, `Surtitre`, `SousTitre`, `Texte`, `Panneau`, `TuileStat`, `Bouton`, `Pastille`, `BarreProgression`.

- Bandeau du jeu en haut de tous les onglets (`src/components/BandeauJeu.tsx`, monté dans `(onglets)/_layout.tsx`) : logo et titre « Merge Conflict ». Il prend la place de l'encoche, les écrans des onglets n'en tiennent plus compte.
- Page principale (onglet Boosters) : tout tient sans défiler, sans compteurs ni étiquette « Mode test ». 6 tuiles (`StatsPrincipales` de `src/components/BandeauStats.tsx` : boosters, cartes, exemplaires, nouvelles cartes, quêtes faites, succès), puis le sachet, dont la taille s'adapte à la hauteur qui reste. Les autres chiffres (parties, victoires, record de série, défis gagnés, série du défi, decks) sont dans le Compte (`StatsDuJoueur`).
- Ambiance de la page principale (demandes de GornSoup du 1er octobre : « plus de personnalité », puis « plus sérieux et moins simple ») : ton d'assemblée, sobre et détaillé. Derrière le sachet, il y avait un hémicycle (retiré le 2 octobre au profit de la scène du Figma) ; le sachet flotte à peine au-dessus d'une estrade au filet doré. Au-dessus, une ligne en petites capitales entre deux doubles filets dorés et l'appel « Touche le *sachet* pour l'ouvrir » à empattements, sans lueur. Les chances forment un registre : bandeau or en haut, une ligne par rareté avec la pastille de sa couleur dans l'hémicycle, sa valeur et une fine jauge (jauge et légende cachées si l'écran est court). Les tuiles ont l'intitulé en petites capitales au-dessus du chiffre et un filet en haut (or pour celle mise en valeur) ; les boutons ont des angles plus droits et une ombre au lieu d'une lueur ; le bandeau du jeu a un double filet doré et plus de lueur sur le titre.
- Pastilles des onglets (`src/notifications/`) : Boosters = boosters à ouvrir (∞ en mode test), Collection = cartes obtenues depuis la dernière visite, Combat = défi du jour pas encore gagné, défis d'amis reçus et partie en ligne en cours, Quêtes = récompenses à récupérer, Compte = demandes d'amis, échanges reçus et succès débloqués depuis la dernière visite.
- Collection : c'est le catalogue de toutes les cartes, par rareté, 3 par ligne sur téléphone ; les cartes possédées dans cette rareté sont en couleur avec leur nombre d'exemplaires, les autres floues (`expo-blur`, filtre de style sur Android), et les nouvelles portent « Nouvelle » pendant la visite. Le bouton « Mes decks » ouvre les decks.
- Decks : un bouton + rond crée un deck ; chaque deck montre ses premières cartes en éventail. L'éditeur cherche les cartes possédées par leur nom, les montre dans la plus haute rareté possédée, grisées si elles ne sont pas dans le deck, avec « dans le deck / permis » et des boutons − et +. On ne peut mettre que les exemplaires qu'on possède, deux au plus (`exemplaires_max_par_carte`).
- Quêtes : un bouton par type en haut (Jour, Semaine, Mois, Événements, Objectifs, avec le nombre de récompenses en attente), seules les quêtes du type choisi s'affichent, sous une ligne qui rappelle le rythme de renouvellement ; un encadré or avec « Tout récupérer » quand des récompenses attendent, et les quêtes finies atténuées.

## Le combat

Pendant une partie, tout tient dans l'écran, sans défilement (demande de GornSoup, 1er octobre). De haut en bas : la main adverse vue de dos, la barre du tour (tour, consigne, dernière ligne du journal, « Finir le tour », ✕ pour abandonner), le plateau, puis sa propre main tenue en éventail. Le cadre de chaque joueur porte son nom et sa barre de moyenne ; les actions restantes du joueur dont c'est le tour sont écrites juste au-dessus, hors du cadre. Chaque joueur a une pioche et une défausse de la taille d'une carte, dans une même colonne : sur PC à droite, en miroir de l'en-tête (pioche à hauteur de la salle des profs, défausse à hauteur de la salle de classe) ; sur téléphone sous sa salle de classe (les quatre colonnes ont alors des cartes de même taille). La pioche est une pile de dos de cartes avec le nombre restant à côté (sur la pile sur téléphone) ; on touche la sienne pour piocher. La défausse empile face visible les dernières cartes licenciées. Une carte piochée fait le trajet de la pioche à la main ; une carte licenciée encaisse le coup à sa place puis file à la défausse, comme un sort joué depuis la main. Pendant une partie, la barre d'onglets du bas est cachée pour agrandir le plateau. Sur PC, la dernière ligne du journal quitte la barre du tour : le journal complet est à gauche du plateau, entre les deux en-têtes, sans cadre ; chaque action y ajoute ses messages en bas, l'un après l'autre, et les plus anciens sortent par le haut. L'ordinateur joue plus lentement (environ une action toutes les 1,2 à 1,7 secondes). Le nom des cartes s'écrit toujours en entier, plus petit sur les petites cartes (`tailleNom()` de `gabarit.ts`). Sur téléphone (écran en hauteur), son camp est à gauche et l'adversaire à droite : les deux salles de classe se font face au milieu (fond doré), les salles des profs sont en colonne sur les bords (fond violet), avec leurs 5 places visibles. Sur PC (écran en largeur), l'adversaire est en haut et soi en bas : salle des profs adverse, salle de classe adverse, puis sa salle de classe et sa salle des profs, chaque salle des profs sur une seule ligne de 5 ; les en-têtes des joueurs sont à gauche et la main adverse partage la bande du haut avec la barre du tour. Le calcul des places, selon la taille de l'écran, est en logique pure dans [src/components/combat/disposition.ts](../src/components/combat/disposition.ts).

Les cartes de partie ([src/components/combat/CarteJeu.tsx](../src/components/combat/CarteJeu.tsx)) sont celles de la Collection (demande de GornSoup) : `CarteVisuelle` dans `CarteInclinable`, qui s'incline et brille sous la souris ou le doigt. Ses propres cartes sont dans la plus haute rareté possédée, celles de l'adversaire dans leur rareté de base ; la vie et l'attaque sont celles du moment. En dessous de 80 de large, la carte de la Collection n'a plus d'en-tête : une pastille « ⚔ attaque ♥ vie » reste en bas (vie en rouge si la carte est blessée). États en icônes (💤 ne peut pas attaquer, 🛡 immunisée, ⊘ effet bloqué, ⚖ condamnée, ✓ a attaqué).

On joue en touchant, sans bouton autour du plateau. Une carte de la main se lève quand on la touche ; un personnage se pose en touchant la place libre de la salle des profs où on le veut (il y reste, `rangerSalleDesProfs`), un sort se joue depuis le petit menu ou en touchant sa cible. Une carte du plateau ouvre un petit menu à côté d'elle ([src/components/combat/MenuCarte.tsx](../src/components/combat/MenuCarte.tsx)) : son nom, son effet, et « Se déplacer », « Attaquer », « Jouer l'effet » quand c'est permis ([src/components/combat/gestes.ts](../src/components/combat/gestes.ts)). Ses places et cibles sont déjà en surbrillance (rouge avec 🎯, ou « Placer ici ») ; choisir un geste range le menu pour laisser voir les cibles, et toucher la carte le rouvre. On peut aussi toucher une carte adverse pour lire son effet. Une réaction à un effet adverse et la fin de partie s'affichent dans une fenêtre par-dessus le plateau.

Quand une carte est posée, par soi ou par l'adversaire, elle sort de la main, s'affiche en grand au milieu de l'écran, puis va à sa place ([src/components/combat/PoseAnimee.tsx](../src/components/combat/PoseAnimee.tsx)) ; l'ordinateur attend la fin de l'animation pour continuer.

Les coups se voient ([src/components/combat/Animations.tsx](../src/components/combat/Animations.tsx)) : la carte qui attaque s'élance vers le camp adverse puis revient, la carte touchée tremble avec un éclat rouge, les dégâts s'envolent en chiffres rouges (les soins en vert), la moyenne qui baisse secoue son bandeau et sa barre glisse vers la nouvelle valeur, une carte licenciée s'efface en tournant à la place qu'elle occupait. Ce qu'une action change à l'écran est calculé à part, en logique pure, dans [src/components/combat/scene.ts](../src/components/combat/scene.ts), avec le son et la vibration qui vont avec (coup, pose, sort). L'ordinateur joue ses actions une à une pour qu'on voie chacun de ses coups.

## L'écran d'accueil

Au lancement, l'écran de démarrage d'Expo (réglé dans `app.json`) montre le logo sur fond nuit ; l'appli prend le relais avec le même logo au même endroit ([src/components/EcranAccueil.tsx](../src/components/EcranAccueil.tsx)) : rayons dorés qui tournent, halo, logo qui grandit, « ÉDITION RENTRÉE 2026 », puis tout s'efface en moins de deux secondes (un toucher le passe). Le logo et les icônes de l'appli sont provisoires, fabriqués par `outils/generer-logo.mjs` (médaillon doré avec l'emblème « merge ») : pour un vrai logo, remplacer les images de `assets/` en gardant leurs noms et leurs tailles.
