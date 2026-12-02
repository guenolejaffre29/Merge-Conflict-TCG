// Vue qui tourne sur elle-même sans fin (rayons de lumière derrière le logo ou le sachet).
// Sur le web, la rotation est une animation CSS que la carte graphique fait toute seule : avec
// Animated, react-native-web redessinait les rayons par React à chaque image, pendant le lancement
// et l'ouverture des boosters, justement quand le téléphone a le plus à faire. Sur téléphone, la
// rotation passe par le pilote natif d'Animated (hors du fil JavaScript).

import { ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

type Props = { duree: number; style?: StyleProp<ViewStyle>; children: ReactNode };

export function Tournant({ duree, style, children }: Props) {
  if (Platform.OS === 'web') {
    return <View style={[style, styles.rotation, { animationDuration: `${duree}ms` } as object]}>{children}</View>;
  }
  return (
    <TournantNatif duree={duree} style={style}>
      {children}
    </TournantNatif>
  );
}

function TournantNatif({ duree, style, children }: Props) {
  const [tour] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const boucle = Animated.loop(
      Animated.timing(tour, { toValue: 1, duration: duree, easing: Easing.linear, useNativeDriver: true }),
    );
    boucle.start();
    return () => boucle.stop();
  }, [tour, duree]);
  const rotate = tour.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return <Animated.View style={[style, { transform: [{ rotate }] }]}>{children}</Animated.View>;
}

// Les images clés doivent passer par StyleSheet.create : react-native-web en fait une règle CSS
// (un style posé directement sur la vue ne peut pas en contenir).
const styles = StyleSheet.create({
  rotation: {
    animationKeyframes: [{ '0%': { transform: 'rotate(0deg)' }, '100%': { transform: 'rotate(360deg)' } }],
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
    // Calque à part : la carte graphique fait tourner l'image des rayons sans la repeindre.
    willChange: 'transform',
  } as object,
});
