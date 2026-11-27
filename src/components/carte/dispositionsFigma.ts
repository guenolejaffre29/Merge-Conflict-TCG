// Place du bloc de l'effet sur les cartes Légendaire, relevée dans le fichier Figma (page
// « Légendaire ») : GornSoup y a déplacé ce bloc à la main sur certaines cartes, souvent pour
// laisser voir un détail de la photo (2026-11-27). Les cotes sont en pixels Figma, sur une carte
// de 630 × 880 ; le jeu les met à l'échelle de la carte et reprend aussi les tailles de texte.

export const LARGEUR_FIGMA = 630;

export type BlocEffetFigma = {
  // Haut du bloc de l'effet, depuis le haut de la carte (cadre compris).
  haut: number;
  // Pastille « EFFET » et nom de l'effet, depuis le coin du bloc.
  titre: { x: number; y: number };
  // Texte de l'effet ; le séparateur et la citation suivent dessous.
  texte: { x: number; y: number; largeur: number };
  // Voile sombre en bas de l'illustration.
  voileBas: boolean;
};

// Le bloc commence à 42 de la gauche de la carte et fait 546 de large ; le modèle le place à 604
// du haut de la carte.
export const GAUCHE_BLOC = 42;
export const LARGEUR_BLOC = 546;

export const BLOC_EFFET_MODELE: BlocEffetFigma = {
  haut: 604,
  titre: { x: 26, y: 30 },
  texte: { x: 26, y: 73, largeur: 494 },
  voileBas: true,
};

const BLOCS: Record<string, Partial<BlocEffetFigma>> = {
  mathis: { haut: 631, titre: { x: 318, y: 30 } },
  sixteven: { haut: 630 },
  heteroouieau: { haut: 634, titre: { x: 9, y: 85 }, texte: { x: 177, y: 73, largeur: 343 }, voileBas: false },
};

export function blocEffetLegendaire(id: string): BlocEffetFigma {
  return { ...BLOC_EFFET_MODELE, ...BLOCS[id] };
}

// Textes du bloc dans Figma (Inter) : tailles et couleurs.
export const TEXTES_FIGMA = {
  pastille: 11,
  titre: 24,
  texte: 19,
  interligne: 19 * 1.4,
  citation: 17,
  // Le séparateur est 14 sous le texte, la citation 14 sous le séparateur (épais de 2).
  ecart: 14,
  // Nom de la carte : 54 au plus.
  nom: 54,
} as const;
