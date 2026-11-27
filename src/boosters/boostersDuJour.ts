// Boosters à ouvrir, en logique pure. Règles provisoires (livre des étapes) :
// - chaque jour, le joueur peut ouvrir `boosters_gratuits_par_jour` boosters ;
//   ceux qui ne sont pas ouverts ne se cumulent pas d'un jour à l'autre ;
// - les boosters bonus (gagnés avec les quêtes) se gardent jusqu'à être ouverts.
// On ouvre d'abord les gratuits du jour, puis les bonus.

import { lireMarquee } from '../collection/remiseAZero';

export type BoostersDuJour = {
  // Jour local au format AAAA-MM-JJ.
  jour: string;
  ouverts: number;
  bonus: number;
  // Boosters ouverts d'affilée sans la rareté garantie (data/boosters.json, "garantie").
  sansRare: number;
  // God packs (src/boosters/godPack.ts) : dates (ms) des boosters ouverts d'affilée sans carte
  // Alternative ou plus, et god pack demandé par un admin pour le prochain booster.
  sansAlternative: number[];
  godPackDemande: boolean;
};

export const AUCUN_BOOSTER_OUVERT: BoostersDuJour = {
  jour: '',
  ouverts: 0,
  bonus: 0,
  sansRare: 0,
  sansAlternative: [],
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

// Relit un état sauvegardé ; une sauvegarde abîmée compte comme « rien ouvert ».
// Les sauvegardes d'avant les boosters bonus n'ont pas de champ `bonus` : il vaut 0.
export function lireBoostersDuJour(brut: unknown): BoostersDuJour {
  if (typeof brut !== 'object' || brut === null) return AUCUN_BOOSTER_OUVERT;
  const { jour, ouverts, bonus = 0, sansRare = 0, sansAlternative, godPackDemande } = brut as Record<string, unknown>;
  const entierPositif = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;
  if (typeof jour !== 'string' || !entierPositif(ouverts) || !entierPositif(bonus)) {
    return AUCUN_BOOSTER_OUVERT;
  }
  return {
    jour,
    ouverts,
    bonus,
    sansRare: entierPositif(sansRare) ? sansRare : 0,
    sansAlternative: Array.isArray(sansAlternative) ? sansAlternative.filter(entierPositif) : [],
    godPackDemande: godPackDemande === true,
  };
}

// Réserve telle qu'elle est sauvegardée, sur l'appareil et en ligne : celle d'avant la dernière
// remise à zéro (src/collection/remiseAZero.ts) compte comme « rien ouvert, aucun bonus ».
export function lireBoostersSauvegardes(brut: unknown): BoostersDuJour {
  return lireMarquee(brut, lireBoostersDuJour, AUCUN_BOOSTER_OUVERT);
}
