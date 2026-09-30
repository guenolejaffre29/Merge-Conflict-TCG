// Réglages du son et des vibrations, en logique pure.

export type Reglages = { son: boolean; vibrations: boolean };

export const PAR_DEFAUT: Reglages = { son: true, vibrations: true };

// Relit les réglages sauvegardés ; tout ce qui n'est pas explicitement coupé reste actif.
export function lireReglages(brut: unknown): Reglages {
  if (typeof brut !== 'object' || brut === null) return PAR_DEFAUT;
  const { son, vibrations } = brut as Record<string, unknown>;
  return { son: son !== false, vibrations: vibrations !== false };
}
