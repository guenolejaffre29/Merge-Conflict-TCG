// Boosters illimités pour essayer le jeu (mode test demandé par Mity le 2026-09-30), seulement en
// développement lancé avec EXPO_PUBLIC_BOOSTERS_ILLIMITES=1. Sinon un booster gratuit par jour,
// même avec expo start (Mity, 2026-10-05) : connecté à un vrai compte, chaque booster ouvert
// remplit sa collection en ligne. La version publiée compte toujours les boosters.
export const BOOSTERS_ILLIMITES = __DEV__ && process.env.EXPO_PUBLIC_BOOSTERS_ILLIMITES === '1';
