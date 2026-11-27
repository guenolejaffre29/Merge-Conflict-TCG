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
  // Matière enseignée (liste dans "matieres" de data/regles.json) ; absente : pas de combo.
  matiere?: string;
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
  // Les réglages suivants sont facultatifs : absents, la règle ne s'applique pas
  // (c'est le cas de la partie guidée et des tests du moteur).
  // Partiels : au bout de `semaines` semaines (une semaine = un tour de chaque joueur),
  // la meilleure moyenne gagne. Avec `mort_subite`, il n'y a pas de verdict : à partir de la
  // semaine `semaines`, chaque attaque licencie la carte visée, jusqu'à ce qu'un joueur perde.
  // `perte_par_tour` (avec la mort subite) : chaque joueur perd autant de moyenne au début de
  // chacun de ses tours, pour que la partie finisse.
  partiels?: { semaines: number; mort_subite?: boolean; perte_par_tour?: number };
  // Un personnage qui part au licenciement fait perdre autant de moyenne à son joueur.
  cout_licenciement?: number;
  // Le joueur qui commence en second a `actions` actions de plus à son premier tour.
  second_joueur?: { actions: number };
  // Calendrier universitaire : un événement toutes les `tous_les` semaines, tiré au hasard.
  calendrier?: { tous_les: number; evenements: Evenement[] };
  // Machine à café : 1 tasse par prof licencié et toutes les `tous_les` semaines, `max` au plus ;
  // une tasse paie l'effet d'un prof à la place d'une action.
  cafe?: { max: number; tous_les: number };
  // Heures sup : actions pas utilisées gardées pour le tour suivant, `heures_sup` au plus.
  heures_sup?: number;
  // Tours de la partie sans attaque (1 : premier tour du joueur qui commence, 2 : premier tour
  // de l'autre). Équilibre le premier joueur.
  tours_sans_attaque?: number[];
  // Matières : deux profs de la même matière côte à côte en salle de classe ont `bonus_attaque`
  // d'attaque en plus ; une salle de classe pleine d'une seule matière valide une UE
  // (`ue_validee` de moyenne, une fois par partie).
  matieres?: { liste: string[]; bonus_attaque: number; ue_validee: number };
};

// Événement du calendrier : il dure une semaine. Chaque champ de `regle` est facultatif.
export type Evenement = {
  id: string;
  nom: string;
  texte: string;
  regle: {
    // Dégâts en plus pour chaque attaque.
    attaque_bonus?: number;
    attaques_interdites?: boolean;
    // Vie rendue aux profs posés du joueur, au début de son tour, sans dépasser leur vie d'origine.
    soin?: number;
    // Actions en plus (ou en moins) à chaque tour.
    actions?: number;
    sorts_interdits?: boolean;
    mains_visibles?: boolean;
    // Cartes piochées au début de son tour par le joueur qui a la moyenne la plus basse.
    pioche_moyenne_basse?: number;
  };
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
  // God pack (GornSoup, 2026-11-27) : après `boosters_sans_rare` boosters d'affilée sans carte
  // `rarete_min` ou plus rare, tous ouverts dans les `heures` dernières heures, le booster suivant
  // tire chacune de ses cartes avec les chances de `raretes` (total 100). Absent : pas de god pack.
  god_pack?: GodPack;
};

export type GodPack = {
  boosters_sans_rare: number;
  heures: number;
  rarete_min: string;
  raretes: { nom: string; chance: number }[];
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
