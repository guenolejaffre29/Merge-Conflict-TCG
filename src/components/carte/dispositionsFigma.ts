// Cartes dont le bloc de l'effet a été déplacé à la main dans le fichier Figma, par rapport au
// modèle de leur rareté (GornSoup, 2026-11-27, page « Légendaire ») : souvent pour laisser voir
// un détail de la photo. Les cotes sont en pixels Figma, sur une carte de 630 de large.

export type DispositionEffet = {
  // Le bloc de l'effet descend de tant de pixels.
  descente: number;
  // Titre de l'effet (pastille et nom) poussé à droite, avec cette marge.
  titreADroite?: number;
  // Titre de l'effet à gauche du texte, sur la même ligne, et non au-dessus : décalage du titre
  // vers la gauche et vers le bas, et espace entre le titre et le texte.
  titreACote?: { gauche: number; bas: number; espace: number };
  // Pas de voile sombre en bas de l'illustration.
  sansVoileBas?: boolean;
};

export const LARGEUR_FIGMA = 630;

const DISPOSITIONS: Record<string, DispositionEffet> = {
  // Titre à 318 du bord du bloc (26 dans le modèle), bloc 27 plus bas.
  'mathis|Légendaire': { descente: 27, titreADroite: 29 },
  'sixteven|Légendaire': { descente: 26 },
  // Titre à x 9, y 85 et texte à x 177, y 73 (modèle : titre à 26, 30, texte à 26, 73) ; plus de voile bas.
  // Bloc 30 plus bas dans Figma, 46 ici : les textes du jeu sont plus grands, la légende de la photo doit rester visible.
  'heteroouieau|Légendaire': { descente: 46, titreACote: { gauche: 17, bas: 12, espace: 14 }, sansVoileBas: true },
};

export function dispositionEffet(id: string, rarete: string): DispositionEffet | null {
  return DISPOSITIONS[`${id}|${rarete}`] ?? null;
}
