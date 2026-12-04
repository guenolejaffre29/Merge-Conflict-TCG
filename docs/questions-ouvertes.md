# Questions ouvertes

Points que le document de départ ne tranche pas encore.

## Règles

- Nombre exact d'actions par tour (3 ou 4 ?).
- Taille du deck, taille de la main de départ, qui commence.
- Combien de cartes on pioche par tour, en plus de l'action « piocher ».
- Valeurs provisoires utilisées par le moteur (étapes 2 et 3), dans `data/regles.json` : 3 actions par tour, main de départ de 5, 1 carte piochée en début de tour, premier joueur tiré au sort.
- Choix provisoires du moteur, à confirmer :
  - on ne peut attaquer la moyenne adverse que si sa salle de classe est vide ;
  - chaque carte attaque au plus une fois par tour, et la carte attaquée ne riposte pas ;
  - quand une carte de la salle de classe meurt, c'est la carte arrivée en premier en salle des profs qui la remplace (le joueur ne choisit pas) ;
  - le premier joueur ne pioche pas à son tout premier tour ;
  - une pioche vide ne fait pas perdre : on ne pioche simplement plus.
- Déroulé des parties (simulations du 2026-10-03, 600 parties par essai, ordinateur de l'outil d'équilibrage) : une partie dure 35 tours (17 chacun), la pioche se vide dans 99 % des parties et le gagnant finit avec 19 de moyenne. On ne peut viser la moyenne qu'une fois la salle de classe adverse vide : la partie se joue sur le plateau, puis la fin enchaîne une dizaine de coups sur une moyenne intacte. Mener à la moyenne au tour 10 ne fait gagner que 44 % du temps. Les effets de profs servent peu (2 par partie) : une action vaut presque toujours plus. Propositions à Mity, pas appliquées :
  - un prof licencié fait perdre 2 de moyenne à son joueur : 21 tours, pioche vide dans 25 % des parties, premier joueur à 52 %, mener au tour 10 fait gagner 73 % du temps, le gagnant finit vers 8. À 1 point, l'effet est faible (30 tours) ; à 3, les parties sont courtes (15 tours) et le premier joueur gagne 56 %. Il faudrait relancer le réglage des cartes (les effets qui tuent comptent plus) ;
  - effets de profs gratuits, comme les sorts : 15 effets par partie au lieu de 2, mais le premier joueur passe à 58 % avec la règle précédente ; à revoir avec le réglage ;
  - essayés et écartés : viser la moyenne dès qu'une place de la salle de classe adverse est libre (15 tours, mais le premier joueur gagne 68 %), dégâts en trop qui passent sur la moyenne (presque rien ne change), moyenne de départ à 10 (31 tours, la partie se joue toujours sur le plateau), 2 actions par tour (52 tours, 12 % de parties bloquées), 2 cartes piochées par tour, deck de 30.

