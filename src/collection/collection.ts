// Collection du joueur, en logique pure : combien d'exemplaires il possède
// de chaque carte, dans chaque rareté.

import { estRetiree } from '../donnees/cartesRetirees';
import { lireMarquee } from './remiseAZero';

// Nombre d'exemplaires par rareté, pour une carte.
export type ExemplairesParRarete = Record<string, number>;

// Clé : identifiant stable de la carte (champ `id` de data/cartes/).
export type Collection = Record<string, ExemplairesParRarete>;

export type CarteObtenue = {
  carte: { id: string };
  rarete: string;
};

export const COLLECTION_VIDE: Collection = {};

// Raretés renommées depuis la première version : les sauvegardes et les échanges
// qui portent l'ancien nom sont relus avec le nouveau (Secrète + puis Légendaire, devenue
// Créateur le 2026-12-02 comme dans le Figma).
const ANCIENS_NOMS_DE_RARETE: Record<string, string> = { 'Secrète +': 'Créateur', Légendaire: 'Créateur' };

export function nomDeRarete(rarete: string): string {
  return ANCIENS_NOMS_DE_RARETE[rarete] ?? rarete;
}

// Renvoie une nouvelle collection, sans modifier celle reçue. Une carte retirée du jeu
// (cartesRetirees.ts) n'est pas ajoutée.
export function ajouterCartes(collection: Collection, cartes: CarteObtenue[]): Collection {
  const resultat: Collection = { ...collection };
  for (const { carte, rarete } of cartes) {
    if (estRetiree(carte.id)) continue;
    const exemplaires = { ...resultat[carte.id] };
    exemplaires[rarete] = (exemplaires[rarete] ?? 0) + 1;
    resultat[carte.id] = exemplaires;
  }
  return resultat;
}

// Retire un exemplaire d'une carte dans une rareté ; null si le joueur ne l'a pas.
export function retirerCarte(collection: Collection, idCarte: string, rarete: string): Collection | null {
  const n = collection[idCarte]?.[rarete] ?? 0;
  if (n <= 0) return null;
  const exemplaires = { ...collection[idCarte] };
  if (n === 1) delete exemplaires[rarete];
  else exemplaires[rarete] = n - 1;
  const resultat: Collection = { ...collection, [idCarte]: exemplaires };
  if (Object.keys(exemplaires).length === 0) delete resultat[idCarte];
  return resultat;
}

export function nombreExemplaires(collection: Collection, idCarte: string): number {
  return Object.values(collection[idCarte] ?? {}).reduce((somme, n) => somme + n, 0);
}

export type LigneCollection = {
  idCarte: string;
  rarete: string;
  exemplaires: number;
};

// Lignes de la collection groupées par rareté, de la plus rare à la plus commune
// (ordre inverse de data/boosters.json). Dans une rareté, l'ordre suit `ordreCartes`.
export function lignesParRarete(
  collection: Collection,
  raretes: string[],
  ordreCartes: string[],
): { rarete: string; lignes: LigneCollection[] }[] {
  return [...raretes].reverse().flatMap((rarete) => {
    const lignes = ordreCartes
      .filter((idCarte) => (collection[idCarte]?.[rarete] ?? 0) > 0)
      .map((idCarte) => ({ idCarte, rarete, exemplaires: collection[idCarte][rarete] }));
    return lignes.length > 0 ? [{ rarete, lignes }] : [];
  });
}

// Relit une collection sauvegardée. Tout ce qui n'a pas la bonne forme est ignoré,
// pour qu'une sauvegarde abîmée ne bloque pas l'appli, ainsi que les cartes retirées du jeu.
export function lireCollection(brut: unknown): Collection {
  if (typeof brut !== 'object' || brut === null || Array.isArray(brut)) {
    return COLLECTION_VIDE;
  }
  const collection: Collection = {};
  for (const [idCarte, exemplaires] of Object.entries(brut)) {
    if (estRetiree(idCarte)) continue;
    if (typeof exemplaires !== 'object' || exemplaires === null || Array.isArray(exemplaires)) continue;
    const propres: ExemplairesParRarete = {};
    for (const [rarete, n] of Object.entries(exemplaires)) {
      if (typeof n === 'number' && Number.isInteger(n) && n > 0) {
        const nom = nomDeRarete(rarete);
        propres[nom] = (propres[nom] ?? 0) + n;
      }
    }
    if (Object.keys(propres).length > 0) collection[idCarte] = propres;
  }
  return collection;
}

// Collection telle qu'elle est sauvegardée, sur l'appareil et en ligne : vide si elle date
// d'avant la dernière remise à zéro (remiseAZero.ts).
export function lireCollectionSauvegardee(brut: unknown): Collection {
  return lireMarquee(brut, lireCollection, COLLECTION_VIDE);
}

// Rareté la plus haute possédée pour une carte, selon l'ordre donné (de la plus commune à la plus rare).
export function plusHauteRarete(collection: Collection, idCarte: string, ordre: string[]): string | null {
  const possedees = Object.entries(collection[idCarte] ?? {})
    .filter(([, n]) => n > 0)
    .map(([rarete]) => rarete);
  if (possedees.length === 0) return null;
  return possedees.reduce((m, r) => (ordre.indexOf(r) > ordre.indexOf(m) ? r : m));
}

// Versions possédées et existantes : une version est une carte dans une rareté où elle existe
// (`raretesDe`, en pratique `raretesDeCarte()`). Les exemplaires d'une rareté qui n'existe plus
// pour la carte ne comptent pas. Même compte dans la Collection, l'accueil et le Compte.
export function compterVersions(
  collection: Collection,
  idsCartes: string[],
  raretesDe: (idCarte: string) => string[],
): { possedees: number; total: number } {
  let possedees = 0;
  let total = 0;
  for (const id of idsCartes) {
    for (const rarete of raretesDe(id)) {
      total += 1;
      if ((collection[id]?.[rarete] ?? 0) > 0) possedees += 1;
    }
  }
  return { possedees, total };
}
