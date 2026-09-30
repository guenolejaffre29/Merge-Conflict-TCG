import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { couleurs, degrades } from '../../theme/theme';
import { CarteVisuelle, DosDeCarte } from './CarteVisuelle';
import { BordCrante, IconeMerge, Rayons, Rayures } from './dessins';
import { InfosCarte } from './infosCarte';

type Props = {
  largeur?: number;
  // Carte mise en avant sur le sachet, comme le Pokémon d'un booster.
  vedette: InfosCarte | null;
  // De 0 à 1 : la bande du haut se détache quand on déchire le sachet.
  dechirure?: Animated.Value;
};

export const FORMAT_PAQUET = 1.62;

// Aluminium du sachet : violet profond avec des reflets clairs, et bords argentés.
const ALU: readonly [string, string, ...string[]] = ['#9A52C4', '#5A1D78', '#2A0E38', '#4A1860', '#8B3FB2'];
const BORD = '#CDBBD9';
const BORD_FONCE = '#8E77A0';

// Sachet de booster façon Pokémon ou Magic : bords crantés argentés, aluminium violet,
// rayons de lumière derrière la carte vedette, éventail de cartes et bandeau d'édition.
export function Paquet({ largeur = 220, vedette, dechirure }: Props) {
  const f = largeur / 220;
  const hauteur = largeur * FORMAT_PAQUET;
  const cran = 12 * f;
  const bande = 30 * f;
  const [reflet] = useState(() => new Animated.Value(0));
  const [rotation] = useState(() => new Animated.Value(0));

  // Reflet de lumière qui balaie le sachet, et rayons qui tournent lentement.
  useEffect(() => {
    const boucle = Animated.loop(
      Animated.sequence([
        Animated.timing(reflet, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
        Animated.delay(1400),
        Animated.timing(reflet, { toValue: 0, duration: 0, useNativeDriver: false }),
      ]),
    );
    const tour = Animated.loop(
      Animated.timing(rotation, { toValue: 1, duration: 24000, easing: Easing.linear, useNativeDriver: false }),
    );
    boucle.start();
    tour.start();
    return () => {
      boucle.stop();
      tour.stop();
    };
  }, [reflet, rotation]);

  const zero = dechirure ?? new Animated.Value(0);
  const bandeStyle = {
    opacity: zero.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
    transform: [
      { translateY: zero.interpolate({ inputRange: [0, 1], outputRange: [0, -70 * f] }) },
      { translateX: zero.interpolate({ inputRange: [0, 1], outputRange: [0, 40 * f] }) },
      { rotate: zero.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '14deg'] }) },
    ],
  };
  const largeurVedette = 92 * f;
  const rayons = 230 * f;

  return (
    <View style={[styles.paquet, { width: largeur, height: hauteur }]}>
      {/* Bande du haut, soudée et crantée, qui part quand on déchire. */}
      <Animated.View style={[styles.bande, { height: cran + bande }, bandeStyle]}>
        <BordCrante largeur={largeur} hauteur={cran} couleur={BORD} />
        <LinearGradient colors={[BORD, BORD_FONCE]} style={[styles.remplir, styles.centre]}>
          <Rayures couleur="#FFFFFF" ecart={4 * f} opacite={0.18} />
          <Text style={[styles.bandeTexte, { fontSize: 8.5 * f }]}>✂ DÉCHIRER ICI ✂</Text>
        </LinearGradient>
      </Animated.View>

      <View style={[styles.corps, { top: cran + bande, bottom: cran + 10 * f }]}>
        <LinearGradient
          colors={ALU}
          locations={[0, 0.3, 0.55, 0.8, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Rayures couleur="#FFFFFF" ecart={10 * f} opacite={0.04} />

        {/* Rayons qui tournent derrière les cartes */}
        <View style={[StyleSheet.absoluteFill, styles.centre, { top: 70 * f }]}>
          <Animated.View
            style={{
              transform: [{ rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
            }}
          >
            <Rayons taille={rayons} couleur={couleurs.orClair} nombre={18} opacite={0.16} />
          </Animated.View>
        </View>

        {/* Logo */}
        <View style={[styles.centre, { paddingTop: 8 * f, gap: 1 * f }]}>
          <LinearGradient
            colors={degrades.or}
            style={[
              styles.centre,
              styles.medaillon,
              { width: 30 * f, height: 30 * f, borderRadius: 15 * f, borderWidth: 1.5 * f },
            ]}
          >
            <IconeMerge taille={19 * f} couleur={couleurs.encre} />
          </LinearGradient>
          <Text style={[styles.logo, { fontSize: 21 * f, lineHeight: 22 * f }]}>MERGE</Text>
          <Text style={[styles.logo, { fontSize: 21 * f, lineHeight: 22 * f }]}>CONFLICT</Text>
          <Text style={[styles.tcg, { fontSize: 7.5 * f }]}>TRADING CARD GAME</Text>
        </View>

        {/* Éventail de cartes : deux dos et la carte vedette devant */}
        <View style={[styles.remplir, styles.centre]}>
          <View style={[styles.halo, { width: 120 * f, height: 120 * f, borderRadius: 60 * f }]} />
          <View style={[styles.eventail, { transform: [{ rotate: '-16deg' }, { translateX: -34 * f }] }]}>
            <DosDeCarte largeur={largeurVedette * 0.86} />
          </View>
          <View style={[styles.eventail, { transform: [{ rotate: '14deg' }, { translateX: 34 * f }] }]}>
            <DosDeCarte largeur={largeurVedette * 0.86} />
          </View>
          {vedette ? (
            <View style={{ transform: [{ rotate: '-3deg' }] }}>
              <CarteVisuelle carte={vedette} rarete="Secrète" largeur={largeurVedette} miniature />
            </View>
          ) : null}
        </View>

        {/* Bandeau du bas */}
        <LinearGradient
          colors={['#8E6618', '#F5D98A', '#D8A93B', '#FBE7A1', '#8E6618']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.centre, { paddingVertical: 4 * f }]}
        >
          <Text style={[styles.edition, { fontSize: 9.5 * f }]}>ÉDITION RENTRÉE 2026</Text>
        </LinearGradient>
        <View style={[styles.ligneBas, { paddingVertical: 5 * f, paddingHorizontal: 10 * f }]}>
          <Text style={[styles.cartes, { fontSize: 8 * f }]}>IUT INFO</Text>
          <View style={[styles.pastilleCartes, { borderRadius: 8 * f, paddingHorizontal: 6 * f }]}>
            <Text style={[styles.cartesNombre, { fontSize: 8.5 * f }]}>5 CARTES</Text>
          </View>
        </View>

        {/* Reflet qui balaie l'aluminium */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.reflet,
            {
              width: largeur * 0.55,
              transform: [
                { translateX: reflet.interpolate({ inputRange: [0, 1], outputRange: [-largeur, largeur * 1.4] }) },
                { rotate: '20deg' },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        {/* Plis de l'aluminium sur les côtés */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0.35)', 'rgba(255,255,255,0.08)', 'rgba(0,0,0,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.pli, { left: 0, width: 14 * f }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0)', 'rgba(255,255,255,0.08)', 'rgba(0,0,0,0.35)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.pli, { right: 0, width: 14 * f }]}
        />
      </View>

      {/* Soudure et bord cranté du bas */}
      <View style={[styles.bas, { height: cran + 10 * f }]}>
        <LinearGradient colors={[BORD_FONCE, BORD]} style={{ height: 10 * f }}>
          <Rayures couleur="#FFFFFF" ecart={4 * f} opacite={0.18} />
        </LinearGradient>
        <BordCrante largeur={largeur} hauteur={cran} couleur={BORD} bas />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  paquet: {
    filter: 'drop-shadow(0px 10px 18px rgba(0,0,0,0.55))',
  },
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
    color: '#3A2248',
    fontWeight: '900',
    letterSpacing: 2,
  },
  medaillon: {
    borderColor: '#FBE7A1',
  },
  logo: {
    color: couleurs.orClair,
    fontWeight: '900',
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.7)',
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
    backgroundColor: 'rgba(245,217,138,0.16)',
    boxShadow: '0px 0px 40px rgba(245,217,138,0.5)',
  },
  eventail: {
    position: 'absolute',
    opacity: 0.95,
  },
  edition: {
    color: couleurs.encre,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  ligneBas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cartes: {
    color: couleurs.lavande,
    fontWeight: '800',
    letterSpacing: 2,
  },
  pastilleCartes: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(245,217,138,0.6)',
    paddingVertical: 1,
  },
  cartesNombre: {
    color: couleurs.orClair,
    fontWeight: '900',
    letterSpacing: 1,
  },
  reflet: {
    position: 'absolute',
    top: -40,
    bottom: -40,
  },
  pli: {
    position: 'absolute',
    top: 0,
    bottom: 0,
  },
});
