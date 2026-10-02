// Ce qu'il faut pour dessiner une carte, à partir de son identifiant.

import { donnees, estSecrete, raretesDeCarte } from '../../donnees';
import type { CategorieSort, Donnees, TypeSort } from '../../donnees/types';

export type InfosCarte = {
  id: string;
  nom: string;
  genre: 'personnage' | 'sort';
  attaque: number | null;
  vie: number | null;
  // Nom de l'effet (personnage) ou type du sort (bonus, malus…).
  etiquette: string | null;
  texte: string | null;
  description: string | null;
  // Sorts seulement : catégorie (moyenne, actions…) et type (bonus, malus, au choix).
  categorie: CategorieSort | null;
  typeSort: TypeSort | null;
  secrete: boolean;
  // Raretés dans lesquelles la carte existe, de la plus commune à la plus rare.
  raretes: string[];
  // Numéro de la carte dans le jeu, et nombre total de cartes.
  numero: number;
  total: number;
};

// Texte d'un effet que Mity n'a pas encore écrit.
export const EFFET_A_ECRIRE = 'Effet pas encore écrit.';

export const LIBELLES_CATEGORIE: Record<CategorieSort, string> = {
  moyenne: 'Sort de moyenne',
  actions: "Sort d'actions",
  bancs_adverses: 'Contre les bancs adverses',
  ses_bancs: 'Pour ses bancs',
  autres: 'Sort spécial',
};

// `d` : d'autres données que celles du jeu, pour l'aperçu de l'éditeur de cartes.
export function infosCarte(idCarte: string, d: Donnees = donnees()): InfosCarte | null {
  const { personnages, sorts } = d;
  const total = personnages.length + sorts.length;
  const iPerso = personnages.findIndex((p) => p.id === idCarte);
  if (iPerso >= 0) {
    const p = personnages[iPerso];
    return {
      id: p.id,
      nom: p.nom,
      genre: 'personnage',
      attaque: p.attaque,
      vie: p.vie,
      etiquette: p.effet?.nom ?? null,
      texte: p.effet ? (p.effet.texte ?? EFFET_A_ECRIRE) : null,
      description: p.description,
      categorie: null,
      typeSort: null,
      secrete: estSecrete(p),
      raretes: raretesDeCarte(p.id, d),
      numero: iPerso + 1,
      total,
    };
  }
  const iSort = sorts.findIndex((s) => s.id === idCarte);
  if (iSort >= 0) {
    const s = sorts[iSort];
    return {
      id: s.id,
      nom: s.nom,
      genre: 'sort',
      attaque: null,
      vie: null,
      etiquette: LIBELLES_CATEGORIE[s.categorie],
      texte: s.effet ?? EFFET_A_ECRIRE,
      description: null,
      categorie: s.categorie,
      typeSort: s.type,
      secrete: false,
      raretes: raretesDeCarte(s.id, d),
      numero: personnages.length + iSort + 1,
      total,
    };
  }
  return null;
}

export function initiales(nom: string): string {
  const mots = nom
    .replace(/[^\p{L}\s'-]/gu, ' ')
    .split(/[\s'-]+/)
    .filter((m) => m.length > 1 || /\p{Lu}/u.test(m));
  const lettres = (mots.length > 1 ? [mots[0], mots[mots.length - 1]] : mots).map((m) => m[0]?.toUpperCase() ?? '');
  return lettres.join('') || '?';
}
