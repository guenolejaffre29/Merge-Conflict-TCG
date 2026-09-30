// Boosters gratuits du jour, en logique pure. Règle provisoire (livre des étapes,
// étape 7) : chaque jour, le joueur peut ouvrir `boosters_gratuits_par_jour`
// boosters ; ceux qui ne sont pas ouverts ne se cumulent pas d'un jour à l'autre.

export type BoostersDuJour = {
  // Jour local au format AAAA-MM-JJ.
  jour: string;
  ouverts: number;
};

export const AUCUN_BOOSTER_OUVERT: BoostersDuJour = { jour: '', ouverts: 0 };

export function jourLocal(date: Date): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}`;
}

export function boostersDisponibles(etat: BoostersDuJour, aujourdhui: string, parJour: number): number {
  const ouverts = etat.jour === aujourdhui ? etat.ouverts : 0;
  return Math.max(0, parJour - ouverts);
}

export function noterOuverture(etat: BoostersDuJour, aujourdhui: string): BoostersDuJour {
  return { jour: aujourdhui, ouverts: (etat.jour === aujourdhui ? etat.ouverts : 0) + 1 };
}

// Relit un état sauvegardé ; une sauvegarde abîmée compte comme « rien ouvert ».
export function lireBoostersDuJour(brut: unknown): BoostersDuJour {
  if (typeof brut !== 'object' || brut === null) return AUCUN_BOOSTER_OUVERT;
  const { jour, ouverts } = brut as Record<string, unknown>;
  if (typeof jour !== 'string' || typeof ouverts !== 'number' || !Number.isInteger(ouverts) || ouverts < 0) {
    return AUCUN_BOOSTER_OUVERT;
  }
  return { jour, ouverts };
}
