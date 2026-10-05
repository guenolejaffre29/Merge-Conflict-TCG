// Remise à zéro des collections, demandée par Mity le 2026-10-05 avant d'ouvrir le jeu aux invités.
// La collection et la réserve de boosters sont sauvegardées, sur l'appareil comme en ligne, avec la
// marque de la remise en cours ; une sauvegarde sans cette marque est relue vide. Rien n'est effacé
// à la main : l'ancienne sauvegarde de l'appareil reste sous son ancienne clé, celle en ligne est
// remplacée par la nouvelle à la première connexion. Pour une autre remise à zéro, changer la marque.

export const REMISE_A_ZERO = '2026-10-05';

export type Marquee<T> = { remise: string; valeur: T };

export function marquer<T>(valeur: T): Marquee<T> {
  return { remise: REMISE_A_ZERO, valeur };
}

// Relit une sauvegarde marquée avec `lire` ; `vide` si elle date d'avant la remise à zéro.
export function lireMarquee<T>(brut: unknown, lire: (brut: unknown) => T, vide: T): T {
  if (typeof brut !== 'object' || brut === null || Array.isArray(brut)) return vide;
  const { remise, valeur } = brut as Record<string, unknown>;
  return remise === REMISE_A_ZERO ? lire(valeur) : vide;
}
