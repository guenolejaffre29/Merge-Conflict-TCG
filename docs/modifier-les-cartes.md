# Modifier les cartes et les règles

Toutes les valeurs du jeu sont dans des fichiers JSON du dossier [data/](../data/), jamais dans le code. On peut les changer sans toucher au TypeScript : l'appli les relit à chaque démarrage et les vérifie.

Les admins peuvent aussi ajouter ou modifier des personnages et des sorts depuis l'appli (Compte > « Modifier les cartes », voir [application.md](application.md)). Ces cartes sont en ligne : au lancement, elles remplacent celle de `data/cartes/` qui a le même identifiant, ou s'ajoutent à la liste. Elles passent les mêmes vérifications ; une carte en ligne refusée est laissée de côté et signalée dans l'éditeur.

| Fichier | Contenu |
| --- | --- |
| [data/cartes/personnages.json](../data/cartes/personnages.json) | Les personnages : vie, attaque, effet, description |
| [data/cartes/sorts.json](../data/cartes/sorts.json) | Les sorts : catégorie, effet, type |
| [data/regles.json](../data/regles.json) | Les réglages de partie : actions par tour, main de départ, taille du deck… |
| [data/boosters.json](../data/boosters.json) | La taille des boosters, le nombre de boosters gratuits par jour (`boosters_gratuits_par_jour`), les chances de chaque rareté, les raretés des sorts (`raretes_des_sorts`) et la garantie (`garantie` : `rarete_min` au plus tard tous les `tous_les` boosters ; enlever le bloc pour la supprimer) et le god pack (`god_pack` : après `boosters_sans_rare` boosters sans `rarete_min` ou plus en `heures` heures, chances de chaque carte dans `raretes`, total 100) |
| [data/quetes.json](../data/quetes.json) | Les quêtes : période (`jour`, `semaine`, `mois`, `evenement` avec `debut` et `fin`, ou `unique`), objectif et récompense en boosters |
| [data/succes.json](../data/succes.json) | Les succès : nom, texte et condition (`type` parmi `parties`, `victoires`, `defaites`, `victoires_parfaites`, `serie`, `victoire_en_tours`, `parties_a_deux`, `serie_defi`, `defis_gagnes`, `cartes_differentes`, `collection_complete`, `cartes_secretes`, `amis`, avec un `nombre`) |
| [data/tutoriel.json](../data/tutoriel.json) | La partie guidée : decks dans l'ordre de la pioche (`deck_joueur`, `deck_ordinateur`), vie et attaque propres à la partie guidée (`stats`), moyenne de départ de l'ordinateur, étapes (une explication avec `titre` et `texte`, une action du joueur avec `action`, ou des coups de l'ordinateur avec `ordinateur`) et texte de fin (`fin`). `npm run verifier` rejoue la partie guidée et dit quelle étape coince ; si elle ne se joue plus (par exemple après le changement d'un effet), le jeu ne la propose pas |
| [data/defi.json](../data/defi.json) | Le défi du jour : récompense en boosters, taille des decks imposés, et variantes (nom, texte, moyenne ou main de départ changées, qui commence) ; une variante est tirée chaque jour |

## Changer la vie et l'attaque d'un personnage

Ouvre `data/cartes/personnages.json`, cherche la carte par son nom et remplace les valeurs de `vie` et `attaque` :

```json
{
  "id": "kamp",
  "nom": "Kamp",
  "vie": 6,
  "attaque": 3,
  "effet": {
    "nom": "Tu parles trop !",
    "texte": "Déplace une carte adverse de la salle de classe à la salle des profs (peut inverser 2 cartes)"
  },
  "raretes": ["Commune", "Holographique", "Full Art"],
  "description": "Vieille école mais très bon prof."
}
```

Règles à respecter :

- `vie` : un nombre entier, au moins 1 ;
- `attaque` : un nombre entier, au moins 0 ;
- les nombres s'écrivent **sans guillemets** (`3`, pas `"3"`) ;
- `null` veut dire « pas encore décidé ». Une carte qui a encore `null` en vie ou en attaque s'affiche avec un « ? » et ne pourra pas entrer dans un deck.

Tu peux aussi modifier le `nom`, la `description`, l'`effet` (`nom` et `texte`) et les `raretes` : la liste des raretés dans lesquelles la carte existe, avec les noms de `data/boosters.json` (par exemple `["Alternative", "Alternative Full Art"]`, ou `["Secrète"]` pour une carte secrète). Le texte de l'effet et la description peuvent valoir `null` tant qu'ils ne sont pas écrits, et `"effet": null` veut dire que la carte n'a pas d'effet.

