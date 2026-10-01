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
  // Symbole de rareté, dans le pied de la carte (comme sur les vraies cartes).
  symbole: string;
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
  symbole: '●',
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
  symbole: '★★',
};

export const STYLES_RARETE: Record<string, StyleRarete> = {
  Commune: commune,
  Holographique: { ...commune, holo: degrades.holo, brillance: true, symbole: '◆' },
  'Full Art': {
    ...commune,
    cadre: ['#7A3A93', '#3B1450', '#241030'],
    titre: '#FFFFFF',
    texte: couleurs.lavandeClaire,
    effet: 'rgba(28,10,38,0.82)',
    pleineIllustration: true,
    brillance: true,
    symbole: '★',
  },
  Alternative: alternative,
  'Alternative Full Art': { ...alternative, effet: 'rgba(20,8,16,0.82)', pleineIllustration: true, symbole: '★★★' },
  Secrète: {
    ...alternative,
    corps: ['#1A0A16', '#07030A'],
    effet: 'rgba(12,4,10,0.85)',
    pleineIllustration: true,
    holo: degrades.holoOr,
    symbole: '♛',
  },
  // Plus rare que Secrète : les quatre créateurs.
  'Légendaire': {
    ...alternative,
    cadre: ['#FFF4C8', '#E2B64A', '#8A5E12', '#E2B64A'],
    corps: ['#22091C', '#050106'],
    effet: 'rgba(12,4,10,0.88)',
    pleineIllustration: true,
    holo: degrades.holoOr,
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
