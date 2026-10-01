// Gabarit des cartes, comme une maquette : toutes les cotes sont en pixels pour une carte
// de 260 × 364 (format 1,4). CarteVisuelle les met à l'échelle de la largeur demandée.
// Les cotes suivent les modèles Figma (carte de 630 × 880, réduite à 260 de large) ; les textes
// sont un peu plus grands que dans Figma pour rester lisibles sur un téléphone.

export const GABARIT = {
  largeur: 260,
  format: 1.4,
  // Cadre extérieur (dégradé de la rareté) et arrondis.
  cadre: 7.5,
  rayonCarte: 12.5,
  rayon: 8.3,
  // Marge intérieure et espace entre les zones.
  marge: 9,
  espace: 7,
  // Zone du haut : badge d'attaque, nom, cœur de vie.
  entete: {
    hauteur: 35,
    badge: 33,
    coeur: 37,
    // Taille du nom : pleine jusqu'à `nomCourt` lettres, puis sur deux lignes, plus petit.
    nom: 18,
    nomDeuxLignes: 13,
    nomCourt: 14,
  },
  // Place réservée à l'illustration (hors Full Art, où l'illustration couvre la carte).
  illustration: {
    hauteur: 150,
    rayon: 6.6,
    bordure: 1.7,
  },
  // Bloc effet : il prend toute la hauteur restante.
  effet: {
    rayon: 7.4,
    marge: 9,
    titre: 12,
    texte: 10.5,
    interligne: 14,
    citation: 9,
    pastille: 7.5,
  },
  pied: {
    hauteur: 10,
    texte: 6.5,
  },
} as const;

// Taille du nom, pour qu'il tienne entre les deux badges : sur une ligne tant que possible,
// sinon sur deux lignes, plus petit.
export function tailleNom(nom: string): { taille: number; lignes: number } {
  const { largeur, cadre, marge, entete } = GABARIT;
  const place = largeur - 2 * (cadre + marge) - entete.badge - entete.coeur - 12;
  const uneLigne = place / (nom.length * 0.78);
  if (uneLigne >= entete.nomDeuxLignes) return { taille: Math.min(entete.nom, uneLigne), lignes: 1 };
  return { taille: Math.min(entete.nomDeuxLignes, (place * 1.8) / (nom.length * 0.78)), lignes: 2 };
}
