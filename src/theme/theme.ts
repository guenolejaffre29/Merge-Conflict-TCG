// Couleurs et styles de l'appli, tirés des cartes d'exemple de Mity (voir docs/graphisme.md) :
// violet et lavande pour les cartes communes, noir et or pour les raretés hautes.

export const couleurs = {
  nuit: '#160920',
  nuitClaire: '#241030',
  panneau: '#2C143B',
  panneauClair: '#3A1B4D',
  violet: '#6E2F8E',
  violetVif: '#8B3FB2',
  violetFonce: '#3B1450',
  lavande: '#E6DCEE',
  lavandeClaire: '#F4EEF8',
  encre: '#1E1024',
  texte: '#F4EEF8',
  texteDoux: '#B9A6C8',
  or: '#D8A93B',
  orClair: '#F5D98A',
  orFonce: '#8E6618',
  rouge: '#D0445C',
  vert: '#4DB37A',
  // Bords fins des panneaux et des tuiles, à la manière d'Hémicycle.
  bord: 'rgba(230,220,238,0.14)',
  bordOr: 'rgba(216,169,59,0.55)',
} as const;

// Titres en Playfair Display, comme dans le fichier Figma (chargée au lancement par `src/app/_layout.tsx`).
// Une police par graisse : ne pas lui ajouter de `fontWeight`, le navigateur la grossirait encore.
export const POLICES_A_CHARGER = {
  'Playfair-SemiBold': require('@expo-google-fonts/playfair-display/600SemiBold/PlayfairDisplay_600SemiBold.ttf'),
  'Playfair-Bold': require('@expo-google-fonts/playfair-display/700Bold/PlayfairDisplay_700Bold.ttf'),
  'Playfair-BoldItalic': require('@expo-google-fonts/playfair-display/700Bold_Italic/PlayfairDisplay_700Bold_Italic.ttf'),
};

export const polices = {
  titre: 'Playfair-SemiBold',
  titreGras: 'Playfair-Bold',
  titreItalique: 'Playfair-BoldItalic',
};

export const degrades = {
  fond: [couleurs.nuitClaire, couleurs.nuit] as const,
  // Panneaux des écrans (Figma « Accueil ») : plus sombres en haut, violets en bas.
  panneau: ['rgba(22,9,32,0.90)', 'rgba(58,27,77,0.82)'] as const,
  // Panneau mis en valeur : brun doré en bas.
  panneauOr: ['rgba(42,20,36,0.94)', 'rgba(74,42,26,0.92)'] as const,
  tuile: ['rgba(36,16,48,0.90)', 'rgba(58,27,77,0.90)'] as const,
  tuileOr: ['rgba(42,20,36,0.95)', 'rgba(74,42,26,0.95)'] as const,
  // Pastille d'icône des tuiles (en diagonale).
  pastille: ['#8B3FB2', '#3B1450'] as const,
  pastilleClaire: ['#9E52C7', '#3B1450'] as const,
  or: [couleurs.orClair, couleurs.or, couleurs.orFonce] as const,
  // Gros boutons dorés (Lancer la partie, Relever le défi).
  orBouton: ['#FFF1B5', '#F5D98A', '#D8A93B'] as const,
  violet: ['#8B3FB2', '#541F73'] as const,
  // Onglet ou puce choisie : brun doré en bas.
  choisi: ['rgba(59,20,80,0.90)', 'rgba(90,58,26,0.90)'] as const,
  holo: ['#F7A8D8', '#A8C8F7', '#A8F7D0', '#F7EFA8', '#F7A8D8'] as const,
  holoOr: ['#F5D98A', '#F7A8D8', '#A8C8F7', '#F5D98A'] as const,
};

// Gemme de chaque rareté (listes de chances, cartes par rareté), d'après Figma.
export const GEMMES: Record<string, { couleurs: readonly [string, string, string]; lueur: string }> = {
  Commune: { couleurs: ['#FFFFFF', '#9C8AAE', '#5A4A6A'], lueur: '#9C8AAE' },
  Holographique: { couleurs: ['#F7A8D8', '#A8C8F7', '#A8F7D0'], lueur: '#A35FCF' },
  'Full Art': { couleurs: ['#C98BE8', '#6E2F8E', '#3B1450'], lueur: '#8B3FB2' },
  Alternative: { couleurs: ['#FFF1B5', '#E3C27A', '#8E6618'], lueur: '#E3C27A' },
  'Alternative Full Art': { couleurs: ['#FFF1B5', '#D8A93B', '#8E6618'], lueur: '#D8A93B' },
  Secrète: { couleurs: ['#FFFFFF', '#FFF1B5', '#D8A93B'], lueur: '#FFF1B5' },
  Légendaire: { couleurs: ['#FF8FE0', '#FFE38F', '#8FD4FF'], lueur: '#FFE38F' },
};

