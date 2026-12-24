// Pastilles des onglets, en logique pure : ce que le joueur a obtenu depuis sa dernière visite.

import { Collection, nomDeRarete } from '../collection/collection';

// Ce que le joueur a déjà vu ; null tant que rien n'est sauvegardé (première ouverture).
// defi : dernier jour (AAAA-MM-JJ) où l'onglet Combat a été ouvert, pour la pastille du défi du jour.
export type Vus = { cartes: string[] | null; succes: string[] | null; defi: string | null };

export const RIEN_DE_VU: Vus = { cartes: null, succes: null, defi: null };

// Le défi du jour n'allume la pastille de Combat que s'il est jouable (combat pas en rodage),
// pas encore gagné, et tant que l'onglet n'a pas été ouvert ce jour-là.
export function defiASignaler(enRodage: boolean, gagne: boolean, vuLe: string | null, aujourdhui: string): boolean {
  return !enRodage && !gagne && vuLe !== aujourdhui;
}

// Une clé par carte possédée dans une rareté : « id/rareté ».
export function clesPossedees(collection: Collection): string[] {
  return Object.entries(collection).flatMap(([id, exemplaires]) =>
    Object.entries(exemplaires)
      .filter(([, n]) => n > 0)
      .map(([rarete]) => `${id}/${rarete}`),
  );
}

// Ce qui n'a pas encore été vu. Sans rien de sauvegardé, tout est considéré comme vu :
// un joueur qui reçoit cette version ne voit pas toute sa collection marquée nouvelle.
export function nonVus(cles: string[], vus: string[] | null): string[] {
  if (vus === null) return [];
  const deja = new Set(vus);
  return cles.filter((c) => !deja.has(c));
}

// Relit ce qui a été sauvegardé ; ce qui n'a pas la bonne forme est oublié.
export function lireVus(brut: unknown): Vus {
  if (typeof brut !== 'object' || brut === null) return RIEN_DE_VU;
  const { cartes, succes, defi } = brut as Record<string, unknown>;
  const liste = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : null);
  // Une rareté renommée (Légendaire → Créateur) garde ses cartes vues.
  const renommer = (cle: string) => {
    const i = cle.indexOf('/');
    return i < 0 ? cle : `${cle.slice(0, i)}/${nomDeRarete(cle.slice(i + 1))}`;
  };
  return {
    cartes: liste(cartes)?.map(renommer) ?? null,
    succes: liste(succes),
    defi: typeof defi === 'string' ? defi : null,
  };
}
