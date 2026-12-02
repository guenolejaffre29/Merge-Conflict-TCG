// Gabarit des cartes, comme une maquette : toutes les cotes sont en pixels pour une carte
// de 260 × 364 (format 1,4). CarteVisuelle les met à l'échelle de la largeur demandée.
// Les cotes suivent les modèles Figma (carte de 630 × 880, réduite à 260 de large) ; les textes
// du nom et du pied sont un peu plus grands que dans Figma ; le bloc de l'effet suit le Figma (CarteVisuelle).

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

// Place du nom, entre les deux badges, sur une carte de la taille du gabarit.
const PLACE_NOM =
  GABARIT.largeur - 2 * (GABARIT.cadre + GABARIT.marge) - GABARIT.entete.badge - GABARIT.entete.coeur - 12;

// Taille du nom, pour qu'il tienne en entier entre les deux badges : sur une ligne tant que
// possible, sinon sur deux lignes, plus petit. `place` est la largeur disponible et `echelle`
// la taille de la carte par rapport au gabarit (une petite carte écrit son nom plus petit).
export function tailleNom(
  nom: string,
  place: number = PLACE_NOM,
  echelle = 1,
): { taille: number; lignes: number } {
  const { entete } = GABARIT;
  const largeurLettre = nom.length * 0.78;
  const uneLigne = place / largeurLettre;
  if (uneLigne >= entete.nomDeuxLignes * echelle) return { taille: Math.min(entete.nom * echelle, uneLigne), lignes: 1 };
  return { taille: Math.min(entete.nomDeuxLignes * echelle, (place * 1.8) / largeurLettre), lignes: 2 };
}
