import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

// Grilles de cartes (Collection, éditeur de deck) : nombre de cartes par ligne et largeur de chaque
// carte d'après la largeur RÉELLE de la grille, mesurée par `onLayout`. Avant, on partait de la
// largeur de la fenêtre : sur certains Android (zoom du navigateur, densité d'écran non entière),
// la grille faisait une fraction de pixel de moins que prévu, la troisième carte ne tenait plus et
// passait à la ligne (2 cartes par ligne). Téléphone : toujours 3 cartes par ligne.
export type Grille = { parLigne: number; ecart: number; largeurCarte: number };

export function grilleDeCartes(
  largeur: number,
  { quatreDes = 520, cinqDes = 700, ecartLarge = 16, ecartEtroit = 8 } = {},
): Grille {
  const parLigne = largeur > cinqDes ? 5 : largeur > quatreDes ? 4 : 3;
  const ecart = largeur > quatreDes ? ecartLarge : ecartEtroit;
  // Arrondi vers le bas au demi-pixel, moins une marge : la ligne tient toujours.
  const brute = (largeur - (parLigne - 1) * ecart - 1) / parLigne;
  return { parLigne, ecart, largeurCarte: Math.max(1, Math.floor(brute * 2) / 2) };
}

// Largeur mesurée de la grille ; `estimee` (d'après la fenêtre) sert avant la première mesure.
export function useLargeurDeGrille(estimee: number) {
  const [mesuree, setMesuree] = useState<number | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const l = e.nativeEvent.layout.width;
    if (l > 0 && (mesuree === null || Math.abs(l - mesuree) > 0.25)) setMesuree(l);
  };
  return { largeur: mesuree ?? estimee, onLayout };
}
