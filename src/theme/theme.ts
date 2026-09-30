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

// Apparence d'une carte selon sa rareté.
export type StyleRarete = {
  // Couleurs du cadre (dégradé de haut en bas).
  cadre: readonly [string, string, ...string[]];
  // Fond du corps de la carte (hors illustration).
  corps: string;
  // Couleur du nom et des textes principaux.
  titre: string;
  texte: string;
  // Fond et texte des badges (attaque, vie, étiquette « Effet »).
  badge: string;
  badgeTexte: string;
  // L'illustration couvre toute la carte.
  pleineIllustration: boolean;
  // Reflet arc-en-ciel sur l'illustration.
  holo: readonly [string, string, ...string[]] | null;
};

const commune: StyleRarete = {
  cadre: [couleurs.violetVif, couleurs.violet],
  corps: couleurs.lavande,
  titre: couleurs.encre,
  texte: couleurs.encre,
  badge: couleurs.violet,
  badgeTexte: '#FFFFFF',
  pleineIllustration: false,
  holo: null,
};

const alternative: StyleRarete = {
  cadre: degrades.or,
  corps: '#231029',
  titre: couleurs.orClair,
  texte: couleurs.lavandeClaire,
  badge: couleurs.or,
  badgeTexte: couleurs.encre,
  pleineIllustration: false,
  holo: null,
};

export const STYLES_RARETE: Record<string, StyleRarete> = {
  Commune: commune,
  Holographique: { ...commune, holo: degrades.holo },
  'Full Art': {
    ...commune,
    cadre: [couleurs.violet, couleurs.violetFonce],
    titre: '#FFFFFF',
    texte: couleurs.lavandeClaire,
    pleineIllustration: true,
  },
  Alternative: alternative,
  'Alternative Full Art': { ...alternative, pleineIllustration: true },
  Secrète: {
    ...alternative,
    corps: '#0E0610',
    pleineIllustration: true,
    holo: degrades.holoOr,
  },
};

export function styleRarete(rarete: string): StyleRarete {
  return STYLES_RARETE[rarete] ?? commune;
}

// Les raretés noir et or : le texte des écrans les met en valeur.
export function estRareteOr(rarete: string): boolean {
  return styleRarete(rarete).badge === couleurs.or;
}
