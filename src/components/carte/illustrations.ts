// Illustrations des cartes, par identifiant de carte et par rareté.
// Tant qu'une carte n'a pas d'illustration, la carte affiche une place réservée (silhouette et initiales).
// Une image envoyée par un admin depuis l'éditeur de cartes (src/cartesEnLigne/) passe avant celle-ci.
//
// Les images viennent du fichier Figma des cartes (calque « Illustration – image »), recadrées comme
// dans Figma par outils/illustrations-figma.py, qui écrit illustrationsFigma.ts : les raretés à
// illustration dans un cadre (Commune, Holographique, Alternative) prennent l'image cadrée, celles
// à illustration pleine (Full Art, Alternative Full Art, Secrète, Créateur) l'image de toute la
// carte. Une carte n'existe jamais dans deux raretés pleines, d'où une seule image pleine par carte.

import { type ImageSourcePropType, PixelRatio } from 'react-native';

import { STYLES_RARETE } from '../../theme/theme';
import {
  ILLUSTRATIONS_COMMUNE,
  ILLUSTRATIONS_COMMUNE_FLOU,
  ILLUSTRATIONS_COMMUNE_MINI,
  ILLUSTRATIONS_FULL_ART,
  ILLUSTRATIONS_FULL_ART_FLOU,
  ILLUSTRATIONS_FULL_ART_MINI,
} from './illustrationsFigma';

// Largeur, en pixels de l'écran, jusqu'à laquelle une carte prend la miniature de son illustration
// (446 px de large pour une image pleine, la moitié de l'image entière) : grilles de la Collection,
// combat, decks. Plus grande (carte en grand, ouverture des boosters), elle prend l'image entière.
// Quatre fois moins à télécharger et à garder en mémoire pour une grille de 80 cartes.
export const LARGEUR_MAX_MINIATURE = 446;

export function miniatureSuffit(largeurCarte: number, densite = PixelRatio.get()): boolean {
  return largeurCarte * densite <= LARGEUR_MAX_MINIATURE;
}

// `largeurCarte` : largeur de la carte à l'écran (points), pour choisir la miniature si elle suffit.
// `floue` : carte floutée (pas encore obtenue, Collection) : l'image minuscule (40 px) suffit, le
// flou la rend comme l'image entière, pour moins d'1 Ko au lieu de 20 à 60.
export function illustrationDe(
  idCarte: string,
  rarete: string,
  largeurCarte?: number,
  floue = false,
): ImageSourcePropType | null {
  const style = STYLES_RARETE[rarete];
  if (!style) return null;
  if (floue) return (style.pleineIllustration ? ILLUSTRATIONS_FULL_ART_FLOU : ILLUSTRATIONS_COMMUNE_FLOU)[idCarte] ?? null;
  const mini = largeurCarte !== undefined && miniatureSuffit(largeurCarte);
  const table = style.pleineIllustration
    ? mini
      ? ILLUSTRATIONS_FULL_ART_MINI
      : ILLUSTRATIONS_FULL_ART
    : mini
      ? ILLUSTRATIONS_COMMUNE_MINI
      : ILLUSTRATIONS_COMMUNE;
  return table[idCarte] ?? null;
}

// Style d'une illustration qui remplit sa place. Sur le web, une image en `absoluteFill` garde sa
// taille d'origine (une balise image ne s'étire pas entre left et right) : il faut 100 % en largeur
// et en hauteur.
export const IMAGE_PLEINE = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' } as const;
