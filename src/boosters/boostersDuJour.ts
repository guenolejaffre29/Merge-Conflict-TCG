// Boosters à ouvrir, en logique pure. Règles provisoires (livre des étapes) :
// - chaque jour, le joueur peut ouvrir `boosters_gratuits_par_jour` boosters ;
//   ceux qui ne sont pas ouverts ne se cumulent pas d'un jour à l'autre ;
// - les boosters bonus (achetés avec des pièces, gagnés au défi du jour, ou gagnés avec les
//   quêtes avant les pièces) se gardent jusqu'à être ouverts ;
// - les pièces (gagnées avec les quêtes) se gardent jusqu'à être dépensées.
// On ouvre d'abord les gratuits du jour, puis les bonus.

import { lireMarquee } from '../collection/remiseAZero';

export type BoostersDuJour = {
  // Jour local au format AAAA-MM-JJ.
  jour: string;
  ouverts: number;
  bonus: number;
  // Pièces gagnées avec les quêtes, pour acheter des boosters bonus.
  pieces: number;
  // Boosters ouverts d'affilée sans la rareté garantie (data/boosters.json, "garantie").
  sansRare: number;
  // God pack demandé par un admin pour le prochain booster (src/boosters/godPack.ts).
  godPackDemande: boolean;
};

export const AUCUN_BOOSTER_OUVERT: BoostersDuJour = {
  jour: '',
  ouverts: 0,
  bonus: 0,
  pieces: 0,
  sansRare: 0,
  godPackDemande: false,
};

export function jourLocal(date: Date): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
}

export function gratuitsRestants(etat: BoostersDuJour, aujourdhui: string, parJour: number): number {
  const ouverts = etat.jour === aujourdhui ? etat.ouverts : 0;
  return Math.max(0, parJour - ouverts);
}

export function boostersDisponibles(etat: BoostersDuJour, aujourdhui: string, parJour: number): number {
  return gratuitsRestants(etat, aujourdhui, parJour) + etat.bonus;
}

// À n'appeler que s'il reste au moins un booster disponible.
export function noterOuverture(etat: BoostersDuJour, aujourdhui: string, parJour: number): BoostersDuJour {
  const ouverts = etat.jour === aujourdhui ? etat.ouverts : 0;
  if (ouverts < parJour) {
    return { ...etat, jour: aujourdhui, ouverts: ouverts + 1 };
  }
  return { ...etat, jour: aujourdhui, ouverts, bonus: Math.max(0, etat.bonus - 1) };
}

// Après une ouverture : le compteur de la garantie repart de zéro si le booster contenait la rareté.
export function noterRarete(etat: BoostersDuJour, contientRare: boolean): BoostersDuJour {
  return { ...etat, sansRare: contientRare ? 0 : etat.sansRare + 1 };
}

export function ajouterBonus(etat: BoostersDuJour, nombre: number): BoostersDuJour {
  return { ...etat, bonus: etat.bonus + nombre };
}

export function ajouterPieces(etat: BoostersDuJour, nombre: number): BoostersDuJour {
  return { ...etat, pieces: etat.pieces + nombre };
}

// Achète `nombre` boosters bonus à `prix` pièces chacun ; null si les pièces ne suffisent pas.
export function acheterBoosters(etat: BoostersDuJour, nombre: number, prix: number): BoostersDuJour | null {
  if (!Number.isInteger(nombre) || nombre < 1 || etat.pieces < nombre * prix) return null;
  return { ...etat, pieces: etat.pieces - nombre * prix, bonus: etat.bonus + nombre };
}

// Nombre de boosters qu'on peut acheter avec ses pièces.
export function boostersAchetables(etat: BoostersDuJour, prix: number): number {
  return Math.floor(etat.pieces / prix);
}

// Relit un état sauvegardé ; une sauvegarde abîmée compte comme « rien ouvert ».
// Les sauvegardes d'avant les boosters bonus n'ont pas de champ `bonus` : il vaut 0.
export function lireBoostersDuJour(brut: unknown): BoostersDuJour {
  if (typeof brut !== 'object' || brut === null) return AUCUN_BOOSTER_OUVERT;
  const { jour, ouverts, bonus = 0, pieces = 0, sansRare = 0, godPackDemande } = brut as Record<string, unknown>;
  const entierPositif = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;
  if (typeof jour !== 'string' || !entierPositif(ouverts) || !entierPositif(bonus)) {
    return AUCUN_BOOSTER_OUVERT;
  }
  return {
    jour,
    ouverts,
    bonus,
    // Les sauvegardes d'avant les pièces (2026-12-15) n'en ont pas : 0.
    pieces: entierPositif(pieces) ? pieces : 0,
    sansRare: entierPositif(sansRare) ? sansRare : 0,
    godPackDemande: godPackDemande === true,
  };
}

// Réserve telle qu'elle est sauvegardée, sur l'appareil et en ligne : celle d'avant la dernière
// remise à zéro (src/collection/remiseAZero.ts) compte comme « rien ouvert, aucun bonus ».
export function lireBoostersSauvegardes(brut: unknown): BoostersDuJour {
  return lireMarquee(brut, lireBoostersDuJour, AUCUN_BOOSTER_OUVERT);
}
