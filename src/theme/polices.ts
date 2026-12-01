// Titres en Playfair Display, comme dans le fichier Figma (chargée au lancement par `src/app/_layout.tsx`).
// Applications Android et iOS : les TTF complets. Le site web prend polices.web.ts (WOFF2 allégés).
export const POLICES_A_CHARGER = {
  'Playfair-SemiBold': require('@expo-google-fonts/playfair-display/600SemiBold/PlayfairDisplay_600SemiBold.ttf'),
  'Playfair-Bold': require('@expo-google-fonts/playfair-display/700Bold/PlayfairDisplay_700Bold.ttf'),
  'Playfair-BoldItalic': require('@expo-google-fonts/playfair-display/700Bold_Italic/PlayfairDisplay_700Bold_Italic.ttf'),
};
