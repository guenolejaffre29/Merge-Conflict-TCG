# Rapport d'équilibrage

Produit par `npm run equilibrage` (outil de l'étape 16) : 8000 parties ordinateur contre ordinateur, decks tirés au hasard, graine 1, 61 s. Se relance après chaque changement de `data/`.

- Parties terminées : 8000 (0 arrêtées faute de fin).
- Victoires du joueur qui commence : 53.1 %.
- Durée moyenne : 15.4 tours (les tours des deux joueurs comptent).
- Cartes hors de la zone d'équilibre : 35 sur 77.

Comment lire : « Victoires du deck » est le taux de victoire des decks qui contiennent la carte ; une carte équilibrée est autour de 50 %. Une carte est signalée quand l'écart dépasse deux fois l'incertitude (2 points au moins). « Victoires quand jouée » est plus haut pour toutes les cartes (le joueur qui mène pose plus de cartes) : il sert à comparer les cartes entre elles. « Jouée » : parties où la carte a été posée ou lancée, parmi celles où elle était dans le deck. « Effet utilisé » : parmi les parties où elle a été jouée.

## Personnages

| Carte | Vie / attaque | Victoires du deck | Victoires quand jouée | Jouée | Effet utilisé | Avis |
| --- | --- | --- | --- | --- | --- | --- |
| Papa Nours | 8 / 3 | 64.5 % | 70.5 % | 68.3 % | 0.0 % | trop forte |
| Sixteven | 1 / 1 | 56.7 % | 58.5 % | 47.6 % | 88.3 % | trop forte |
| Maire de ScrumCity | 5 / 2 | 55.4 % | 52.3 % | 66.0 % | 74.1 % | trop forte |
| Pham à Chypre | 5 / 2 | 54.5 % | 52.3 % | 67.4 % | 0.0 % | trop forte |
| Merciol | 6 / 2 | 54.0 % | 52.7 % | 65.6 % | 0.0 % | trop forte |
| Etanyahou | 5 / 2 | 53.7 % | 52.3 % | 67.9 % | 0.0 % | trop forte |
| Lamari | 2 / 0 | 53.2 % | 46.0 % | 43.8 % | 87.4 % | trop forte |
| Staddon | 2 / 0 | 53.1 % | 48.6 % | 42.9 % | 87.4 % | trop forte |
| Edward Torvalds | 3 / 2 | 52.9 % | 49.5 % | 58.8 % | 92.7 % | trop forte |
| Raut | 4 / 2 | 52.6 % | 49.4 % | 64.1 % | 78.1 % | trop forte |
| Tibermacine | 5 / 2 | 52.5 % | 50.0 % | 66.2 % | 0.0 % | trop forte |
| Baudont | 5 / 2 | 52.2 % | 49.7 % | 66.9 % | 47.1 % | trop forte |
| Fleurquin | 3 / 2 | 51.8 % | 45.8 % | 57.3 % | 46.9 % | équilibrée |
| T-shirt de Roirand | 3 / 2 | 51.8 % | 47.1 % | 57.2 % | 86.4 % | équilibrée |
| Ndreveloarisoa | 4 / 2 | 51.7 % | 48.5 % | 63.9 % | 81.7 % | équilibrée |
| Tonin DE | 3 / 2 | 51.5 % | 44.9 % | 57.7 % | 92.2 % | équilibrée |
| Kamp | 3 / 2 | 51.1 % | 44.4 % | 57.8 % | 83.9 % | équilibrée |
| Naert | 4 / 2 | 50.8 % | 47.9 % | 65.5 % | 80.8 % | équilibrée |
| Tonin Aviateur | 4 / 2 | 50.7 % | 46.7 % | 65.3 % | 62.0 % | équilibrée |
| Lalande DE | 3 / 2 | 50.7 % | 45.3 % | 60.2 % | 88.1 % | équilibrée |
| Tonin Conteur | 3 / 2 | 50.6 % | 44.1 % | 58.9 % | 89.4 % | équilibrée |
| Evenas | 4 / 2 | 50.6 % | 46.4 % | 65.7 % | 81.6 % | équilibrée |
| Gaynolé | 3 / 2 | 50.5 % | 44.4 % | 58.9 % | 85.2 % | équilibrée |
| Le Sommer | 4 / 2 | 50.5 % | 45.1 % | 64.9 % | 82.5 % | équilibrée |
| Lolive | 3 / 2 | 50.4 % | 44.2 % | 57.8 % | 88.4 % | équilibrée |
| Bouchelaghem | 4 / 2 | 50.3 % | 46.5 % | 65.3 % | 81.1 % | équilibrée |
| C’est trivial | 4 / 2 | 50.2 % | 45.0 % | 64.9 % | 0.0 % | équilibrée |
| Tonin | 4 / 2 | 50.2 % | 45.8 % | 65.2 % | 78.5 % | équilibrée |
| Godeux | 3 / 1 | 49.9 % | 41.4 % | 50.2 % | 97.5 % | équilibrée |
| Quilan | 3 / 2 | 49.7 % | 43.5 % | 59.0 % | 87.5 % | équilibrée |
| Lemaître | 3 / 2 | 49.7 % | 43.8 % | 58.9 % | 88.3 % | équilibrée |
| Le Lain | 4 / 2 | 49.7 % | 44.1 % | 64.8 % | 0.0 % | équilibrée |
| Le Hockeyeur | 4 / 2 | 49.6 % | 44.3 % | 64.3 % | 0.0 % | équilibrée |
| Munoz | 4 / 2 | 49.6 % | 45.3 % | 66.1 % | 0.0 % | équilibrée |
| Roussas | 4 / 2 | 49.5 % | 44.7 % | 63.9 % | 0.0 % | équilibrée |
| Général Kamp | 4 / 2 | 49.5 % | 45.5 % | 65.5 % | 9.3 % | équilibrée |
| Mathis | 4 / 2 | 49.5 % | 44.9 % | 65.4 % | 0.0 % | équilibrée |
| Kerbellec | 4 / 2 | 49.3 % | 44.3 % | 64.2 % | 80.7 % | équilibrée |
| Roirand | 3 / 0 | 49.3 % | 40.3 % | 47.3 % | 0.0 % | équilibrée |
| LA Maître | 3 / 1 | 49.0 % | 40.6 % | 51.2 % | 95.8 % | équilibrée |
| Lalande | 3 / 1 | 48.9 % | 41.4 % | 51.1 % | 94.4 % | équilibrée |
| Pham | 4 / 2 | 48.4 % | 43.3 % | 65.1 % | 82.6 % | équilibrée |
| Kerballec | 3 / 2 | 48.2 % | 40.9 % | 59.8 % | 87.5 % | équilibrée |
| Godin | 4 / 2 | 48.2 % | 43.2 % | 65.2 % | 81.4 % | équilibrée |

## Sorts

| Carte | Vie / attaque | Victoires du deck | Victoires quand jouée | Jouée | Effet utilisé | Avis |
| --- | --- | --- | --- | --- | --- | --- |
| Moins de budget pour l'éducation | sort | 61.7 % | 65.6 % | 69.7 % | 100.0 % | trop forte |
| SoWeSign | sort | 51.5 % | 42.1 % | 43.6 % | 100.0 % | équilibrée |
| Lendemain de soirée | sort | 50.3 % | 98.7 % | 26.8 % | 100.0 % | équilibrée |
| Godin corrige l’évaluation | sort | 49.4 % | 0.0 % | 0.0 % | – | équilibrée |
| Grève de RU | sort | 49.1 % | 49.5 % | 42.1 % | 100.0 % | équilibrée |
| Meilleur CV (Toton) | sort | 49.0 % | 16.7 % | 0.2 % | 100.0 % | équilibrée |
| Intervenant de com | sort | 48.7 % | 69.8 % | 14.1 % | 100.0 % | équilibrée |
| Fin des cours à 19h | sort | 48.6 % | 0.0 % | 0.1 % | 100.0 % | équilibrée |
| Nuit Blanche | sort | 48.5 % | 96.4 % | 5.8 % | 100.0 % | équilibrée |
| Encore une question en amphi | sort | 48.3 % | 19.7 % | 17.3 % | 100.0 % | équilibrée |
| Twix au distrib’ | sort | 48.0 % | 16.7 % | 0.2 % | 100.0 % | équilibrée |
| Enceinte dans l’amphi | sort | 48.0 % | 11.1 % | 0.2 % | 100.0 % | trop faible |
| Alternance | sort | 48.0 % | 0.0 % | 0.1 % | 100.0 % | trop faible |
| RU | sort | 47.9 % | 0.0 % | 0.1 % | 100.0 % | trop faible |
| Absence justifiée | sort | 47.9 % | 33.3 % | 0.2 % | 100.0 % | trop faible |
| Multiprise | sort | 47.8 % | 14.3 % | 0.2 % | 100.0 % | trop faible |
| 3 SAÉ à rendre dans la semaine | sort | 47.8 % | 0.0 % | 0.2 % | 100.0 % | trop faible |
| Panne de Claude | sort | 47.8 % | 12.5 % | 0.2 % | 100.0 % | trop faible |
| Partage de co | sort | 47.7 % | 0.0 % | 0.1 % | 100.0 % | trop faible |
| Stage | sort | 47.6 % | 0.0 % | 0.1 % | 100.0 % | trop faible |
| Révision le matin même | sort | 47.5 % | 0.0 % | 0.2 % | 100.0 % | trop faible |
| Semestre à l’étranger | sort | 47.5 % | 0.0 % | 0.0 % | – | trop faible |
| Absence injustifiée | sort | 47.5 % | 95.0 % | 5.5 % | 100.0 % | trop faible |
| Conseil de discipline | sort | 47.4 % | 95.7 % | 5.4 % | 100.0 % | trop faible |
| Queue du RU | sort | 47.3 % | 0.0 % | 0.0 % | – | trop faible |
| Travaux à l’IUT | sort | 47.3 % | 0.0 % | 0.2 % | 100.0 % | trop faible |
| ESP 32 | sort | 47.2 % | 0.0 % | 0.0 % | – | trop faible |
| Token Claude | sort | 47.1 % | 0.0 % | 0.1 % | 100.0 % | trop faible |
| Rattrapage | sort | 47.1 % | 0.0 % | 0.0 % | 100.0 % | trop faible |
| Barème révisé | sort | 47.1 % | 20.0 % | 0.1 % | 100.0 % | trop faible |
| Kiosque pour Florence Henry | sort | 46.7 % | 0.0 % | 0.1 % | 100.0 % | trop faible |
| Plus de café en salle des profs | sort | 46.5 % | 0.0 % | 0.0 % | – | trop faible |
| Eduroam | sort | 46.1 % | 0.0 % | 0.0 % | – | trop faible |
