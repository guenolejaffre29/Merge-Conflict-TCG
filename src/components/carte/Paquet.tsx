import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { couleurs, degrades } from '../../theme/theme';
import { CarteVisuelle } from './CarteVisuelle';
import { BordCrante, IconeMerge, Rayures } from './dessins';
import { InfosCarte } from './infosCarte';

type Props = {
  largeur?: number;
  // Carte mise en avant sur le sachet, comme le Pokémon d'un booster.
  vedette: InfosCarte | null;
  // De 0 à 1 : la bande du haut se détache quand on déchire le sachet.
  dechirure?: Animated.Value;
};

export const FORMAT_PAQUET = 1.6;

// Sachet de booster façon Pokémon ou Magic : bords crantés, aluminium violet, logo et carte vedette.
export function Paquet({ largeur = 220, vedette, dechirure }: Props) {
  const f = largeur / 220;
  const hauteur = largeur * FORMAT_PAQUET;
  const cran = 16 * f;
  const bande = 34 * f;
  const [reflet] = useState(() => new Animated.Value(0));

  // Reflet de lumière qui balaie le sachet en boucle.
  useEffect(() => {
    const boucle = Animated.loop(
      Animated.sequence([
        Animated.timing(reflet, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.delay(1200),
        Animated.timing(reflet, { toValue: 0, duration: 0, useNativeDriver: false }),
      ]),
    );
    boucle.start();
    return () => boucle.stop();
  }, [reflet]);

  const zero = dechirure ?? new Animated.Value(0);
  const bandeStyle = {
    opacity: zero.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
    transform: [
      { translateY: zero.interpolate({ inputRange: [0, 1], outputRange: [0, -70 * f] }) },
      { translateX: zero.interpolate({ inputRange: [0, 1], outputRange: [0, 40 * f] }) },
      { rotate: zero.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '14deg'] }) },
    ],
  };

  return (
    <View style={{ width: largeur, height: hauteur }}>
      {/* Bande du haut, qui part quand on déchire. */}
      <Animated.View style={[styles.bande, { height: cran + bande }, bandeStyle]}>
        <BordCrante largeur={largeur} hauteur={cran} couleur="#B7A3C4" />
        <LinearGradient colors={['#B7A3C4', '#7C5E90']} style={[styles.remplir, styles.centre]}>
          <Text style={[styles.bandeTexte, { fontSize: 9 * f }]}>▼ DÉCHIRER ICI ▼</Text>
        </LinearGradient>
      </Animated.View>

      <View style={[styles.corps, { top: cran + bande, bottom: cran }]}>
        <LinearGradient
          colors={['#8B3FB2', '#4A1860', '#2A0E38', '#6A2590']}
          locations={[0, 0.35, 0.7, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Rayures couleur="#FFFFFF" ecart={12 * f} opacite={0.05} />

        {/* Logo */}
        <View style={[styles.centre, { paddingTop: 8 * f, gap: 1 * f }]}>
          <LinearGradient
            colors={degrades.or}
            style={[styles.centre, { width: 32 * f, height: 32 * f, borderRadius: 16 * f }]}
          >
            <IconeMerge taille={20 * f} couleur={couleurs.encre} />
          </LinearGradient>
          <Text style={[styles.logo, { fontSize: 22 * f, lineHeight: 23 * f }]}>MERGE</Text>
          <Text style={[styles.logo, { fontSize: 22 * f, lineHeight: 23 * f }]}>CONFLICT</Text>
          <Text style={[styles.tcg, { fontSize: 9 * f }]}>TRADING CARD GAME</Text>
        </View>

        {/* Carte vedette, inclinée */}
        <View style={[styles.remplir, styles.centre]}>
          <View style={[styles.halo, { width: 130 * f, height: 130 * f, borderRadius: 65 * f }]} />
          {vedette ? (
            <View style={{ transform: [{ rotate: '-8deg' }] }}>
              <CarteVisuelle carte={vedette} rarete="Secrète" largeur={84 * f} miniature />
            </View>
          ) : null}
        </View>

        {/* Bandeau du bas */}
        <LinearGradient
          colors={degrades.or}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.centre, { paddingVertical: 5 * f }]}
        >
          <Text style={[styles.edition, { fontSize: 10 * f }]}>ÉDITION RENTRÉE 2026</Text>
        </LinearGradient>
        <View style={[styles.centre, { paddingVertical: 6 * f }]}>
          <Text style={[styles.cartes, { fontSize: 10 * f }]}>BOOSTER · 5 CARTES</Text>
        </View>

        {/* Reflet qui balaie l'aluminium */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.reflet,
            {
              width: largeur * 0.6,
              transform: [
                { translateX: reflet.interpolate({ inputRange: [0, 1], outputRange: [-largeur, largeur * 1.4] }) },
                { rotate: '20deg' },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>

      <View style={[styles.bas, { height: cran }]}>
        <BordCrante largeur={largeur} hauteur={cran} couleur="#6A2590" bas />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bande: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
  },
  corps: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  bas: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  remplir: {
    flex: 1,
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bandeTexte: {
    color: '#2A1433',
    fontWeight: '800',
    letterSpacing: 2,
  },
  logo: {
    color: couleurs.orClair,
    fontWeight: '900',
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 2 },
  },
  tcg: {
    color: couleurs.lavande,
    fontWeight: '800',
    letterSpacing: 3,
  },
  halo: {
    position: 'absolute',
    backgroundColor: 'rgba(245,217,138,0.18)',
    boxShadow: '0px 0px 40px rgba(245,217,138,0.55)',
  },
  edition: {
    color: couleurs.encre,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  cartes: {
    color: couleurs.lavandeClaire,
    fontWeight: '800',
    letterSpacing: 2,
  },
  reflet: {
    position: 'absolute',
    top: -40,
    bottom: -40,
  },
});
