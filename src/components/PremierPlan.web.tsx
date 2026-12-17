// Version web de `PremierPlan` : un portail dans <body>, en position fixe, ajouté après les fenêtres
// (`Modal`) déjà ouvertes, donc au-dessus d'elles comme du bandeau du jeu. Le contenu ne prend aucun clic.

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { StyleSheet, View } from 'react-native';

export function PremierPlan({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(<View style={styles.calque}>{children}</View>, document.body);
}

const styles = StyleSheet.create({
  calque: {
    position: 'fixed' as 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10000,
    pointerEvents: 'none',
  },
});
