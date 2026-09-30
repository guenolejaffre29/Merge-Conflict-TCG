# Les cartes

## Personnages

Liste complète : [data/cartes/personnages.json](../data/cartes/personnages.json) (48 cartes).

Chaque personnage a :

- un **identifiant** (`id`) stable, qui ne change jamais ;
- un **nom** ;
- une **vie** et une **attaque** (pas encore définies, sauf Tuffigo en arrêt : 3 / 0) ;
- un **effet**, avec un nom et un texte, utilisable une fois par partie ;
- un marqueur **secrète** ;
- une courte **description** humoristique.

Cartes secrètes : Général Kamp, Edward Torvalds, Tonin DE, T-shirt de Roirand, Tuffigo en arrêt, C'est trivial, LA Maître, Samuel, et les quatre créateurs (Mathis, Etanyahou, Sixteven, Hétéroouieau).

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

Commune, Holographique, Full Art, Alternative, Alternative Full Art, Secrète. Probabilités dans [data/boosters.json](../data/boosters.json).
