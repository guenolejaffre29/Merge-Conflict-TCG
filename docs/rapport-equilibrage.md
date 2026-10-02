# Rapport d'équilibrage

Produit par `npm run equilibrage` (outil de l'étape 16) : 8000 parties ordinateur contre ordinateur, decks tirés au hasard, graine 1, 97 s. Se relance après chaque changement de `data/`.

- Parties terminées : 7953 (47 arrêtées faute de fin).
- Victoires du joueur qui commence : 50.2 %.
- Durée moyenne : 38.5 tours (les tours des deux joueurs comptent).
- Cartes hors de la zone d'équilibre : 31 sur 83.

Comment lire : « Victoires du deck » est le taux de victoire des decks qui contiennent la carte ; une carte équilibrée est autour de 50 %. Une carte est signalée quand l'écart dépasse deux fois l'incertitude (2 points au moins). « Victoires quand jouée » est plus haut pour toutes les cartes (le joueur qui mène pose plus de cartes) : il sert à comparer les cartes entre elles. « Jouée » : parties où la carte a été posée ou lancée, parmi celles où elle était dans le deck. « Effet utilisé » : parmi les parties où elle a été jouée.

## Personnages

| Carte | Vie / attaque | Victoires du deck | Victoires quand jouée | Jouée | Effet utilisé | Avis |
| --- | --- | --- | --- | --- | --- | --- |
| Lamari | 3 / 0 | 53.5 % | 41.8 % | 77.9 % | 73.1 % | trop forte |
| Staddon | 3 / 0 | 52.8 % | 40.0 % | 77.6 % | 72.1 % | trop forte |
| Godeux | 3 / 2 | 52.7 % | 49.1 % | 92.6 % | 64.9 % | trop forte |
| Sixteven | 1 / 1 | 52.3 % | 40.4 % | 78.2 % | 48.3 % | trop forte |
| Merciol | 4 / 2 | 52.2 % | 50.6 % | 96.4 % | 0.0 % | trop forte |
| Mathis | 4 / 2 | 52.0 % | 50.0 % | 96.0 % | 0.0 % | équilibrée |
| C’est trivial | 4 / 2 | 51.9 % | 50.0 % | 95.9 % | 0.0 % | équilibrée |
| Samuel | 3 / 2 | 51.8 % | 48.3 % | 92.5 % | 52.9 % | équilibrée |
| Lalande DE | 4 / 2 | 51.7 % | 50.1 % | 96.6 % | 4.5 % | équilibrée |
| LA Maître | 3 / 2 | 51.6 % | 47.8 % | 92.1 % | 7.8 % | équilibrée |
| Tonin DE | 3 / 2 | 51.5 % | 47.3 % | 91.7 % | 5.9 % | équilibrée |
| Roirand | 3 / 0 | 51.5 % | 40.0 % | 79.3 % | 0.0 % | équilibrée |
| Quilan | 3 / 2 | 51.5 % | 47.3 % | 91.7 % | 0.0 % | équilibrée |
| Lemaître | 3 / 2 | 51.4 % | 47.6 % | 92.4 % | 2.1 % | équilibrée |
| Lalande | 3 / 2 | 51.4 % | 47.4 % | 91.7 % | 3.7 % | équilibrée |
| Tonin Aviateur | 3 / 2 | 51.3 % | 47.3 % | 91.9 % | 11.8 % | équilibrée |
| Général Kamp | 3 / 2 | 51.2 % | 47.6 % | 92.6 % | 8.2 % | équilibrée |
| Kamp | 3 / 2 | 51.2 % | 47.3 % | 92.1 % | 1.9 % | équilibrée |
| Munoz | 4 / 2 | 51.2 % | 49.4 % | 96.3 % | 0.0 % | équilibrée |
| Tonin | 4 / 2 | 51.1 % | 49.5 % | 96.7 % | 0.0 % | équilibrée |
| T-shirt de Roirand | 3 / 2 | 51.1 % | 47.8 % | 93.2 % | 19.7 % | équilibrée |
| Gaynolé | 3 / 2 | 51.0 % | 46.9 % | 91.7 % | 0.0 % | équilibrée |
| Tuffigo en arrêt | 5 / 0 | 50.9 % | 39.0 % | 79.3 % | 64.2 % | équilibrée |
| Tonin Conteur | 3 / 2 | 50.9 % | 46.7 % | 91.4 % | 2.6 % | équilibrée |
| Baudont | 3 / 2 | 50.9 % | 46.7 % | 91.7 % | 0.1 % | équilibrée |
| Lelain | 4 / 2 | 50.9 % | 49.3 % | 96.6 % | 0.0 % | équilibrée |
| Le Sommier | 3 / 2 | 50.8 % | 46.7 % | 91.9 % | 0.0 % | équilibrée |
| Edward Torvalds | 3 / 2 | 50.8 % | 47.0 % | 92.2 % | 16.4 % | équilibrée |
| Tibermacine | 4 / 2 | 50.7 % | 49.0 % | 96.2 % | 0.0 % | équilibrée |
| Tuffigo | 3 / 2 | 50.7 % | 46.6 % | 91.7 % | 29.3 % | équilibrée |
| Etanyahou | 3 / 2 | 50.5 % | 46.7 % | 91.9 % | 0.0 % | équilibrée |
| Raut en CDI | 3 / 0 | 50.3 % | 36.4 % | 77.0 % | 69.4 % | équilibrée |
| Pham | 3 / 2 | 50.2 % | 46.3 % | 92.2 % | 1.3 % | équilibrée |
| Lolive | 3 / 2 | 50.1 % | 46.4 % | 92.8 % | 6.0 % | équilibrée |
| Reda | 3 / 2 | 50.1 % | 45.9 % | 91.9 % | 0.0 % | équilibrée |
| Papa Nours | 4 / 2 | 50.1 % | 48.3 % | 96.4 % | 0.0 % | équilibrée |
| Maire de ScrumCity | 3 / 2 | 50.0 % | 46.3 % | 92.6 % | 0.5 % | équilibrée |
| Kerballec | 3 / 2 | 49.9 % | 45.8 % | 92.1 % | 0.0 % | équilibrée |
| Le Sommer | 3 / 2 | 49.7 % | 45.9 % | 92.2 % | 11.9 % | équilibrée |
| Roussas | 3 / 2 | 49.7 % | 45.4 % | 91.4 % | 0.0 % | équilibrée |
| Fleurquin | 3 / 1 | 49.7 % | 38.9 % | 81.3 % | 40.1 % | équilibrée |
| Naert | 3 / 2 | 49.6 % | 45.5 % | 92.1 % | 3.0 % | équilibrée |
| Godin | 3 / 2 | 49.5 % | 45.6 % | 92.6 % | 0.0 % | équilibrée |
| Ndreveloarisoa | 3 / 2 | 49.5 % | 45.4 % | 92.1 % | 0.0 % | équilibrée |
| Pham à Chypre | 3 / 2 | 49.5 % | 45.5 % | 92.2 % | 0.0 % | équilibrée |
| Bouchelaghem | 3 / 2 | 49.3 % | 45.2 % | 92.2 % | 5.8 % | équilibrée |
| Kerbellec | 3 / 2 | 49.2 % | 45.0 % | 91.8 % | 0.0 % | équilibrée |
| Lemonnier | 3 / 2 | 49.0 % | 45.1 % | 92.6 % | 0.0 % | équilibrée |
| Evenas | 3 / 2 | 48.8 % | 45.0 % | 92.6 % | 1.7 % | équilibrée |
| Raut | 3 / 2 | 48.3 % | 44.3 % | 92.5 % | 2.0 % | équilibrée |

## Sorts

| Carte | Vie / attaque | Victoires du deck | Victoires quand jouée | Jouée | Effet utilisé | Avis |
| --- | --- | --- | --- | --- | --- | --- |
| Moins de budget pour l'éducation | sort | 54.9 % | 50.0 % | 90.0 % | 100.0 % | trop forte |
| Révision le matin même | sort | 53.7 % | 53.3 % | 99.0 % | 100.0 % | trop forte |
| Intervenant de com | sort | 53.6 % | 53.2 % | 98.9 % | 100.0 % | trop forte |
| SoWeSign | sort | 53.5 % | 35.6 % | 65.6 % | 100.0 % | trop forte |
| 3 SAÉ à rendre dans la semaine | sort | 53.4 % | 53.0 % | 99.1 % | 100.0 % | trop forte |
| Multiprise | sort | 53.3 % | 53.0 % | 99.2 % | 100.0 % | trop forte |
| Token Claude | sort | 52.8 % | 52.4 % | 99.0 % | 100.0 % | trop forte |
| Barème révisé | sort | 52.6 % | 52.3 % | 99.1 % | 100.0 % | trop forte |
| Eduroam | sort | 52.4 % | 52.2 % | 99.2 % | 100.0 % | trop forte |
| Fin des cours à 19h | sort | 52.3 % | 51.9 % | 99.0 % | 100.0 % | trop forte |
| Twix au distrib’ | sort | 52.3 % | 51.9 % | 99.1 % | 100.0 % | trop forte |
| Panne de Claude | sort | 51.9 % | 51.6 % | 99.2 % | 100.0 % | équilibrée |
| Grève de RU | sort | 50.4 % | 46.5 % | 92.6 % | 100.0 % | équilibrée |
| Partage de co | sort | 49.8 % | 49.8 % | 97.6 % | 100.0 % | équilibrée |
| Enceinte dans l’amphi | sort | 49.2 % | 44.4 % | 91.3 % | 100.0 % | équilibrée |
| RU | sort | 48.8 % | 49.0 % | 97.4 % | 100.0 % | équilibrée |
| Godin corrige l’évaluation | sort | 48.4 % | 0.0 % | 0.0 % | – | équilibrée |
| Rattrapage | sort | 48.2 % | 47.8 % | 99.0 % | 100.0 % | équilibrée |
| ESP 32 | sort | 48.0 % | 47.4 % | 99.0 % | 100.0 % | trop faible |
| Travaux à l’IUT | sort | 48.0 % | 43.1 % | 91.3 % | 100.0 % | trop faible |
| Semestre à l’étranger | sort | 46.3 % | 46.2 % | 97.9 % | 100.0 % | trop faible |
| Encore une question en amphi | sort | 45.9 % | 3.4 % | 49.2 % | 100.0 % | trop faible |
| Lendemain de soirée | sort | 45.8 % | 45.5 % | 99.2 % | 100.0 % | trop faible |
| Meilleur CV (Toton) | sort | 45.8 % | 45.3 % | 98.8 % | 100.0 % | trop faible |
| Plus de café en salle des profs | sort | 45.6 % | 45.2 % | 99.2 % | 100.0 % | trop faible |
| Kiosque pour Florence Henry | sort | 45.5 % | 8.1 % | 56.6 % | 100.0 % | trop faible |
| Queue du RU | sort | 45.2 % | 39.7 % | 90.9 % | 100.0 % | trop faible |
| Absence justifiée | sort | 45.1 % | 44.6 % | 99.0 % | 100.0 % | trop faible |
| Nuit Blanche | sort | 44.8 % | 44.5 % | 99.0 % | 100.0 % | trop faible |
| Absence injustifiée | sort | 44.6 % | 44.0 % | 99.0 % | 100.0 % | trop faible |
| Conseil de discipline | sort | 44.5 % | 44.0 % | 99.1 % | 100.0 % | trop faible |
| Alternance | sort | 44.3 % | 44.0 % | 99.2 % | 100.0 % | trop faible |
| Stage | sort | 44.1 % | 43.7 % | 99.1 % | 100.0 % | trop faible |
