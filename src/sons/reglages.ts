// Réglages de l'appareil (son, vibrations, boosters illimités des admins), en logique pure.

// boostersIllimites : mode test des admins (GornSoup, 2026-11-27). Sans effet pour un compte qui
// n'est pas admin (voir BoostersProvider).
// cartesEpurees : sur les cartes à pleine illustration (Full Art, Alternative Full Art, Secrète,
// Légendaire), plus d'effet écrit au milieu, seulement le nom et la description (GornSoup, 2026-12-01).
export type Reglages = { son: boolean; vibrations: boolean; boostersIllimites: boolean; cartesEpurees: boolean };

export const PAR_DEFAUT: Reglages = { son: true, vibrations: true, boostersIllimites: false, cartesEpurees: false };

// Relit les réglages sauvegardés ; son et vibrations restent actifs s'ils ne sont pas explicitement
// coupés, les boosters illimités et les cartes épurées seulement s'ils sont explicitement allumés.
export function lireReglages(brut: unknown): Reglages {
  if (typeof brut !== 'object' || brut === null) return PAR_DEFAUT;
  const { son, vibrations, boostersIllimites, cartesEpurees } = brut as Record<string, unknown>;
  return {
    son: son !== false,
    vibrations: vibrations !== false,
    boostersIllimites: boostersIllimites === true,
    cartesEpurees: cartesEpurees === true,
  };
}
