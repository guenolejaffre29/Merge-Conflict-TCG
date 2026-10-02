# Rapport d'équilibrage

Produit par `npm run equilibrage` (outil de l'étape 16) : 8000 parties ordinateur contre ordinateur, decks tirés au hasard, graine 1, 174 s. Se relance après chaque changement de `data/`.

- Parties terminées : 7963 (37 arrêtées faute de fin).
- Victoires du joueur qui commence : 34.5 %.
- Durée moyenne : 38.2 tours (les tours des deux joueurs comptent).
- Cartes hors de la zone d'équilibre : 54 sur 83.

Comment lire : « Victoires du deck » est le taux de victoire des decks qui contiennent la carte ; une carte équilibrée est autour de 50 %. Une carte est signalée quand l'écart dépasse deux fois l'incertitude (2 points au moins). « Victoires quand jouée » est plus haut pour toutes les cartes (le joueur qui mène pose plus de cartes) : il sert à comparer les cartes entre elles. « Jouée » : parties où la carte a été posée ou lancée, parmi celles où elle était dans le deck. « Effet utilisé » : parmi les parties où elle a été jouée.

## Personnages

| Carte | Vie / attaque | Victoires du deck | Victoires quand jouée | Jouée | Effet utilisé | Avis |
| --- | --- | --- | --- | --- | --- | --- |
| Sixteven | 1 / 1 | 55.3 % | 41.6 % | 76.1 % | 49.5 % | trop forte |
| Godeux | 3 / 2 | 54.7 % | 49.8 % | 90.2 % | 62.4 % | trop forte |
| Samuel | 3 / 2 | 54.5 % | 49.8 % | 90.2 % | 49.2 % | trop forte |
| Fleurquin | 3 / 2 | 54.1 % | 49.8 % | 91.2 % | 32.4 % | trop forte |
| Tonin Aviateur | 3 / 2 | 53.9 % | 49.1 % | 90.4 % | 11.5 % | trop forte |
| Tuffigo en arrêt | 5 / 0 | 53.7 % | 40.1 % | 76.8 % | 69.6 % | trop forte |
| Général Kamp | 3 / 2 | 53.5 % | 48.5 % | 90.1 % | 9.6 % | trop forte |
| Staddon | 3 / 0 | 53.3 % | 37.3 % | 73.9 % | 63.6 % | trop forte |
| T-shirt de Roirand | 3 / 2 | 53.1 % | 48.4 % | 90.6 % | 18.9 % | trop forte |
| Lamari | 3 / 0 | 52.9 % | 37.8 % | 74.7 % | 66.6 % | trop forte |
| Gaynolé | 3 / 2 | 52.9 % | 48.1 % | 90.6 % | 0.0 % | trop forte |
| Baudont | 3 / 2 | 52.7 % | 47.9 % | 90.5 % | 0.1 % | trop forte |
| Roirand | 3 / 0 | 52.7 % | 38.9 % | 76.9 % | 0.0 % | trop forte |
| Pham à Chypre | 3 / 2 | 52.6 % | 47.5 % | 90.2 % | 0.0 % | trop forte |
| Quilan | 3 / 2 | 52.6 % | 47.6 % | 90.4 % | 0.0 % | trop forte |
| Lalande DE | 4 / 2 | 52.5 % | 50.5 % | 95.8 % | 3.1 % | trop forte |
| Roussas | 3 / 2 | 52.5 % | 47.4 % | 90.3 % | 0.0 % | trop forte |
| Lemaître | 3 / 2 | 52.3 % | 47.4 % | 90.3 % | 2.1 % | trop forte |
| Mathis | 4 / 2 | 52.1 % | 49.6 % | 94.9 % | 0.0 % | trop forte |
| Tonin Conteur | 3 / 2 | 52.0 % | 47.0 % | 90.2 % | 2.1 % | trop forte |
| Le Sommier | 3 / 2 | 52.0 % | 47.1 % | 90.6 % | 0.0 % | trop forte |
| Tuffigo | 3 / 2 | 52.0 % | 47.1 % | 90.2 % | 23.7 % | trop forte |
| Maire de ScrumCity | 3 / 2 | 52.0 % | 46.9 % | 90.3 % | 1.1 % | équilibrée |
| Kamp | 3 / 2 | 51.9 % | 47.0 % | 90.3 % | 1.6 % | équilibrée |
| Kerballec | 3 / 2 | 51.9 % | 47.3 % | 91.1 % | 0.0 % | équilibrée |
| Lelain | 4 / 2 | 51.8 % | 49.8 % | 95.7 % | 0.0 % | équilibrée |
| Etanyahou | 3 / 2 | 51.8 % | 46.6 % | 90.0 % | 0.0 % | équilibrée |
| Edward Torvalds | 3 / 2 | 51.8 % | 46.9 % | 90.6 % | 16.4 % | équilibrée |
| Tonin DE | 3 / 2 | 51.8 % | 47.1 % | 90.9 % | 3.6 % | équilibrée |
| Naert | 3 / 2 | 51.7 % | 46.9 % | 90.6 % | 3.5 % | équilibrée |
| Tibermacine | 4 / 2 | 51.6 % | 49.1 % | 94.9 % | 0.0 % | équilibrée |
| Raut | 3 / 2 | 51.6 % | 46.4 % | 90.0 % | 1.3 % | équilibrée |
| Godin | 3 / 2 | 51.5 % | 46.5 % | 90.2 % | 0.0 % | équilibrée |
| Merciol | 4 / 2 | 51.5 % | 49.4 % | 95.8 % | 0.0 % | équilibrée |
| Lolive | 3 / 2 | 51.5 % | 46.4 % | 90.4 % | 4.5 % | équilibrée |
| Raut en CDI | 3 / 0 | 51.4 % | 35.0 % | 74.3 % | 62.9 % | équilibrée |
| Pham | 3 / 2 | 51.4 % | 46.7 % | 90.9 % | 1.4 % | équilibrée |
| Reda | 3 / 2 | 51.3 % | 46.7 % | 91.1 % | 0.0 % | équilibrée |
| Lalande | 3 / 2 | 51.3 % | 46.1 % | 90.3 % | 2.3 % | équilibrée |
| Ndreveloarisoa | 3 / 2 | 51.2 % | 45.9 % | 90.0 % | 0.0 % | équilibrée |
| LA Maître | 3 / 2 | 51.2 % | 46.2 % | 90.6 % | 6.9 % | équilibrée |
| Papa Nours | 4 / 2 | 51.2 % | 49.0 % | 95.6 % | 0.0 % | équilibrée |
| Le Sommer | 3 / 2 | 51.0 % | 46.5 % | 91.2 % | 12.9 % | équilibrée |
| Evenas | 3 / 2 | 51.0 % | 46.3 % | 91.2 % | 1.2 % | équilibrée |
| Kerbellec | 3 / 2 | 51.0 % | 46.1 % | 90.6 % | 0.0 % | équilibrée |
| Tonin | 4 / 2 | 50.9 % | 48.6 % | 95.6 % | 0.0 % | équilibrée |
| Bouchelaghem | 3 / 2 | 50.8 % | 46.2 % | 91.1 % | 6.5 % | équilibrée |
| Lemonnier | 3 / 2 | 50.8 % | 45.7 % | 90.5 % | 0.0 % | équilibrée |
| Munoz | 4 / 2 | 50.8 % | 48.4 % | 95.4 % | 0.0 % | équilibrée |
| C’est trivial | 4 / 2 | 50.6 % | 48.5 % | 95.7 % | 0.0 % | équilibrée |

## Sorts

| Carte | Vie / attaque | Victoires du deck | Victoires quand jouée | Jouée | Effet utilisé | Avis |
| --- | --- | --- | --- | --- | --- | --- |
| Moins de budget pour l'éducation | sort | 54.1 % | 48.0 % | 88.2 % | 100.0 % | trop forte |
| Godin corrige l’évaluation | sort | 48.5 % | 0.0 % | 0.0 % | – | équilibrée |
| Conseil de discipline | sort | 47.7 % | 28.3 % | 71.3 % | 100.0 % | trop faible |
| Stage | sort | 47.4 % | 11.6 % | 58.2 % | 100.0 % | trop faible |
| 3 SAÉ à rendre dans la semaine | sort | 47.3 % | 12.0 % | 58.6 % | 100.0 % | trop faible |
| Partage de co | sort | 47.3 % | 40.3 % | 18.1 % | 100.0 % | trop faible |
| Meilleur CV (Toton) | sort | 47.3 % | 13.8 % | 59.4 % | 100.0 % | trop faible |
| Lendemain de soirée | sort | 47.2 % | 42.3 % | 89.0 % | 100.0 % | trop faible |
| Alternance | sort | 47.2 % | 11.6 % | 57.9 % | 100.0 % | trop faible |
| Semestre à l’étranger | sort | 47.1 % | 0.0 % | 0.0 % | – | trop faible |
| SoWeSign | sort | 47.1 % | 20.4 % | 62.7 % | 100.0 % | trop faible |
| Encore une question en amphi | sort | 47.0 % | 1.2 % | 48.4 % | 100.0 % | trop faible |
| Fin des cours à 19h | sort | 46.9 % | 12.4 % | 58.8 % | 100.0 % | trop faible |
| Enceinte dans l’amphi | sort | 46.9 % | 1.4 % | 52.1 % | 100.0 % | trop faible |
| Travaux à l’IUT | sort | 46.8 % | 1.2 % | 52.3 % | 100.0 % | trop faible |
| Kiosque pour Florence Henry | sort | 46.6 % | 5.5 % | 54.6 % | 100.0 % | trop faible |
| Nuit Blanche | sort | 46.5 % | 26.1 % | 70.5 % | 100.0 % | trop faible |
| Queue du RU | sort | 46.5 % | 0.0 % | 0.0 % | – | trop faible |
| RU | sort | 46.4 % | 40.2 % | 17.8 % | 100.0 % | trop faible |
| Intervenant de com | sort | 46.4 % | 61.1 % | 25.5 % | 100.0 % | trop faible |
| Token Claude | sort | 46.4 % | 12.4 % | 59.4 % | 100.0 % | trop faible |
| Rattrapage | sort | 46.3 % | 13.2 % | 5.3 % | 100.0 % | trop faible |
| Absence injustifiée | sort | 46.3 % | 26.4 % | 71.5 % | 100.0 % | trop faible |
| Révision le matin même | sort | 46.3 % | 11.2 % | 58.9 % | 100.0 % | trop faible |
| Multiprise | sort | 46.2 % | 11.1 % | 58.9 % | 100.0 % | trop faible |
| Plus de café en salle des profs | sort | 46.1 % | 0.0 % | 0.0 % | – | trop faible |
| Grève de RU | sort | 46.1 % | 28.9 % | 75.3 % | 100.0 % | trop faible |
| Barème révisé | sort | 46.0 % | 12.5 % | 59.9 % | 100.0 % | trop faible |
| Absence justifiée | sort | 46.0 % | 11.1 % | 59.0 % | 100.0 % | trop faible |
| Panne de Claude | sort | 45.8 % | 11.4 % | 59.8 % | 100.0 % | trop faible |
| Twix au distrib’ | sort | 45.7 % | 11.4 % | 59.8 % | 100.0 % | trop faible |
| Eduroam | sort | 45.7 % | 0.0 % | 0.0 % | – | trop faible |
| ESP 32 | sort | 45.0 % | 0.0 % | 0.0 % | – | trop faible |
