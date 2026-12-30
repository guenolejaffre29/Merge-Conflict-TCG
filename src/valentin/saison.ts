// Ce qui décide du thème de la Saint-Valentin (voir valentin.tsx), à part du reste : ce petit
// fichier est chargé toute l'année, les décors seulement quand le thème s'affiche (src/saisons/decors.tsx).

import { NOEL } from '../noel/saison';

// Le thème s'affiche tout seul du 7 au 15 février (date de l'appareil, vue au chargement de la
// page). EXPO_PUBLIC_VALENTIN=lettre le force toute l'année ; « aucun » le coupe. Jamais en même
// temps que Noël.
const v = process.env.EXPO_PUBLIC_VALENTIN;
const auj = new Date();
export const EN_FEVRIER = auj.getMonth() === 1 && auj.getDate() >= 7 && auj.getDate() <= 15;
export const VALENTIN = !NOEL && (v === 'lettre' || (v !== 'aucun' && EN_FEVRIER));

const PALETTE = {
  voile: ['rgba(255,170,190,0.14)', 'rgba(60,20,40,0.03)', 'rgba(245,217,138,0.12)'] as const,
  ampoules: ['#FFE7A8', '#FF9EC0', '#FFF6DC', '#FF5C80'],
  sousTitre: 'Lettre d’amour',
  etiquette: '♥ 14 FÉVRIER',
};

export function paletteValentin() {
  return VALENTIN ? PALETTE : null;
}

export const SACHET_VALENTIN = VALENTIN;
export const IMAGE_SACHET_VALENTIN = require('../../assets/saint-valentin/booster-or.webp');
