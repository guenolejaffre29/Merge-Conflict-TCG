// Écran d'accueil au lancement : le logo de l'écran de démarrage (app.json) reste à la même
// place, s'illumine et grandit, puis tout s'efface sur l'appli. Un toucher le passe (une fois
// les cartes du jeu prêtes).

import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions } from 'react-native';

import { useCartesEnLigne } from '../cartesEnLigne/CartesEnLigneProvider';
import { couleurs } from '../theme/theme';
import { Rayons } from './carte/dessins';

// Même largeur que `imageWidth` de expo-splash-screen dans app.json, pour que le logo ne saute pas.
const TAILLE_LOGO = 240;
const ENTREE = 700;
// Pause courte : le logo a fini de grandir, on passe au jeu dès que les cartes sont prêtes.
const PAUSE = 300;
const SORTIE = 400;

const natif = Platform.OS !== 'web';

export function EcranAccueil() {
  const { width, height } = useWindowDimensions();
  const [visible, setVisible] = useState(true);
  const [entree] = useState(() => new Animated.Value(0));
  const [sortie] = useState(() => new Animated.Value(0));
  const [tour] = useState(() => new Animated.Value(0));
  const ferme = useRef(false);
  // L'écran reste tant que les cartes du jeu ne sont pas choisies (cartes modifiées en ligne).
  const { pret } = useCartesEnLigne();
  const [animationFinie, setAnimationFinie] = useState(false);

  const fermer = useCallback(() => {
    if (ferme.current) return;
    ferme.current = true;
    Animated.timing(sortie, {
      toValue: 1,
      duration: SORTIE,
      easing: Easing.in(Easing.quad),
      useNativeDriver: natif,
    }).start(() => setVisible(false));
  }, [sortie]);

  useEffect(() => {
    const rotation = Animated.loop(
      Animated.timing(tour, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: natif }),
    );
    rotation.start();
    Animated.sequence([
      Animated.timing(entree, {
        toValue: 1,
        duration: ENTREE,
        easing: Easing.out(Easing.back(1.8)),
        useNativeDriver: natif,
      }),
      Animated.delay(PAUSE),
    ]).start(({ finished }) => {
      if (finished) setAnimationFinie(true);
    });
    return () => rotation.stop();
  }, [entree, tour]);

  useEffect(() => {
    if (animationFinie && pret) fermer();
  }, [animationFinie, pret, fermer]);

  if (!visible) return null;
  const rayons = Math.max(width, height) * 1.2;
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        styles.fond,
        { opacity: sortie.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
      ]}
    >
      <Pressable
        onPress={() => setAnimationFinie(true)}
        accessibilityLabel="Passer l’écran d’accueil"
        style={styles.centre}
      >
        <Animated.View
          style={[
            styles.rayons,
            {
              width: rayons,
              height: rayons,
              opacity: entree.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
              transform: [{ rotate: tour.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
            },
          ]}
        >
          <Rayons taille={rayons} couleur={couleurs.orClair} nombre={20} opacite={0.1} />
        </Animated.View>
        <Animated.View
          style={[
            styles.halo,
            {
              opacity: entree.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
              transform: [{ scale: entree.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }],
            },
          ]}
        />
        <Animated.Image
          // Logo réduit (540 px, WebP) : splash-icon.png (1024 px) reste pour l'écran de démarrage.
          source={require('../../assets/logo.webp')}
          accessibilityLabel="Merge Conflict"
          style={{
            width: TAILLE_LOGO,
            height: TAILLE_LOGO,
            transform: [
              { scale: entree.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) },
              { scale: sortie.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) },
            ],
          }}
        />
        <Animated.Text
          style={[
            styles.edition,
            {
              opacity: entree.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 0, 1], extrapolate: 'clamp' }),
              transform: [{ translateY: entree.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
            },
          ]}
        >
          ÉDITION RENTRÉE 2026
        </Animated.Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fond: {
    backgroundColor: couleurs.nuit,
    zIndex: 10,
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rayons: {
    position: 'absolute',
  },
  halo: {
    position: 'absolute',
    width: TAILLE_LOGO * 1.3,
    height: TAILLE_LOGO * 1.3,
    borderRadius: TAILLE_LOGO * 0.65,
    backgroundColor: 'rgba(245,217,138,0.08)',
    boxShadow: '0px 0px 80px rgba(245,217,138,0.35)',
  },
  edition: {
    position: 'absolute',
    top: '50%',
    marginTop: TAILLE_LOGO * 0.62,
    color: couleurs.lavande,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 4,
  },
});
