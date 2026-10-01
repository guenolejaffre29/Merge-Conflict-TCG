// Animations du combat : la carte qui s'élance pour attaquer, celle qui encaisse (secousse,
// éclat rouge, chiffre qui s'envole), la moyenne qui tremble, et les cartes qui font le trajet de la
// pioche à la main ou vers la défausse.

import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleProp, StyleSheet, ViewStyle } from 'react-native';

import { couleurs } from '../../theme/theme';
import { Scene, variationDe } from './scene';

// Scène de la dernière action, numérotée pour relancer les animations à chaque action.
export type SceneJouee = Scene & { id: number };

// Durée pendant laquelle l'écran garde la scène (cartes licenciées encore visibles).
export const DUREE_SCENE = 1100;
// Moment où l'attaquant touche sa cible : les dégâts s'affichent à cet instant.
const IMPACT = 150;
// Une carte licenciée encaisse le coup avant de partir à la défausse.
export const DEPART_DEFAUSSE = IMPACT + 300;

// Le pilote natif n'existe pas dans un navigateur.
const natif = Platform.OS !== 'web';

// Direction de l'adversaire, vers laquelle une carte s'élance pour attaquer.
export type Direction = 'haut' | 'bas' | 'gauche' | 'droite';

// Élan d'une carte qui attaque : elle fonce vers l'adversaire puis revient à sa place.
export function Elan({
  jeton,
  vers,
  distance,
  children,
}: {
  jeton: number | null;
  vers: Direction;
  distance: number;
  children: ReactNode;
}) {
  const [avance] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (jeton === null) return;
    avance.setValue(0);
    Animated.sequence([
      Animated.timing(avance, { toValue: 1, duration: IMPACT, easing: Easing.in(Easing.quad), useNativeDriver: natif }),
      Animated.timing(avance, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.back(2)),
        useNativeDriver: natif,
      }),
    ]).start();
  }, [jeton, avance]);
  return (
    <Animated.View
      style={[
        jeton !== null && styles.devant,
        {
          transform: [
            {
              [vers === 'haut' || vers === 'bas' ? 'translateY' : 'translateX']: avance.interpolate({
                inputRange: [0, 1],
                outputRange: [0, vers === 'droite' || vers === 'bas' ? distance : -distance],
              }),
            } as { translateX: Animated.AnimatedInterpolation<number> },
            { scale: avance.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// Secousse horizontale, pour une carte touchée ou une moyenne qui baisse.
export function Secousse({
  jeton,
  amplitude = 6,
  style,
  children,
}: {
  jeton: number | null;
  amplitude?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [decalage] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (jeton === null) return;
    decalage.setValue(0);
    Animated.sequence([
      Animated.delay(IMPACT),
      ...[1, -1, 0.7, -0.7, 0.35, 0].map((v) =>
        Animated.timing(decalage, { toValue: v, duration: 55, easing: Easing.linear, useNativeDriver: natif }),
      ),
    ]).start();
  }, [jeton, decalage]);
  return (
    <Animated.View
      style={[
        style,
        {
          transform: [
            { translateX: decalage.interpolate({ inputRange: [-1, 1], outputRange: [-amplitude, amplitude] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// Chiffre de dégâts (rouge) ou de soin (vert) qui monte et s'efface. Joué une fois, à l'affichage.
export function ChiffreFlottant({ valeur, style }: { valeur: number; style?: StyleProp<ViewStyle> }) {
  const [temps] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.sequence([
      Animated.delay(IMPACT),
      Animated.timing(temps, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: natif }),
    ]).start();
  }, [temps]);
  const degats = valeur < 0;
  return (
    <Animated.View
      style={[
        styles.chiffre,
        style,
        {
          opacity: temps.interpolate({ inputRange: [0, 0.1, 0.7, 1], outputRange: [0, 1, 1, 0] }),
          transform: [
            { translateY: temps.interpolate({ inputRange: [0, 1], outputRange: [0, -38] }) },
            { scale: temps.interpolate({ inputRange: [0, 0.15, 0.3, 1], outputRange: [0.6, 1.35, 1, 1] }) },
          ],
        },
      ]}
    >
      <Animated.Text style={[styles.chiffreTexte, degats ? styles.chiffreDegats : styles.chiffreSoin]}>
        {valeur > 0 ? `+${valeur}` : valeur}
      </Animated.Text>
    </Animated.View>
  );
}

// Éclat rouge sur une carte qui prend un coup.
function Eclat({ rayon }: { rayon: number }) {
  const [temps] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.sequence([
      Animated.delay(IMPACT),
      Animated.timing(temps, { toValue: 1, duration: 80, useNativeDriver: natif }),
      Animated.timing(temps, { toValue: 0, duration: 380, useNativeDriver: natif }),
    ]).start();
  }, [temps]);
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        styles.eclat,
        { borderRadius: rayon, opacity: temps.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] }) },
      ]}
    />
  );
}

// Rectangle d'une carte à l'écran, avec son inclinaison en degrés.
export type Position = { x: number; y: number; largeur: number; hauteur: number; angle?: number };

// Carte qui fait le trajet d'un point à un autre (de la pioche à la main, du plateau ou de la main
// à la défausse) puis reste à l'arrivée. Elle est dessinée à la taille d'arrivée.
export function Trajet({
  depart,
  arrivee,
  delai = 0,
  duree = 480,
  children,
}: {
  depart: Position;
  arrivee: Position;
  delai?: number;
  duree?: number;
  children: ReactNode;
}) {
  const [temps] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.sequence([
      Animated.delay(delai),
      Animated.timing(temps, { toValue: 1, duration: duree, easing: Easing.inOut(Easing.cubic), useNativeDriver: natif }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [temps, delai, duree]);
  const entre = (a: number, b: number) => temps.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  const dx = depart.x + depart.largeur / 2 - (arrivee.x + arrivee.largeur / 2);
  const dy = depart.y + depart.hauteur / 2 - (arrivee.y + arrivee.hauteur / 2);
  return (
    <Animated.View
      style={[
        styles.trajet,
        {
          left: arrivee.x,
          top: arrivee.y,
          width: arrivee.largeur,
          transform: [
            { translateX: entre(dx, 0) },
            { translateY: entre(dy, 0) },
            {
              rotate: temps.interpolate({
                inputRange: [0, 1],
                outputRange: [`${depart.angle ?? 0}deg`, `${arrivee.angle ?? 0}deg`],
              }),
            },
            { scale: entre(depart.largeur / arrivee.largeur, 1) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// Une carte du plateau avec ses animations de la dernière action.
export function CarteAnimee({
  scene,
  uid,
  vers,
  largeur,
  children,
}: {
  scene: SceneJouee | null;
  uid: string;
  // Où se trouve l'adversaire de cette carte.
  vers: Direction;
  largeur: number;
  children: ReactNode;
}) {
  const variation = variationDe(scene, uid);
  const attaque = scene?.attaquant?.uid === uid;
  return (
    <Elan jeton={attaque ? scene!.id : null} vers={vers} distance={Math.round(largeur * 0.45)}>
      <Secousse jeton={variation < 0 ? scene!.id : null} amplitude={Math.max(4, largeur * 0.05)}>
        {children}
        {variation < 0 ? <Eclat key={scene!.id} rayon={largeur / 10} /> : null}
      </Secousse>
      {variation !== 0 ? <ChiffreFlottant key={scene!.id} valeur={variation} style={styles.surLaCarte} /> : null}
    </Elan>
  );
}

// Barre de moyenne qui glisse vers sa nouvelle valeur.
export function BarreAnimee({ part, colors }: { part: number; colors: readonly [string, string, ...string[]] }) {
  const [largeur] = useState(() => new Animated.Value(part));
  useEffect(() => {
    Animated.timing(largeur, {
      toValue: part,
      duration: 500,
      delay: IMPACT,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [part, largeur]);
  return (
    <Animated.View
      style={[styles.barre, { width: largeur.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}
    >
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  trajet: {
    position: 'absolute',
    zIndex: 12,
    pointerEvents: 'none',
  },
  devant: {
    zIndex: 2,
  },
  chiffre: {
    position: 'absolute',
    pointerEvents: 'none',
    alignItems: 'center',
  },
  surLaCarte: {
    top: '28%',
    left: 0,
    right: 0,
  },
  chiffreTexte: {
    fontSize: 30,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  chiffreDegats: {
    color: '#FF5C74',
  },
  chiffreSoin: {
    color: '#7CE0A0',
  },
  eclat: {
    pointerEvents: 'none',
    backgroundColor: couleurs.rouge,
  },
  barre: {
    height: '100%',
  },
});
