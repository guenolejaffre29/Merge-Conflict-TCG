// Illustrations des cartes, par identifiant de carte.
// Tant qu'une carte n'a pas d'illustration, la carte affiche une place réservée (silhouette et initiales).
// Une image envoyée par un admin depuis l'éditeur de cartes (src/cartesEnLigne/) passe avant celle-ci.
//
// Pour en ajouter une : mettre l'image dans assets/cartes/ (portrait, idéalement 600 × 700 environ),
// puis ajouter une ligne, par exemple :
//   kamp: require('../../../assets/cartes/kamp.png'),

import type { ImageSourcePropType } from 'react-native';

const ILLUSTRATIONS: Record<string, ImageSourcePropType> = {};

export function illustrationDe(idCarte: string): ImageSourcePropType | null {
  return ILLUSTRATIONS[idCarte] ?? null;
}
