import { ReactNode, useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

type Mode = 'overlay' | 'soft-light' | 'screen';

// Calque qui couvre son parent et se mélange à ce qu'il y a dessous comme dans Figma (incrustation,
// lumière tamisée, superposition). Sur le web, react-native-web 0.21 ignore `mixBlendMode` : on le
// pose directement sur la balise.
export function CalqueMelange({ mode, opacite = 1, children }: { mode: Mode; opacite?: number; children: ReactNode }) {
  const ref = useRef<View>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const balise = ref.current as unknown as HTMLElement | null;
    if (balise?.style) balise.style.mixBlendMode = mode;
  }, [mode]);
  return (
    <View ref={ref} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: opacite, mixBlendMode: mode }]}>
      {children}
    </View>
  );
}