export function gemme(rarete: string) {
  return GEMMES[rarete] ?? GEMMES.Commune;
}

type Degrade = readonly [string, string, ...string[]];

// Apparence d'une carte selon sa rareté, d'après le fichier Figma « Merge Conflict TCG – Cartes »
// (page Modèles, un composant par rareté). Les couleurs viennent des composants.
export type StyleRarete = {
  // Cadre extérieur de la carte (dégradé en diagonale).
  cadre: Degrade;
  // Fond de la carte, à l'intérieur du cadre (hors illustration pleine).
  corps: Degrade;
  // Liseré du fond (null : pas de liseré).
  contourCorps: Degrade | null;
  titre: string;
  texte: string;
  // Citation et pied de carte.
  citation: string;
  pied: string;
  // Badge d'attaque et pastille « Effet ».
  badge: Degrade;
  badgeTexte: string;
  badgeContour: string | null;
  // Cœur de vie.
  coeur: Degrade;
  coeurTexte: string;
  coeurContour: string;
  // Liserés : cadre de l'illustration, bloc effet, séparateur.
  accent: string;
  // Fond et bord du bloc effet.
  effet: string;
  effetBord: string;
  // Fond de la place réservée à l'illustration, et couleur des initiales.
  illustration: Degrade;
  initiales: string;
  // L'illustration couvre toute la carte.
  pleineIllustration: boolean;
  // Voile sombre en haut et en bas des cartes à illustration pleine, juste pour lire le texte.
  voile: string | null;
  // Reflet arc-en-ciel sur l'illustration, et son opacité.
  holo: Degrade | null;
  opaciteHolo: number;
  // Le reflet garde toute sa force sur une photo (Légendaire, comme dans le Figma).
  holoPleinSurPhoto?: boolean;
  // Décor du fond : formes rondes, ou ciel étoilé avec éclats (raretés secrètes).
  decor: 'formes' | 'formesOr' | 'etoiles' | 'etoilesLegendaire' | null;
  // Halo autour de la carte.
  lueur: string;
  // Reflet de lumière sur toute la carte (cartes brillantes).
  brillance: boolean;
  // Rareté noir et or.
  or: boolean;
  // Symbole de rareté, dans le pied de la carte (comme sur les vraies cartes).
  symbole: string;
};

const IRISATION: Degrade = ['#FF4FD8', '#6A5BFF', '#3FE0FF', '#7CFF8A', '#FFE45C', '#FF4FD8'];
const OR_METAL: Degrade = ['#FFF1B5', '#E3B347', '#9C6A14', '#F6D774', '#B7841F'];
const PRISME: Degrade = ['#FF6FD8', '#FFD36F', '#6FFFB0', '#6FC8FF', '#B36FFF', '#FF6FD8'];

const commune: StyleRarete = {
  cadre: ['#5A1755', '#4A1245', '#3A0D36'],
  corps: ['#C6BEC9', '#BCB4BF', '#B2A9B5'],
  contourCorps: null,
  titre: '#2E0A2A',
  texte: '#352A36',
  citation: '#5F5263',
  pied: '#5F5263',
  badge: ['#8E2A85', '#7B2074', '#661A60'],
  badgeTexte: '#FFFFFF',
  badgeContour: null,
  coeur: ['#A0389A', '#8E2A85', '#74206C'],
  coeurTexte: '#FFFFFF',
  coeurContour: 'rgba(255,255,255,0.35)',
  accent: '#7B2074',
  effet: '#DDD8DF',
  effetBord: '#A89EAC',
  illustration: ['#C39BD8', '#7B3A9E', '#3B1450'],
  initiales: 'rgba(255,255,255,0.55)',
  pleineIllustration: false,
  voile: null,
  holo: null,
  opaciteHolo: 0,
  decor: 'formes',
  lueur: '0px 5px 12px rgba(51,8,46,0.4)',
  brillance: false,
  or: false,
  symbole: '●',
};

const fullArt: StyleRarete = {
  ...commune,
  titre: '#FFFFFF',
  texte: '#F6EEF5',
  citation: '#DCCBD9',
  pied: '#E8DDE6',
  accent: '#B784B1',
  effet: 'transparent',
  effetBord: 'transparent',
  initiales: 'rgba(255,255,255,0.6)',
  pleineIllustration: true,
  voile: '#2E0A2A',
  holo: IRISATION,
  opaciteHolo: 0.45,
  decor: null,
  brillance: true,
  symbole: '★',
};

