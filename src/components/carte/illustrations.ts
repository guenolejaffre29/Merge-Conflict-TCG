// Illustrations des cartes, par identifiant de carte et par rareté.
// Tant qu'une carte n'a pas d'illustration, la carte affiche une place réservée (silhouette et initiales).
// Une image envoyée par un admin depuis l'éditeur de cartes (src/cartesEnLigne/) passe avant celle-ci.
//
// Les images viennent du fichier Figma des cartes (calque « Illustration – image »), recadrées comme
// dans Figma par outils/illustrations-figma.py, qui écrit illustrationsFigma.ts : la Commune et
// l'Holographique ont le cadrage de la Commune, la Full Art son image sur toute la carte. Les autres
// raretés (Alternative, Alternative Full Art, Secrète, Légendaire) n'en ont pas encore.

import type { ImageSourcePropType } from 'react-native';

import { ILLUSTRATIONS_COMMUNE, ILLUSTRATIONS_FULL_ART } from './illustrationsFigma';

export function illustrationDe(idCarte: string, rarete: string): ImageSourcePropType | null {
  if (rarete === 'Commune' || rarete === 'Holographique') return ILLUSTRATIONS_COMMUNE[idCarte] ?? null;
  if (rarete === 'Full Art') return ILLUSTRATIONS_FULL_ART[idCarte] ?? null;
  return null;
}

// Style d'une illustration qui remplit sa place. Sur le web, une image en `absoluteFill` garde sa
// taille d'origine (une balise image ne s'étire pas entre left et right) : il faut 100 % en largeur
// et en hauteur.
export const IMAGE_PLEINE = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' } as const;
