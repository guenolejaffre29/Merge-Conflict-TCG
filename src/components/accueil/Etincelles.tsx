import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';

// Positions fixes (en part de la zone) et tailles des étincelles autour du sachet.
const ETINCELLES = [
  { x: 0.08, y: 0.18, t: 14, d: 0 },
  { x: 0.86, y: 0.12, t: 10, d: 700 },
  { x: 0.92, y: 0.55, t: 16, d: 1400 },
  { x: 0.05, y: 0.62, t: 11, d: 2100 },
  { x: 0.18, y: 0.88, t: 9, d: 400 },
  { x: 0.78, y: 0.86, t: 13, d: 1800 },
  { x: 0.5, y: 0.03, t: 9, d: 1100 },
];

// Petites étoiles qui scintillent autour du sachet.
export function Etincelles({ largeur, hauteur }: { largeur: number; hauteur: number }) {
  return (
    <>
      {ETINCELLES.map((e) => (
        <Etincelle key={`${e.x}-${e.y}`} x={e.x * largeur} y={e.y * hauteur} taille={e.t} delai={e.d} />
      ))}
    </>
  );
}

function Etincelle({ x, y, taille, delai }: { x: number; y: number; taille: number; delai: number }) {
  const [eclat] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const boucle = Animated.loop(
      Animated.sequence([
        Animated.delay(delai),
        Animated.timing(eclat, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: false }),
        Animated.timing(eclat, { toValue: 0, duration: 1300, easing: Easing.in(Easing.quad), useNativeDriver: false }),
        Animated.delay(1600),
      ]),
    );
    boucle.start();
    return () => boucle.stop();
  }, [eclat, delai]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.etincelle,
        {
          left: x - taille / 2,
          top: y - taille / 2,
          opacity: eclat,
          transform: [
            { scale: eclat.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.15] }) },
            { rotate: eclat.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) },
          ],
        },
      ]}
    >
      <Text style={[styles.texte, { fontSize: taille, lineHeight: taille * 1.1 }]}>✦</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  etincelle: {
    position: 'absolute',
  },
  texte: {
    color: '#FFE9A8',
    textShadowColor: 'rgba(245,217,138,0.9)',
    textShadowRadius: 8,
  },
});
