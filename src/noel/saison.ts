// Ce qui décide du thème de Noël (voir noel.tsx), à part du reste : ce petit fichier est chargé
// toute l'année, les décors (noel.tsx, SachetNoel.tsx) seulement quand le thème s'affiche
// (src/saisons/decors.tsx).

export type VarianteNoel = 'givre';

// Le thème s'affiche tout seul en décembre (heure de l'appareil, vue au chargement de la page),
// en givre. EXPO_PUBLIC_NOEL force une variante toute l'année ; « aucun » le coupe, même en décembre.
const v = process.env.EXPO_PUBLIC_NOEL;
export const EN_DECEMBRE = new Date().getMonth() === 11;
export const NOEL: VarianteNoel | null =
  v === 'givre' ? v : v === 'aucun' ? null : EN_DECEMBRE ? 'givre' : null;

export type Palette = {
  // Voile posé sur le ciel étoilé.
  voile: readonly [string, string, ...string[]];
  // Ce qui tombe du ciel.
  flocons: string[];
  nombreFlocons: number;
  formeFlocon: 'rond' | 'cristal' | 'etoile';
  // Ampoules de la guirlande (null : boules suspendues à la place).
  ampoules: string[];
  sousTitre: string;
};

export const PALETTES: Record<VarianteNoel, Palette> = {
  givre: {
    voile: ['rgba(120,170,255,0.20)', 'rgba(40,20,80,0.05)', 'rgba(200,230,255,0.16)'],
    flocons: ['#FFFFFF', '#E3F0FF', '#CFE3FF'],
    nombreFlocons: 70,
    formeFlocon: 'cristal',
    ampoules: ['#FFFFFF', '#F5D98A', '#BFE0FF'],
    sousTitre: 'Édition de givre',
  },
};

export function palette() {
  return NOEL ? PALETTES[NOEL] : null;
}

export const SACHET_DE_NOEL = NOEL === 'givre';
// Sachet au ruban rouge (choix de GornSoup), image écrite par outils/noel-ruban.py.
export const IMAGE_SACHET_NOEL = require('../../assets/noel/booster-noel-rouge.webp');
