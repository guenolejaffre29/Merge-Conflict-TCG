// Ce qu'il faut pour dessiner une carte, à partir de son identifiant.

import { donnees, estReserveeAuxAdmins, estSecrete, raretesDeCarte } from '../../donnees';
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
  // Numéro de la carte dans chaque rareté où elle existe, et t, le nombre de cartes de base
  // (pour un sort : le nombre de sorts).
  numeros: Record<string, number>;
  total: number;
};

// Numérotation du Figma (choix de GornSoup, 2026-11-27). Une carte et ses versions portent le
// même numéro : chaque personnage en Commune (Holographique et Full Art reprennent son numéro),
// puis chaque personnage en Alternative (Alternative Full Art pareil). t, le total, compte ces
// cartes de base. Les Secrètes suivent (t + 1, t + 2…), les Créateurs descendent depuis 0
// (0, −1, −2…). Les sorts ont leur propre série, « S1/33 ». Un logo dans le pied dit la rareté.
type Numerotation = { numeros: Map<string, Record<string, number>>; total: number; totalSorts: number };
const numerotations = new WeakMap<Donnees, Numerotation>();

export function numerotation(d: Donnees = donnees()): Numerotation {
  const deja = numerotations.get(d);
  if (deja) return deja;
  const numeros = new Map<string, Record<string, number>>();
  const noter = (id: string, raretes: string[], n: number) => {
    const siennes = { ...numeros.get(id) };
    for (const r of raretes) siennes[r] = n;
    numeros.set(id, siennes);
  };
  // Les cartes réservées aux admins n'ont pas de numéro (« ?/33 ») et ne changent pas le total.
  const personnages = d.personnages
    .filter((c) => !estReserveeAuxAdmins(c.id))
    .map((c) => ({ id: c.id, raretes: raretesDeCarte(c.id, d) }));
  const avec = (c: { raretes: string[] }, raretes: string[]) => raretes.filter((r) => c.raretes.includes(r));
  let n = 0;
  for (const groupe of [['Commune', 'Holographique', 'Full Art'], ['Alternative', 'Alternative Full Art']]) {
    for (const c of personnages) {
      const r = avec(c, groupe);
      if (r.length > 0) noter(c.id, r, ++n);
    }
  }
  const total = n;
  let secretes = total;
  let legendaires = 1;
  for (const c of personnages) {
    if (c.raretes.includes('Secrète')) noter(c.id, ['Secrète'], ++secretes);
    if (c.raretes.includes('Créateur')) noter(c.id, ['Créateur'], --legendaires);
  }
  const sorts = d.sorts.filter((s) => !estReserveeAuxAdmins(s.id));
  sorts.forEach((s, i) => noter(s.id, raretesDeCarte(s.id, d), i + 1));
  const resultat = { numeros, total, totalSorts: sorts.length };
  numerotations.set(d, resultat);
  return resultat;
}

// Texte du pied de carte, sans zéros devant : « 8/33 », « 34/33 », « -1/33 », « S4/33 ».
export function texteNumero(carte: Pick<InfosCarte, 'numeros' | 'total' | 'genre'>, rarete: string): string {
  const n = carte.numeros[rarete] ?? Object.values(carte.numeros)[0];
  const prefixe = carte.genre === 'sort' ? 'S' : '';
  return `${prefixe}${n ?? '?'}/${carte.total}`;
}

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
  const { numeros, total, totalSorts } = numerotation(d);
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
      numeros: numeros.get(p.id) ?? {},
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
      numeros: numeros.get(s.id) ?? {},
      total: totalSorts,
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
