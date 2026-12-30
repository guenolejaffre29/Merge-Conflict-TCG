// Dates des cartes modifiées en ligne (champ `modifie` des documents cartes/{id}), gardées sur
// l'appareil à côté de la copie des cartes (stockage.ts). Avec elles, le lancement ne relit que les
// cartes modifiées depuis la dernière fois, et compte les documents pour voir les suppressions :
// deux petites requêtes au lieu de relire toute la collection.

import type { ModifCarte } from '../donnees';
import type { Horodatage } from './cacheIllustrations';

export type DatesCartes = Record<string, Horodatage>;
export type ModifDatee = { modif: ModifCarte; modifie: Horodatage | null };

function comparer(a: Horodatage, b: Horodatage): number {
  return a.secondes - b.secondes || a.nanos - b.nanos;
}

// La copie ne sert que si chaque carte a sa date (sinon on ne saurait pas ce qui a changé).
export function copieDatee(copie: ModifCarte[] | null, dates: DatesCartes): copie is ModifCarte[] {
  return (
    copie !== null &&
    copie.length === Object.keys(dates).length &&
    copie.every((m) => Object.prototype.hasOwnProperty.call(dates, m.id))
  );
}

export function plusRecenteDate(dates: DatesCartes): Horodatage | null {
  let max: Horodatage | null = null;
  for (const d of Object.values(dates)) if (max === null || comparer(d, max) > 0) max = d;
  return max;
}

// Copie (cartes et dates) mise à jour avec des cartes relues ; `remplacer` : la lecture est complète.
export function fusionnerModifs(
  copie: ModifCarte[],
  dates: DatesCartes,
  recues: ModifDatee[],
  remplacer: boolean,
): { modifs: ModifCarte[]; dates: DatesCartes } {
  const parId = new Map(remplacer ? [] : copie.map((m) => [m.id, m] as const));
  const nouvellesDates: DatesCartes = remplacer ? {} : { ...dates };
  for (const { modif, modifie } of recues) {
    parId.set(modif.id, modif);
    if (modifie) nouvellesDates[modif.id] = modifie;
    else delete nouvellesDates[modif.id];
  }
  return { modifs: [...parId.values()], dates: nouvellesDates };
}

function estDate(v: unknown): v is Horodatage {
  const d = v as Horodatage;
  return typeof d === 'object' && d !== null && Number.isFinite(d.secondes) && Number.isFinite(d.nanos);
}

export function lireDates(brut: unknown): DatesCartes {
  const resultat: DatesCartes = {};
  if (typeof brut !== 'object' || brut === null) return resultat;
  for (const [id, d] of Object.entries(brut as Record<string, unknown>)) if (estDate(d)) resultat[id] = d;
  return resultat;
}