const alternative: StyleRarete = {
  cadre: OR_METAL,
  corps: ['#4A1245', '#260A23', '#140512'],
  contourCorps: ['#F6D774', '#B7841F', '#F6D774'],
  titre: '#F5D98A',
  texte: '#F3E9D6',
  citation: '#CDB894',
  pied: '#F6E3A8',
  badge: ['#3A0F35', '#2E0A2A', '#22071F'],
  badgeTexte: '#F0C75A',
  badgeContour: '#E3B347',
  coeur: ['#FFF3C2', '#F0C75A', '#B88322'],
  coeurTexte: '#2E0A2A',
  coeurContour: '#6E4A0E',
  accent: '#E3B347',
  effet: 'rgba(36,10,33,0.92)',
  effetBord: '#E3B347',
  illustration: ['#4A2340', '#1A0A16'],
  initiales: 'rgba(245,217,138,0.6)',
  pleineIllustration: false,
  voile: null,
  holo: null,
  opaciteHolo: 0,
  decor: 'formesOr',
  lueur: '0px 6px 14px rgba(40,20,0,0.45)',
  brillance: true,
  or: true,
  symbole: '★★',
};

const secrete: StyleRarete = {
  ...alternative,
  cadre: ['#FBE7A1', '#F7A8D8', '#A8C8F7', '#A8F7D0', '#F5D98A', '#D8A93B', '#FBE7A1'],
  corps: ['#2A0B3A', '#0B0412', '#1A0820'],
  contourCorps: ['#FBE7A1', '#D8A93B', '#FBE7A1'],
  effet: 'transparent',
  effetBord: 'transparent',
  pleineIllustration: true,
  voile: '#0B0412',
  holo: IRISATION,
  opaciteHolo: 0.22,
  decor: 'etoiles',
  lueur: '0px 0px 16px rgba(245,217,138,0.75)',
  symbole: '♛',
};

export const STYLES_RARETE: Record<string, StyleRarete> = {
  Commune: commune,
  Holographique: { ...commune, holo: IRISATION, opaciteHolo: 0.5, brillance: true, symbole: '◆' },
  'Full Art': fullArt,
  Alternative: alternative,
  'Alternative Full Art': {
    ...alternative,
    corps: ['#4A2340', '#1A0A16'],
    effet: 'transparent',
    effetBord: 'transparent',
    pleineIllustration: true,
    voile: '#1A0617',
    holo: IRISATION,
    opaciteHolo: 0.28,
    decor: null,
    symbole: '★★★',
  },
  Secrète: secrete,
  // Plus rare que Secrète : les quatre créateurs. Style prismatique.
  'Légendaire': {
    ...secrete,
    cadre: PRISME,
    corps: ['#1B0B4A', '#3A0A4F', '#07020F'],
    contourCorps: PRISME,
    titre: '#FFF4C8',
    badge: ['#FF8FE0', '#FFE38F', '#8FFFC8', '#8FD4FF', '#C88FFF'],
    badgeTexte: '#1A0626',
    badgeContour: '#FBE7A1',
    coeur: ['#FF8FE0', '#FFE38F', '#8FFFC8', '#8FD4FF', '#C88FFF'],
    coeurTexte: '#1A0626',
    coeurContour: '#FBE7A1',
    initiales: 'rgba(255,241,179,0.75)',
    voile: '#07020F',
    // Comme le Figma : irisation à 38,5 % même sur une photo, pas de bande de lumière sur toute la carte.
    opaciteHolo: 0.385,
    holoPleinSurPhoto: true,
    brillance: false,
    decor: 'etoilesLegendaire',
    lueur: '-6px 0px 16px rgba(255,111,216,0.7), 6px 0px 16px rgba(111,200,255,0.7)',
    symbole: '♛+',
  },
};

export function styleRarete(rarete: string): StyleRarete {
  return STYLES_RARETE[rarete] ?? commune;
}

// Les raretés noir et or : le texte des écrans les met en valeur.
export function estRareteOr(rarete: string): boolean {
  return styleRarete(rarete).or;
}

// Couleur et libellé du type d'un sort (bandeau en haut à droite de la carte).
export const STYLES_TYPE_SORT: Record<string, { libelle: string; couleurs: Degrade; texte: string }> = {
  bonus: { libelle: 'BONUS', couleurs: ['#7EDDA5', '#2F8F5B'], texte: '#FFFFFF' },
  malus: { libelle: 'MALUS', couleurs: ['#F08C9E', '#A0263C'], texte: '#FFFFFF' },
  au_choix: { libelle: 'AU CHOIX', couleurs: ['#FBE7A1', '#B8862A'], texte: couleurs.encre },
};

// Fond de la place réservée à l'illustration : violet pour un prof, bleu nuit pour un sort
// (comme les cartes de partie), noir et or pour les raretés hautes.
export function degradeIllustration(sort: boolean, or: boolean): Degrade {
  if (or) return sort ? ['#2B2350', '#120A20'] : ['#4A2340', '#1A0A16'];
  return sort ? ['#8FB4E6', '#3E6FB0', '#1F3561'] : ['#C39BD8', '#7B3A9E', '#3B1450'];
}
