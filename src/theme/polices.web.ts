// Site web : Playfair Display réduite aux caractères du français, en WOFF2 (30 Ko par graisse au
// lieu de 190 Ko), car le site attend ces polices avant de s'afficher. Fichiers écrits par
// outils/polices-web.py, à relancer si on change de police ou de caractères.
/* eslint-disable @typescript-eslint/no-require-imports -- même forme que polices.ts : require() d'une police pour expo-font. */
export const POLICES_A_CHARGER = {
  'Playfair-SemiBold': require('../../assets/polices/PlayfairDisplay_600SemiBold.woff2'),
  'Playfair-Bold': require('../../assets/polices/PlayfairDisplay_700Bold.woff2'),
  'Playfair-BoldItalic': require('../../assets/polices/PlayfairDisplay_700Bold_Italic.woff2'),
};
