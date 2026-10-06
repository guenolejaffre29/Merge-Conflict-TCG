// Illustrations des cartes, par identifiant de carte et par rareté.
// Tant qu'une carte n'a pas d'illustration, la carte affiche une place réservée (silhouette et initiales).
// Une image envoyée par un admin depuis l'éditeur de cartes (src/cartesEnLigne/) passe avant celle-ci.
//
// Les images viennent du fichier Figma des cartes (calque « Illustration – image »), recadrées comme
// dans Figma par outils/illustrations-figma.py, qui écrit illustrationsFigma.ts : les raretés à
// illustration dans un cadre (Commune, Holographique, Alternative) prennent l'image cadrée, celles
// à illustration pleine (Full Art, Alternative Full Art, Secrète, Légendaire) l'image de toute la
// carte. Une carte n'existe jamais dans deux raretés pleines, d'où une seule image pleine par carte.

import type { ImageSourcePropType } from 'react-native';

import { STYLES_RARETE } from '../../theme/theme';
import { ILLUSTRATIONS_COMMUNE, ILLUSTRATIONS_FULL_ART } from './illustrationsFigma';

export function illustrationDe(idCarte: string, rarete: string): ImageSourcePropType | null {
  const style = STYLES_RARETE[rarete];
  if (!style) return null;
  return (style.pleineIllustration ? ILLUSTRATIONS_FULL_ART : ILLUSTRATIONS_COMMUNE)[idCarte] ?? null;
}

// Style d'une illustration qui remplit sa place. Sur le web, une image en `absoluteFill` garde sa
// taille d'origine (une balise image ne s'étire pas entre left et right) : il faut 100 % en largeur
// et en hauteur.
export const IMAGE_PLEINE = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' } as const;
