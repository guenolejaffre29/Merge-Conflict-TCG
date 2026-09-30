// Ce qu'il faut pour dessiner une carte, à partir de son identifiant.

import { donnees } from '../../donnees';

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
  // Numéro de la carte dans le jeu, et nombre total de cartes.
  numero: number;
  total: number;
};

export function infosCarte(idCarte: string): InfosCarte | null {
  const { personnages, sorts } = donnees();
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
      texte: p.effet ? (p.effet.texte ?? 'Effet pas encore écrit.') : null,
      description: p.description,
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
      etiquette: s.type ? `Sort ${s.type}` : 'Sort',
      texte: s.effet ?? 'Effet pas encore écrit.',
      description: null,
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