Ce que fait l'effet dans le jeu est décrit par son champ `regle` (par exemple `{ "type": "moyenne", "valeur": -3, "joueur": "adverse" }`) : tu peux y changer les nombres. La liste des types d'effets est dans [effets.md](effets.md).

**Ne change pas l'`id`** d'une carte existante : c'est ce qui la relie aux collections et aux decks des joueurs. Pour une nouvelle carte, choisis un `id` en minuscules, sans accents ni espaces, avec des tirets (par exemple `"tuffigo-en-arret"`), différent de tous les autres.

## Vérifier l'équilibre

Après un changement de vie, d'attaque ou d'effet, l'outil d'équilibrage fait jouer l'ordinateur contre lui-même :

```sh
npm run equilibrage                         # 8 000 parties, rapport dans docs/rapport-equilibrage.md (2 à 3 minutes)
npm run equilibrage -- --parties 2000       # plus rapide, moins précis
npm run equilibrage -- --regler             # règle vie et attaque de chaque personnage (environ 45 minutes)
```

Dans le rapport, une carte équilibrée fait gagner son deck environ une fois sur deux. `--regler` mesure chaque personnage contre un deck jumeau qui ne l'a pas, puis le fait monter ou descendre sur une échelle de force (1 / 1, 2 / 1, 2 / 2, 3 / 1, 3 / 2, 4 / 2…) jusqu'à environ 50 %, et écrit les valeurs dans `personnages.json`. Une carte dont les stats ne sont pas sur cette échelle (par exemple 3 / 0) est considérée comme réglée à la main et n'est pas touchée. Le code est dans `src/equilibrage/` et `outils/equilibrage.ts`.

## Les sorts

Dans `data/cartes/sorts.json` :

- `categorie` : `"moyenne"`, `"actions"`, `"bancs_adverses"`, `"ses_bancs"` ou `"autres"` ;
- `effet` : le texte de l'effet, ou `null` s'il n'est pas décidé ;
- `type` : `"bonus"`, `"malus"`, `"au_choix"`, ou `null`.

## Les règles de partie

Dans `data/regles.json`, tous les nombres sont des entiers :

| Champ | Sens | Valeur actuelle |
| --- | --- | --- |
| `moyenne_depart` | Moyenne (points de vie) de départ de chaque joueur | 20 |
| `places_salle_de_classe` | Nombre de places en salle de classe | 3 |
| `places_salle_des_profs` | Nombre de places en salle des profs | 5 |
| `actions_par_tour` | Actions par tour | 3 (provisoire) |
| `main_depart` | Cartes en main au début de la partie | 5 (provisoire) |
| `pioche_debut_tour` | Cartes piochées automatiquement au début de chaque tour | 1 (provisoire) |
| `taille_deck` | Nombre de cartes d'un deck | 20 (provisoire) |
| `exemplaires_max_par_carte` | Exemplaires maximum d'une même carte dans un deck | 2 (provisoire) |
| `premier_joueur` | Qui commence : pour l'instant seulement `"hasard"` | `"hasard"` (provisoire) |
| `partie_essai` | Vie (au moins 1) et attaque données en partie aux personnages qui n'en ont pas encore | `{ "vie": 3, "attaque": 2 }` (provisoire) |

Les valeurs provisoires sont celles proposées dans le [livre des étapes](livre-des-etapes.md) en attendant ta décision.

## Vérifier son changement

Trois façons, au choix :

- **Sur GitHub** : modifie le fichier directement sur le site (crayon « Edit »), puis enregistre-le (« Commit changes »). La vérification automatique (onglet « Actions » du dépôt) échoue et affiche le message d'erreur si une valeur est invalide.
- **Dans l'appli** : recharge-la. Si une valeur est invalide, l'appli affiche la liste des erreurs à la place des onglets.
- **En ligne de commande** : `npm run verifier-cartes`.

Chaque message d'erreur nomme le fichier, la carte et le champ, par exemple :

```
data/cartes/personnages.json, carte "Kamp" : "attaque" doit être un nombre entier d'au moins 0, ou null tant que la valeur n’est pas décidée (reçu : "trois").
```

Les champs mal orthographiés (`"attaqe"`) et les identifiants en double sont aussi signalés.