- Semestre (demande de GornSoup, 2026-10-05, voir [regles.md](regles.md) section 5 ter) : partiels en semaine 10, calendrier, café, heures sup, tours sans attaque, matières. Simulations (500 parties par essai, ordinateur de l'outil d'équilibrage) : avant, 37 tours et premier joueur à 36 % ; avec tout, 20 tours, 99 % des parties finissent aux partiels, premier joueur à 54 %, 12 effets ou sorts par partie au lieu de 10 (le café les fait sortir : 21 avec le café seul). Points à trancher :
  - « Le second joueur n'attaque pas à son premier tour » (choix de GornSoup) fait gagner le premier joueur 78 % du temps : il pose et frappe la moyenne au tour 1, et l'autre ne peut pas répondre. C'est donc le tout premier tour qui est sans attaque (`"tours_sans_attaque": [1]`) : 54 %, choix confirmé par GornSoup le 2026-10-05.
  - Mort subite dans 20 % des parties au plus (demande de GornSoup, 2026-10-05) : les stats des cartes n'y suffisent pas (99 % des parties y allaient ; attaque ×2 : 88 %, ×3 : 76 % ; moyenne de départ à 10 : 97 %). `cout_licenciement: 3` (un prof licencié coûte 3 de moyenne), cartes et moyenne de départ inchangées : 11 % de mort subite, premier joueur à 54 %, parties d'environ 8 semaines (600 parties). Gardé tel quel par GornSoup (« c'est parfait »), sans relancer le réglage des cartes. Essais écartés : à 2, 79 % (35 % avec +1 d'attaque partout, 19 % avec en plus un départ à 18/20) ; à 3 avec +1 d'attaque ou un départ à 18/20, 1 à 2 % et premier joueur à 57 %.
  - Mort subite corrigée le 2026-10-05 (GornSoup) : en plus des cartes en un coup, chaque joueur perd 2 de moyenne à chacun de ses tours dès la semaine 10, et le second joueur a 1 action de plus à son premier tour. Simulé sur 500 parties : premier joueur à 53 %, 29 tours (environ 14 semaines), aucune partie bloquée. Sans le bonus du second joueur : 62 % ; avec 2 actions : 41 % ; à −1 par tour : 53 %, 32 tours. Vie et attaque avaient été réglées juste avant, sans la perte par tour : à relancer si les chiffres des cartes bougent.
  - Mort subite en semaine 10 à la place du verdict (demande de GornSoup, 2026-10-05 ; « début de la semaine 10, la partie continue jusqu'à ce qu'un joueur perde » choisi par défaut). Simulé sur 300 parties : 44 tours en moyenne au lieu de 20, le premier joueur gagne 68 % (54 % avec le verdict), et 2 % des parties restent bloquées (plus de cartes de part et d'autre, personne ne peut attaquer : la simulation les arrête à 600 actions). En semaine 6, 8, 12 ou 15 : 65 à 72 %. Le verdict des partiels compensait l'avantage du premier joueur ; pistes si ça se confirme en vrai : un bonus pour le second joueur, ou le verdict des partiels qui revient quelques semaines après le début de la mort subite (contre les parties bloquées).
  - Aux partiels, la partie se joue souvent à 2 ou 3 points de moyenne (écart médian 2). Avec 12 semaines : 24 tours, premier joueur à 56 % ; 15 semaines (sans tour sans attaque) : 29 tours, 49 %.
  - Matières : il faut donner une matière à chaque prof (`"matiere": "Dev"` dans `personnages.json`, ou dans l'éditeur de cartes) ; la liste Dev, Réseau, Maths, Com est provisoire.
  - Vie et attaque ont été réglées sans ces règles : relancer `npm run equilibrage -- --regler` si on les garde.

## Cartes

- Vie et attaque de tous les personnages réglées le 2026-10-02 par l'outil d'équilibrage (`npm run equilibrage`, voir [rapport-equilibrage.md](rapport-equilibrage.md)), à la demande de Mity. Écarts au document : Tuffigo en arrêt 5 / 0 au lieu de 3 / 0 (trop faible). Staddon, Lamari et Raut en CDI passent à 0 d'attaque : avec leur effet qui tue une carte, elles gagnaient encore 58 à 60 % de leurs parties à 3 / 1. Avec les sorts gratuits, Fleurquin (qui annule un effet ou un sort) passe à 3 / 1.
- Sixteven reste trop forte même à 1 / 1 (52 à 61 % selon la mesure) : c'est son effet (une carte alliée passe à 7 / 6) qu'il faudrait baisser.
- Le joueur qui commence ne gagnait que 35 % des parties quand l'ordinateur joue bien, parce que le second joueur attaque le premier. Depuis que les sorts sont gratuits (décision de Mity, 2026-10-02), il gagne 50 % des parties.
- Vie et attaque réglées de nouveau le 2026-10-05 (demande de GornSoup) avec les règles du jour : sorts payants, partiels en mort subite, calendrier, café, heures sup, premier tour sans attaque (`npm run equilibrage -- --regler`, 4 tours, 150 paires). 29 personnages changent : surtout des 3 / 2 qui passent à 4 / 2 ou 5 / 2 (cartes sans effet fort, qui doivent tenir jusqu'à la mort subite), et quelques cartes trop fortes baissées (Samuel et Godeux à 1 / 1, Lalande, LA Maître à 3 / 1). Les cartes réglées à la main (Staddon, Roirand, Tuffigo en arrêt, Raut en CDI, Lamari) et Sixteven (1 / 1, 70 % de victoires, au bas de l'échelle) n'ont pas bougé. Le premier joueur gagne toujours 68 % : ça vient des règles (mort subite), pas des cartes. À valider par Mity.
- Sorts payants à nouveau (demande de GornSoup, 2026-10-05) : chaque sort coûte 1 action (Kiosque 2). Les chiffres ci-dessous datent des sorts gratuits ; vie et attaque ont été réglées avec eux, relancer `npm run equilibrage -- --regler` pour les remettre d'aplomb (le premier joueur risque de retomber vers 35 %). À valider par Mity, qui avait choisi les sorts gratuits.
- Sorts gratuits (décision de Mity, 2026-10-02, remplacée le 2026-10-05) : tous les sorts ont `"cout": 0`, sauf « Moins de budget pour l'éducation » (1 action) et Kiosque (2). Avant, ils étaient tous plus faibles qu'un personnage (46 à 48 % de victoires). Maintenant, deux familles se séparent. Les sorts qui donnent ou retirent des actions (Multiprise, Token Claude, Twix, Révision le matin même, 3 SAÉ, Fin des cours à 19h, Barème révisé) sont un peu forts, à 52 à 54 %. Les sorts de moyenne à ±1 ou ±2 (Stage, Alternance, Absence justifiée ou injustifiée, Nuit Blanche, Conseil de discipline, Lendemain de soirée, Meilleur CV) sont faibles, à 44 à 46 %. « Moins de budget pour l'éducation » reste le sort le plus fort (55 %) malgré son coût. À décider par Mity : monter de 1 les valeurs des sorts de moyenne ?
- Effets écrits dans le Figma le 2026-12-04 mais pas encore programmés (la carte affiche le texte, rien à jouer) : Tibermacine (Toujours calme : « -2 d’attaque contre un prof adverse », pour un tour ou pour toujours ?), Munoz (Coup de Pouce : « +2 de vie sur n’importe quelle carte. »), Ndreveloarisoa (Bienveillance : « + 1 de moyenne », revenue dans le jeu le 2026-12-04), Merciol (Il est juste costaud : « +2 d’attaque pendant ce tour. », lui-même ?), Le Lain (Efficient : poser une carte de la main directement en salle de classe, mécanique nouvelle). Merciol a été réglé à 6 / 2 sans effet : à revoir s'il en reçoit un. Toujours sans texte : Papa Nours (Il est encore plus costaud). C'est trivial « peut-être une carte sort (à ignorer pour le moment) » : laissée telle quelle.
- Roirand garde 0 d'attaque comme dans le document (son attaque est un dé à 4 faces), avec 3 de vie.
- Roussas : carte de base (Commune, Holographique, Full Art) depuis le 2026-11-27, choix de GornSoup ; le document disait « Alternative FullArt ».
- Chances de Full Art, Alternative et Alternative Full Art divisées par deux le 2026-10-02 (GornSoup), le reste reporté sur Commune : à revoir si Commune devient trop fréquente.
- Créateur : pas de chance propre dans le document ; 0,1 % (0,2 % en dernière carte) pris sur Secrète pour l'instant.
- Interprétations provisoires des effets programmés, et liste des effets pas encore programmés : voir [effets.md](effets.md).

## Boosters

- Les sorts sont-ils dans les boosters ? Pour l'instant oui, en Commune, Holographique et Full Art seulement (`raretes_des_sorts` de `data/boosters.json`).

## Quêtes

- Récompenses : des boosters bonus pour l'instant. Faut-il aussi des cosmétiques (photo de profil, plateau) comme le dit la page Compte ?
- Liste des quêtes : celles de `data/quetes.json` sont des exemples à remplacer.

## Compte

- Taille de la vitrine : 6 cartes pour l'instant (`TAILLE_VITRINE` dans `src/profil/profil.ts`), pseudo limité à 20 caractères. Faut-il plus ou moins ?
- Photo de profil (provisoire) : l'initiale du pseudo, la photo du compte Google, ou un prof qu'on possède. Pas d'envoi de photo depuis l'appareil : le stockage de fichiers Firebase demande le forfait payant Blaze.
- Amis (provisoire) : on s'ajoute avec un code ami de 6 caractères, pas par pseudo ni par e-mail. Un ami voit notre pseudo, notre photo, notre vitrine et le nombre de cartes de notre collection.
- Échanges (provisoire) : on peut demander n'importe quelle carte de la collection d'un ami (ses amis peuvent la lire), pas seulement ses doubles, et une carte contre une carte seulement. Pas de limite au nombre d'échanges ni de condition de rareté (une Commune contre une Secrète est possible si l'ami accepte).
- Défi du jour (provisoire) : 1 booster bonus pour la première victoire du jour, decks de 20 cartes tirés parmi toutes les cartes jouables, six variantes d'exemple dans `data/defi.json` (moyenne ou main de départ changées). Les défaites ne coûtent rien et on peut recommencer autant qu'on veut.
- Garantie de rareté : désactivée par Mity le 2026-09-30, on en reparlera. Pour la remettre, ajouter dans `data/boosters.json` un bloc `"garantie": { "rarete_min": "Alternative Full Art", "tous_les": 10 }`. Sur Full Art ou mieux, elle ne servirait presque jamais (une Full Art ou mieux sort à peu près dans un booster sur deux).
- Sons (provisoires) : fabriqués par synthèse (`outils/generer-sons.py`). Pour de vrais sons, remplacer les fichiers de `assets/sons/` en gardant leurs noms.
- Succès (provisoire) : 14 succès d'exemple dans `data/succes.json`, sans récompense pour l'instant. Faut-il une récompense (boosters, photo de profil, dos de carte) ?
- Statistiques de combat : une partie abandonnée ne compte pas (ni défaite, ni quête). Faut-il la compter comme une défaite ?
- Retours des joueurs (étape 19, demandée par Mity le 30/09/2026) : on peut envoyer un retour sans compte, pour que les testeurs sur téléphone (où la connexion Google n'arrive qu'à l'étape 14) puissent le faire. Les règles limitent la taille des messages, mais rien n'empêche quelqu'un d'en envoyer beaucoup : si ça arrive, on pourra exiger un compte.
- Éditeur de cartes (demandé par Mity le 02/10/2026) : les cartes modifiées dans l'appli sont en ligne seulement, pas dans `data/cartes/` ni dans Figma, alors que GornSoup voulait que la vie et l'attaque vivent dans `personnages.json`. Faut-il recopier régulièrement les cartes en ligne dans le dépôt ? Les illustrations envoyées depuis l'éditeur sont gardées en texte dans Firestore (faute de Firebase Storage, qui demande le forfait Blaze) : chaque joueur les télécharge toutes à chaque lancement (environ 50 à 100 Ko par photo), sans copie sur l'appareil. Pour la version publiée, mettre les images définitives dans `assets/cartes/` ?
- Parties en ligne (étape 11, provisoire) : +30 points par victoire, −20 par défaite, jamais sous zéro ; victoire réclamable après 5 minutes sans jouer de l'adversaire ; abandon et temps écoulé comptent comme une défaite, au classement comme dans l'historique, les quêtes et les succès ; la victoire de l'autre compte aussi, sauf pour les succès de victoire parfaite ou rapide. Pas de niveau pour jumeler les joueurs (le premier qui attend), pas de saisons : faut-il ?
- Parties en ligne, triche : sans serveur (le forfait gratuit de Firebase n'a pas de Cloud Functions), chaque appareil reçoit les deux decks et la graine du hasard pour rejouer la partie. Quelqu'un qui fouille le code peut donc connaître la main et la pioche de l'autre ; il peut aussi faire annuler une partie qu'il va perdre en envoyant un coup interdit (une partie annulée ne compte pas). Pour l'empêcher, il faudrait le forfait Blaze, payant à l'usage, avec une fonction qui garde les cartes cachées et vérifie les coups. Le faire avant la publication ?
- Recyclage (étape 18) : combien de points rapporte une carte selon sa rareté, combien coûte un booster, et peut-on recycler autre chose que les doubles ?

## Technique

- Plateforme : web et mobile, avec Expo (React Native), décidé le 30/09/2026.
- Hébergement et base de données (comptes Google, collection, classement).
