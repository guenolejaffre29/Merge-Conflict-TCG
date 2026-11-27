# Les cartes

## Personnages

Liste complète : [data/cartes/personnages.json](../data/cartes/personnages.json) (50 cartes), alignée sur la version du 1er octobre 2026 du document de conception.

Chaque personnage a :

- un **identifiant** (`id`) stable, qui ne change jamais ;
- un **nom** ;
- une **vie** et une **attaque** (réglées par l'outil d'équilibrage, voir [rapport-equilibrage.md](rapport-equilibrage.md)) ;
- un **effet**, avec un nom et un texte, utilisable une fois par partie ;
- ses **raretés** (`raretes`) : les raretés dans lesquelles la carte existe ;
- une courte **description** humoristique.

Chaque prof n'existe que dans certaines raretés :

| Raretés | Cartes |
| --- | --- |
| Commune, Holographique, Full Art | Les profs « de base » : Kamp, Staddon, Le Sommer, Baudont, Lolive, Tonin, Godin, Naert, Roirand, Bouchelaghem, Kerbellec, Tuffigo, Raut, Tibermacine, Evenas, Fleurquin, Lalande, Lemonnier, Lemaître, Lamari, Munoz, Ndreveloarisoa, Merciol, Lelain, Quilan, Pham, Roussas |
| Alternative, Alternative Full Art | Les versions alternatives : Le Sommier, Maire de ScrumCity, Tonin Aviateur, Tonin Conteur, Godeux, Kerballec, Raut en CDI, Lalande DE, Papa Nours, Pham à Chypre |
| Secrète (toujours Full Art) | Général Kamp, Edward Torvalds, Reda, Tonin DE, T-shirt de Roirand, Tuffigo en arrêt, C'est trivial, LA Maître, Samuel, Le Hockeyeur |
| Légendaire (Full Art, plus rare que Secrète) | Les quatre créateurs : Mathis, Etanyahou, Sixteven, Gaynolé |

Une carte secrète est une carte qui n'existe qu'en Secrète ou Légendaire.

## Sorts

Liste complète : [data/cartes/sorts.json](../data/cartes/sorts.json) (33 cartes), rangées en cinq catégories :

| Catégorie | Exemples |
| --- | --- |
| Action sur la moyenne (`moyenne`) | Alternance +2, Lendemain de soirée -2, Conseil de discipline |
| Action sur les actions (`actions`) | Multiprise +1, Token Claude +1, Panne de Claude -1 |
| Action sur les bancs adverses (`bancs_adverses`) | Grève de RU, SoWeSign, Travaux à l'IUT |
| Action sur ses bancs (`ses_bancs`) | RU +1 vie, Partage de co, Intervenant de com |
| Autres (`autres`) | ESP 32, Eduroam, Rattrapage, Queue du RU |

Dans le document de départ, les sorts sont colorés : bleu pour un bonus, rouge pour un malus, vert pour un effet au choix. Le champ `type` des données (`bonus`, `malus`, `au_choix`) a été déduit du texte de l'effet, pas des couleurs : il est à vérifier, et vaut `null` quand le texte ne permet pas de trancher.

Vocabulaire : la salle de classe est le premier banc (les attaquants), la salle des profs le deuxième banc.

## Raretés

Commune, Holographique, Full Art, Alternative, Alternative Full Art, Secrète, Légendaire. Probabilités dans [data/boosters.json](../data/boosters.json).

Un booster tire d'abord la rareté de chaque carte, puis une carte au hasard parmi celles qui existent dans cette rareté. Les sorts existent dans les raretés de `raretes_des_sorts` (Commune, Holographique et Full Art seulement, demande de GornSoup du 2 octobre).

Dans l'onglet Boosters, Légendaire n'est pas affichée : ses chances sont comptées avec Secrète (0,5 % et 1 %). Dans le catalogue, une carte secrète n'apparaît qu'une fois obtenue.

Légendaire n'a pas de chance propre dans le document : provisoirement, elle prend 0,1 % (0,2 % pour la dernière carte) sur les 0,5 % (1 %) de Secrète, qui passe à 0,4 % (0,8 %).
