// Carte qu'on pose sur le plateau : elle sort de la main, s'affiche en grand au milieu de l'écran
// pour qu'on la voie bien, puis va se poser à la place choisie.

import { ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text } from 'react-native';

import { couleurs } from '../../theme/theme';
import { FORMAT_CARTE_JEU } from './formats';

// Durées : sortie de la main, carte montrée en grand, arrivée à sa place.
export const SORTIE = 380;
export const MONTREE = 900;
export const ARRIVEE = 380;
export const DUREE_POSE = SORTIE + MONTREE + ARRIVEE;

const natif = Platform.OS !== 'web';

type Point = { x: number; y: number; largeur: number; angle?: number };

type Props = {
  // Centre et largeur de la carte au départ (dans la main), en grand, et à l'arrivée.
  depart: Point;
  grand: Point;
  arrivee: Point;
  // La carte dessinée à la largeur `grand.largeur`.
  children: ReactNode;
  // Nom et texte de l'effet, montrés sous la carte pendant qu'elle est en grand.
  legende?: string | null;
  onFin: () => void;
};

export function PoseAnimee({ depart, grand, arrivee, children, legende, onFin }: Props) {
  const [temps] = useState(() => new Animated.Value(0));
  useEffect(() => {
    temps.setValue(0);
    const animation = Animated.sequence([
      Animated.timing(temps, {
        toValue: 1,
        duration: SORTIE,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: natif,
      }),
      Animated.delay(MONTREE),
      Animated.timing(temps, {
        toValue: 2,
        duration: ARRIVEE,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: natif,
      }),
    ]);
    animation.start(({ finished }) => finished && onFin());
    return () => animation.stop();
  }, [temps, onFin]);

  const L = grand.largeur;
  const H = L * FORMAT_CARTE_JEU;
  const entre = (a: number, b: number, c: number) =>
    temps.interpolate({ inputRange: [0, 1, 2], outputRange: [a, b, c] });
  return (
    <>
      <Animated.View style={[styles.voile, { opacity: entre(0, 1, 0) }]} />
      <Animated.View
        style={[
          styles.carte,
          {
            left: grand.x - L / 2,
            top: grand.y - H / 2,
            width: L,
            transform: [
              { translateX: entre(depart.x - grand.x, 0, arrivee.x - grand.x) },
              { translateY: entre(depart.y - grand.y, 0, arrivee.y - grand.y) },
              {
                rotate: entre(depart.angle ?? 0, 0, 0).interpolate({
                  inputRange: [-180, 180],
                  outputRange: ['-180deg', '180deg'],
                }),
              },
              { scale: entre(depart.largeur / L, 1, arrivee.largeur / L) },
            ],
          },
        ]}
      >
        {children}
      </Animated.View>
      {legende ? (
        <Animated.View
          style={[
            styles.legende,
            {
              top: grand.y + H / 2 + 10,
              opacity: temps.interpolate({
                inputRange: [0, 0.8, 1, 1.2, 2],
                outputRange: [0, 0, 1, 0, 0],
              }),
            },
          ]}
        >
          <Text style={styles.legendeTexte} numberOfLines={4}>
            {legende}
          </Text>
        </Animated.View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  voile: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
    pointerEvents: 'none',
    backgroundColor: 'rgba(10,4,16,0.6)',
  },
  carte: {
    position: 'absolute',
    zIndex: 31,
    pointerEvents: 'none',
  },
  legende: {
    position: 'absolute',
    zIndex: 31,
    left: 16,
    right: 16,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  legendeTexte: {
    maxWidth: 360,
    color: couleurs.texte,
    fontSize: 13,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowRadius: 6,
  },
});
