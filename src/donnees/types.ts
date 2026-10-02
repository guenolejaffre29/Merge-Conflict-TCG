// Types des données du jeu, lues dans les fichiers de data/.

import type { Defi } from './defi';
import type { RegleEffet } from './effets';
import type { Quete } from './quetes';
import type { Succes } from './succes';
import type { Tutoriel } from './tutoriel';

export type Effet = {
  nom: string;
  // null tant que le texte de l'effet n'est pas écrit.
  texte: string | null;
  // Effet programmé (voir src/donnees/effets.ts) ; absent tant qu'il ne l'est pas.
  regle?: RegleEffet;
};

export type Personnage = {
  id: string;
  nom: string;
  // null tant que la valeur n'est pas décidée : la carte ne peut pas encore être jouée.
  vie: number | null;
  attaque: number | null;
  effet: Effet | null;
  // Raretés dans lesquelles la carte existe (noms de data/boosters.json), de la plus commune à la plus rare.
  raretes: string[];
  description: string | null;
};

export const CATEGORIES_SORT = ['moyenne', 'actions', 'bancs_adverses', 'ses_bancs', 'autres'] as const;
export type CategorieSort = (typeof CATEGORIES_SORT)[number];

export const TYPES_SORT = ['bonus', 'malus', 'au_choix'] as const;
export type TypeSort = (typeof TYPES_SORT)[number];

export type Sort = {
  id: string;
  nom: string;
  categorie: CategorieSort;
  // null tant que l'effet n'est pas décidé.
  effet: string | null;
  type: TypeSort | null;
  // Effet programmé (voir src/donnees/effets.ts) ; absent tant qu'il ne l'est pas.
  regle?: RegleEffet;
};

export const PREMIERS_JOUEURS = ['hasard'] as const;

export type Regles = {
  moyenne_depart: number;
  places_salle_de_classe: number;
  places_salle_des_profs: number;
  actions_par_tour: number;
  main_depart: number;
  pioche_debut_tour: number;
  taille_deck: number;
  exemplaires_max_par_carte: number;
  premier_joueur: (typeof PREMIERS_JOUEURS)[number];
  // Provisoire : vie et attaque données en partie aux personnages qui n'en ont pas encore.
  partie_essai: { vie: number; attaque: number };
};

export type Rarete = {
  nom: string;
  chance: number;
  chance_derniere_carte: number;
};

export type Boosters = {
  cartes_par_booster: number;
  // Provisoire (livre des étapes, étape 7) : boosters offerts chaque jour.
  boosters_gratuits_par_jour: number;
  raretes: Rarete[];
  // Raretés dans lesquelles existent les sorts. Absent : toutes.
  raretes_des_sorts?: string[];
  // Au plus tard tous les `tous_les` boosters, un booster contient une carte de rareté
  // `rarete_min` ou plus rare (ordre de `raretes`). Absent : pas de garantie.
  garantie?: { rarete_min: string; tous_les: number };
};

export type Donnees = {
  personnages: Personnage[];
  sorts: Sort[];
  regles: Regles;
  boosters: Boosters;
  quetes: Quete[];
  defi: Defi;
  succes: Succes[];
  tutoriel: Tutoriel;
};

export type Resultat<T> = { ok: true; valeur: T } | { ok: false; erreurs: string[] };
