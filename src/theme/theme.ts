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
} as const;

export const degrades = {
  fond: [couleurs.nuitClaire, couleurs.nuit] as const,
  or: [couleurs.orClair, couleurs.or, couleurs.orFonce] as const,
  violet: [couleurs.violetVif, couleurs.violet, couleurs.violetFonce] as const,
  holo: ['#F7A8D8', '#A8C8F7', '#A8F7D0', '#F7EFA8', '#F7A8D8'] as const,
  holoOr: ['#F5D98A', '#F7A8D8', '#A8C8F7', '#F5D98A'] as const,
};

type Degrade = readonly [string, string, ...string[]];

// Or métallique : plusieurs reflets pour imiter la dorure.
const orMetal: Degrade = ['#FBE7A1', '#D8A93B', '#8E6618', '#F5D98A', '#B8862A'];
const violetCadre: Degrade = ['#9B4FC4', '#5C1F73', '#3B1450'];

// Apparence d'une carte selon sa rareté.
export type StyleRarete = {
  cadre: Degrade;
  // Fond du corps de la carte (hors illustration).
  corps: Degrade;
  titre: string;
  texte: string;
  // Badges attaque et vie, pastille « Effet ».
  badge: Degrade;
  badgeTexte: string;
  // Couleur des liserés (cadre de l'illustration, bloc effet).
  accent: string;
  // Fond du bloc effet.
  effet: string;
  // L'illustration couvre toute la carte.
  pleineIllustration: boolean;
  // Reflet arc-en-ciel sur l'illustration.
  holo: Degrade | null;
  // Reflet de lumière sur toute la carte (cartes brillantes).
  brillance: boolean;
  // Rareté noir et or.
  or: boolean;
};

const commune: StyleRarete = {
  cadre: violetCadre,
  corps: ['#EFE8F4', '#D5C9E0'],
  titre: couleurs.encre,
  texte: '#2B1A33',
  badge: [couleurs.violetVif, '#5C1F73'],
  badgeTexte: '#FFFFFF',
  accent: couleurs.violet,
  effet: '#FAF7FC',
  pleineIllustration: false,
  holo: null,
  brillance: false,
  or: false,
};

const alternative: StyleRarete = {
  cadre: orMetal,
  corps: ['#2E1624', '#140810'],
  titre: couleurs.orClair,
  texte: '#F1E6D2',
  badge: ['#FBE7A1', '#D8A93B', '#9C7420'],
  badgeTexte: '#2A1405',
  accent: couleurs.or,
  effet: 'rgba(40,18,30,0.92)',
  pleineIllustration: false,
  holo: null,
  brillance: true,
  or: true,
};

export const STYLES_RARETE: Record<string, StyleRarete> = {
  Commune: commune,
  Holographique: { ...commune, holo: degrades.holo, brillance: true },
  'Full Art': {
    ...commune,
    cadre: ['#7A3A93', '#3B1450', '#241030'],
    titre: '#FFFFFF',
    texte: couleurs.lavandeClaire,
    effet: 'rgba(28,10,38,0.82)',
    pleineIllustration: true,
    brillance: true,
  },
  Alternative: alternative,
  'Alternative Full Art': { ...alternative, effet: 'rgba(20,8,16,0.82)', pleineIllustration: true },
  Secrète: {
    ...alternative,
    corps: ['#1A0A16', '#07030A'],
    effet: 'rgba(12,4,10,0.85)',
    pleineIllustration: true,
    holo: degrades.holoOr,
  },
};

export function styleRarete(rarete: string): StyleRarete {
  return STYLES_RARETE[rarete] ?? commune;
}

// Les raretés noir et or : le texte des écrans les met en valeur.
export function estRareteOr(rarete: string): boolean {
  return styleRarete(rarete).or;
}
