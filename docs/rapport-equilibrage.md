# Rapport d'équilibrage

Produit par `npm run equilibrage` (outil de l'étape 16) : 8000 parties ordinateur contre ordinateur, decks tirés au hasard, graine 1, 87 s. Se relance après chaque changement de `data/`.

- Parties terminées : 8000 (0 arrêtées faute de fin).
- Victoires du joueur qui commence : 53.1 %.
- Durée moyenne : 15.5 tours (les tours des deux joueurs comptent).
- Cartes hors de la zone d'équilibre : 32 sur 76.

Comment lire : « Victoires du deck » est le taux de victoire des decks qui contiennent la carte ; une carte équilibrée est autour de 50 %. Une carte est signalée quand l'écart dépasse deux fois l'incertitude (2 points au moins). « Victoires quand jouée » est plus haut pour toutes les cartes (le joueur qui mène pose plus de cartes) : il sert à comparer les cartes entre elles. « Jouée » : parties où la carte a été posée ou lancée, parmi celles où elle était dans le deck. « Effet utilisé » : parmi les parties où elle a été jouée.

## Personnages

| Carte | Vie / attaque | Victoires du deck | Victoires quand jouée | Jouée | Effet utilisé | Avis |
| --- | --- | --- | --- | --- | --- | --- |
| Papa Nours | 8 / 3 | 64.3 % | 70.5 % | 68.7 % | 0.0 % | trop forte |
| Sixteven | 1 / 1 | 57.1 % | 59.9 % | 47.0 % | 87.0 % | trop forte |
| Raut | 5 / 2 | 56.9 % | 56.0 % | 68.0 % | 71.5 % | trop forte |
| Lamari | 3 / 0 | 55.0 % | 53.8 % | 47.7 % | 97.0 % | trop forte |
| Staddon | 3 / 0 | 55.0 % | 52.8 % | 46.9 % | 97.5 % | trop forte |
| Tibermacine | 5 / 2 | 54.8 % | 54.0 % | 68.5 % | 0.0 % | trop forte |
| Edward Torvalds | 4 / 2 | 54.1 % | 52.7 % | 66.9 % | 82.9 % | trop forte |
| Merciol | 6 / 2 | 53.9 % | 52.9 % | 68.1 % | 0.0 % | trop forte |
| Etanyahou | 5 / 2 | 53.5 % | 51.9 % | 68.0 % | 0.0 % | trop forte |
| Pham à Chypre | 5 / 2 | 53.1 % | 50.6 % | 67.6 % | 0.0 % | trop forte |
| Maire de ScrumCity | 5 / 2 | 52.6 % | 51.0 % | 67.3 % | 74.7 % | trop forte |
| Tonin Aviateur | 4 / 2 | 52.2 % | 48.4 % | 64.9 % | 61.3 % | trop forte |
| Tonin Conteur | 3 / 2 | 51.6 % | 46.2 % | 59.3 % | 89.1 % | équilibrée |
| Baudont | 5 / 2 | 51.5 % | 48.6 % | 66.9 % | 48.6 % | équilibrée |
| Lalande DE | 3 / 2 | 51.4 % | 46.1 % | 59.4 % | 87.6 % | équilibrée |
| T-shirt de Roirand | 3 / 2 | 51.3 % | 46.3 % | 58.9 % | 85.5 % | équilibrée |
| Bouchelaghem | 4 / 2 | 51.3 % | 46.8 % | 66.5 % | 81.1 % | équilibrée |
| Kamp | 3 / 2 | 51.2 % | 46.4 % | 59.5 % | 84.1 % | équilibrée |
| Fleurquin | 3 / 2 | 51.0 % | 46.8 % | 59.2 % | 47.7 % | équilibrée |
| Lalande | 3 / 1 | 50.8 % | 43.2 % | 53.5 % | 94.0 % | équilibrée |
| Tonin | 4 / 2 | 50.6 % | 47.0 % | 65.4 % | 76.5 % | équilibrée |
| Le Sommer | 4 / 2 | 50.6 % | 45.3 % | 65.8 % | 82.9 % | équilibrée |
| Lolive | 3 / 2 | 50.5 % | 45.0 % | 60.8 % | 88.4 % | équilibrée |
| Roirand | 3 / 0 | 50.4 % | 40.1 % | 46.7 % | 0.0 % | équilibrée |
| Tonin DE | 3 / 2 | 50.3 % | 44.7 % | 59.4 % | 91.8 % | équilibrée |
| Kerbellec | 4 / 2 | 50.2 % | 45.6 % | 66.2 % | 81.0 % | équilibrée |
| Gaynolé | 3 / 2 | 49.6 % | 42.4 % | 60.7 % | 84.3 % | équilibrée |
| Naert | 4 / 2 | 49.6 % | 45.5 % | 66.5 % | 80.6 % | équilibrée |
| Lemaître | 3 / 2 | 49.6 % | 42.6 % | 59.9 % | 88.2 % | équilibrée |
| Général Kamp | 4 / 2 | 49.5 % | 44.8 % | 65.7 % | 10.3 % | équilibrée |
| Pham | 4 / 2 | 49.3 % | 44.4 % | 65.8 % | 80.4 % | équilibrée |
| Quilan | 3 / 2 | 49.2 % | 43.0 % | 59.1 % | 88.4 % | équilibrée |
| Mathis | 4 / 2 | 49.2 % | 45.0 % | 65.9 % | 0.0 % | équilibrée |
| Roussas | 4 / 2 | 49.0 % | 44.0 % | 66.7 % | 0.0 % | équilibrée |
| LA Maître | 3 / 1 | 48.8 % | 41.6 % | 51.0 % | 95.6 % | équilibrée |
| C’est trivial | 4 / 2 | 48.7 % | 44.2 % | 65.3 % | 0.0 % | équilibrée |
| Godeux | 1 / 1 | 48.7 % | 35.5 % | 46.3 % | 84.5 % | équilibrée |
| Evenas | 4 / 2 | 48.7 % | 44.6 % | 66.3 % | 79.9 % | équilibrée |
| Le Hockeyeur | 3 / 2 | 48.5 % | 40.9 % | 58.5 % | 0.0 % | équilibrée |
| Munoz | 4 / 2 | 48.4 % | 43.3 % | 67.0 % | 0.0 % | équilibrée |
| Kerballec | 3 / 2 | 48.2 % | 41.6 % | 59.9 % | 88.6 % | équilibrée |
| Godin | 3 / 2 | 48.2 % | 40.7 % | 59.7 % | 87.5 % | équilibrée |
| Le Lain | 4 / 2 | 48.2 % | 43.4 % | 64.8 % | 0.0 % | équilibrée |

## Sorts

| Carte | Vie / attaque | Victoires du deck | Victoires quand jouée | Jouée | Effet utilisé | Avis |
| --- | --- | --- | --- | --- | --- | --- |
| Moins de budget pour l'éducation | sort | 61.4 % | 65.6 % | 70.6 % | 100.0 % | trop forte |
| SoWeSign | sort | 51.5 % | 41.5 % | 42.4 % | 100.0 % | équilibrée |
| Lendemain de soirée | sort | 50.0 % | 98.5 % | 28.6 % | 100.0 % | équilibrée |
| Godin corrige l’évaluation | sort | 49.9 % | 0.0 % | 0.0 % | – | équilibrée |
| Multiprise | sort | 48.9 % | 23.1 % | 0.3 % | 100.0 % | équilibrée |
| Grève de RU | sort | 48.8 % | 49.2 % | 42.7 % | 100.0 % | équilibrée |
| Fin des cours à 19h | sort | 48.7 % | 11.1 % | 0.2 % | 100.0 % | équilibrée |
| Intervenant de com | sort | 48.7 % | 73.1 % | 14.8 % | 100.0 % | équilibrée |
| Token Claude | sort | 48.7 % | 15.4 % | 0.3 % | 100.0 % | équilibrée |
| Plus de café en salle des profs | sort | 48.6 % | 0.0 % | 0.0 % | – | équilibrée |
| Encore une question en amphi | sort | 48.5 % | 23.3 % | 17.8 % | 100.0 % | équilibrée |
| Barème révisé | sort | 48.3 % | 26.7 % | 0.4 % | 100.0 % | équilibrée |
| Travaux à l’IUT | sort | 48.2 % | 22.2 % | 0.2 % | 100.0 % | équilibrée |
| Kiosque pour Florence Henry | sort | 48.0 % | 33.3 % | 0.1 % | 100.0 % | équilibrée |
| Absence injustifiée | sort | 48.0 % | 94.1 % | 5.8 % | 100.0 % | trop faible |
| Absence justifiée | sort | 48.0 % | 57.1 % | 0.2 % | 100.0 % | trop faible |
| Queue du RU | sort | 47.9 % | 0.0 % | 0.0 % | – | trop faible |
| Semestre à l’étranger | sort | 47.8 % | 0.0 % | 0.0 % | – | trop faible |
| Partage de co | sort | 47.8 % | 0.0 % | 0.0 % | 100.0 % | trop faible |
| RU | sort | 47.8 % | 66.7 % | 0.1 % | 100.0 % | trop faible |
| Eduroam | sort | 47.7 % | 0.0 % | 0.0 % | – | trop faible |
| Enceinte dans l’amphi | sort | 47.6 % | 0.0 % | 0.1 % | 100.0 % | trop faible |
| Rattrapage | sort | 47.6 % | 0.0 % | 0.0 % | – | trop faible |
| Meilleur CV (Toton) | sort | 47.5 % | 30.0 % | 0.3 % | 100.0 % | trop faible |
| Révision le matin même | sort | 47.3 % | 15.4 % | 0.3 % | 100.0 % | trop faible |
| Nuit Blanche | sort | 47.2 % | 94.7 % | 5.5 % | 100.0 % | trop faible |
| Panne de Claude | sort | 47.1 % | 33.3 % | 0.2 % | 100.0 % | trop faible |
| Twix au distrib’ | sort | 46.9 % | 38.5 % | 0.3 % | 100.0 % | trop faible |
| Conseil de discipline | sort | 46.9 % | 94.2 % | 5.3 % | 100.0 % | trop faible |
| 3 SAÉ à rendre dans la semaine | sort | 46.9 % | 20.0 % | 0.3 % | 100.0 % | trop faible |
| Stage | sort | 46.7 % | 25.0 % | 0.3 % | 100.0 % | trop faible |
| ESP 32 | sort | 46.6 % | 0.0 % | 0.0 % | – | trop faible |
| Alternance | sort | 46.5 % | 30.8 % | 0.3 % | 100.0 % | trop faible |
