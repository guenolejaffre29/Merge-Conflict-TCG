# L'application

## Boosters

Boosters de 5 cartes tirées complètement au hasard. Les probabilités de chaque rareté sont dans [data/boosters.json](../data/boosters.json) ; la dernière carte du booster a de meilleures chances de tomber sur une carte rare. Une garantie de rareté existe (réglage `garantie` du même fichier) mais elle est désactivée pour l'instant.

God pack : chaque booster a 0,1 % de chances d'être un god pack, qui ne contient que des Alternative Full Art (75 %), Secrètes (15 %) et Créateurs (10 %) (réglage `god_pack`). Un admin peut en déclencher un dans Compte > Réglages.

C'est la page principale, qui tient sans défiler : les chiffres du joueur (boosters, tokens Claude, collection, quêtes, succès) puis le sachet. On ouvre un booster en touchant le sachet. Les chiffres de combat sont dans le Compte.

## Collection

Catalogue de toutes les cartes, par rareté : celles qu'on possède sont en couleur avec leur nombre d'exemplaires, les autres floues. Les decks s'ouvrent depuis cette page (bouton + pour en créer un, recherche des cartes par leur nom). Un deck ne contient que des cartes possédées, autant d'exemplaires qu'on en a, deux au plus.

Chaque onglet porte une pastille quand quelque chose l'attend : boosters à ouvrir, nouvelles cartes, défi du jour, défis d'amis, partie en ligne en cours, quêtes à récupérer, amis, échanges et succès.

## Combat

- Interface de construction de deck.
- Détail de tous les effets, de la vie et de l'attaque des personnages, et des cartes sorts.
- Parties en ligne (compte nécessaire) : « Chercher un adversaire » attend un autre joueur qui a la même version du jeu, puis la partie commence chez les deux. On joue avec son deck choisi s'il est valide, sinon avec un deck tiré au hasard. On peut abandonner (✕, avec confirmation) ; si l'adversaire ne joue plus pendant 5 minutes, on peut réclamer la victoire.
- Classement : +30 points par victoire, −20 par défaite (jamais sous zéro). Ses points, son rang et son bilan sont sous le bouton « En ligne », avec les 10 premiers joueurs.
- Défis entre amis : « Défier » sur la page d'un ami ; l'ami reçoit le défi en haut de l'onglet Combat et l'accepte ou le refuse. La partie compte au classement comme les autres.
- Peut-être un gros bouton « Partir en partiel » pour lancer une partie.
- Partie guidée : proposée en haut de l'onglet tant qu'on ne l'a pas finie (ou remise à plus tard), puis par « Revoir la partie guidée ». Une partie courte contre l'ordinateur, decks et coups fixés dans `data/tutoriel.json`, qui explique une chose à la fois (poser, déplacer, attaquer, la moyenne, effets, sorts, réactions) ; on ne peut faire que l'action demandée, la carte à toucher brille. Elle ne compte ni pour les quêtes ni dans l'historique.
- Défi du jour : une partie contre l'ordinateur avec des decks imposés, la même pour tous les joueurs ce jour-là, avec une variante tirée dans `data/defi.json` ; la première victoire du jour rapporte un booster bonus.
- Pendant une partie, tout tient dans l'écran : les deux camps côte à côte, les salles de classe face à face au milieu, sa main en éventail en bas ; on joue en touchant les cartes et les places (détail dans [graphisme.md](graphisme.md)).
- Chaque coup se voit et s'entend : la carte qui attaque s'élance, les dégâts s'envolent en chiffres, la moyenne tremble (détail dans [graphisme.md](graphisme.md)).

## Quêtes

- Journalières, hebdomadaires, mensuelles et d'événement.
- Sur les ouvertures de boosters, sur les combats, sur le remplissage de la collection.
- Un bouton par type de quête en haut de l'onglet, et « Tout récupérer » pour prendre d'un coup toutes les récompenses.
- Les quêtes rapportent des tokens Claude (des pièces depuis le 2026-12-15, renommées le 2026-12-16 ; `pieces` dans le code et les sauvegardes). La boutique, en haut de l'onglet, les échange contre des boosters (1 ou 5 à la fois, 150 tokens le booster, `prix_booster_en_pieces` de `data/boosters.json`), qui s'ouvrent depuis l'accueil.

## Compte

- Inscription avec Google.
- Affichage de son nom et de ses statistiques, dont les combats : victoires, défaites, séries, carte la plus jouée et dernières parties.
- Photo de profil et personnalisation du plateau de combat (récompenses).
- Rubrique Amis : code ami, demandes, page d'un ami avec sa vitrine et le bouton « Défier » (partie en ligne).
- Échanges de cartes entre amis : proposer une carte contre une des siennes depuis la page d'un ami, répondre aux propositions reçues dans le Compte.
- Vitrine d'exposition.
- Réglages de l'appareil : sons et vibrations.
- Succès (décrits dans `data/succes.json`) : ils se débloquent tout seuls, avec une bannière, et se voient aussi sur la page d'un ami.
- Pour les admins (Mity, GornSoup) : « Lire les retours des joueurs », « Modifier les cartes » et « Gérer les invités » (adresses Gmail qui peuvent jouer sur le site publié, voir `docs/publier.md`).

## Donner mon avis

Le bouton 💬 en haut à droite du bandeau, sur tous les onglets (même en combat), ouvre une fenêtre pour signaler un bug, proposer une idée ou écrire autre chose. Partent avec le message : l'onglet ouvert, la version de l'appli, l'appareil (système, modèle ou navigateur, taille de l'écran) et, si le joueur est connecté, son compte et son pseudo. On peut envoyer sans compte. Les admins lisent les retours dans le Compte (« Lire les retours des joueurs »), les marquent lus ou les effacent ; ils sont aussi dans la console Firebase (Firestore, collection `retours`).

## Éditeur de cartes (admins)

« Modifier les cartes » dans le Compte ouvre la liste des personnages et des sorts. On touche une carte pour la modifier, ou « + Nouveau personnage » / « + Nouveau sort » pour en ajouter une : nom, description, vie, attaque, raretés, effet (nom, texte et effet programmé avec ses valeurs et sa cible) pour un personnage ; catégorie, type, texte et effet programmé pour un sort. L'aperçu montre la carte dans chacune de ses raretés. L'interrupteur « Visible par les admins seulement » réserve la carte (ou la modification d'une carte du jeu) aux admins : les autres joueurs ne la voient nulle part (collection, boosters, compteurs, decks, échanges) ou gardent la version du jeu ; chez les admins, elle porte une petite pastille « ADMIN » en bas.

Sous l'aperçu, « Choisir une image » remplace l'illustration de la carte (photo du prof ou dessin du sort) : seule cette place change, le cadre reste celui de la rareté. Sur une carte Full Art, l'image couvre toute la carte ; sur les autres, le « Cadrage » choisit la partie gardée (haut, un peu haut, centre, bas). L'image est réduite (environ 540 × 756) avant de partir, et arrive tout de suite chez les joueurs, sans relancer le jeu.

La carte est vérifiée comme les fichiers de `data/` : tant qu'une valeur est refusée, l'erreur s'affiche et on ne peut pas enregistrer. « Enregistrer pour tous » l'envoie en ligne (Firestore, collection `cartes`) ; chaque joueur la reçoit au lancement suivant du jeu, et la garde sur son appareil pour jouer sans réseau. Une carte modifiée peut « Revenir à la version du jeu » ; une carte ajoutée peut être retirée (ceux qui l'ont gardent leurs exemplaires mais ne la voient plus). Les cartes en ligne ne vont ni dans `data/cartes/` ni dans Figma.
