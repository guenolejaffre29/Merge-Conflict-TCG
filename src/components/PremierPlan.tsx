// Calque au-dessus de tout l'écran (bandeau du jeu compris) : sur téléphone, un simple calque très haut.
// La version web (`PremierPlan.web.tsx`) passe par un portail dans <body>, au-dessus des fenêtres.

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export function PremierPlan({ children }: { children: ReactNode }) {
  return (
    <View style={styles.calque} pointerEvents="box-none">
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  calque: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    elevation: 1000,
  },
});
