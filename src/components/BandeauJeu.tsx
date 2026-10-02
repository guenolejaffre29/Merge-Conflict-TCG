import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { couleurs, polices } from '../theme/theme';
import { BoutonAvis } from './DonnerAvis';

// Bandeau en haut de tous les onglets, comme l'« En-tête » du fichier Figma : le logo (une branche
// de git dans un cadre doré), le titre du jeu et le bouton « Donner mon avis », sur un voile violet
// qui laisse voir le ciel étoilé, avec un filet doré en bas.
export function BandeauJeu() {
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const telephone = width < 640;
  const f = telephone ? 0.8 : 1;
  return (
    <View style={[styles.bandeau, { paddingTop: top + (telephone ? 12 : 13), paddingBottom: telephone ? 11 : 13 }]}>
      <LinearGradient
        colors={['rgba(59,20,80,0.85)', 'rgba(36,16,48,0.75)', 'rgba(22,9,32,0.85)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.contenu}>
        <View style={[styles.marque, { gap: 14 * f }]}>
          <LinearGradient
            colors={[couleurs.violetVif, couleurs.violetFonce]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={[styles.logo, { width: 28 * f, height: 44 * f, borderRadius: 12 * f }]}
          >
            <Branche taille={24 * f} />
          </LinearGradient>
          <View>
            <Text style={[styles.titre, { fontSize: 26 * f, lineHeight: 35 * f }]}>
              Merge <Text style={styles.titreOr}>Conflict</Text>
            </Text>
            <Text style={[styles.sousTitre, { fontSize: 9 * f, letterSpacing: 2 * f }]}>Le jeu de cartes de l’IUT info</Text>
          </View>
        </View>
        {/* Retours des joueurs, à portée de main sur tous les onglets. */}
        <BoutonAvis />
      </View>
      {/* Filet doré en bas du bandeau, plus vif au milieu. */}
      <LinearGradient
        colors={['rgba(216,169,59,0)', 'rgba(216,169,59,0.8)', 'rgba(216,169,59,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.filet}
      />
    </View>
  );
}

// Icône « branche » de git, tracée en or.
function Branche({ taille }: { taille: number }) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke={couleurs.orClair} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Line x1={6} y1={3} x2={6} y2={15} />
      <Circle cx={18} cy={6} r={3} />
      <Circle cx={6} cy={18} r={3} />
      <Path d="M18 9a9 9 0 0 1-9 9" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  bandeau: {
    paddingHorizontal: 16,
    zIndex: 1,
    boxShadow: '0px 6px 24px rgba(0,0,0,0.40)',
  },
  contenu: {
    width: '100%',
    maxWidth: 1240,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  marque: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filet: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    bottom: 0,
  },
  logo: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderTopColor: couleurs.orClair,
    borderLeftColor: couleurs.or,
    borderRightColor: couleurs.or,
    borderBottomColor: couleurs.orFonce,
    boxShadow: '0px 0px 16px rgba(216,169,59,0.45)',
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titreGras,
  },
  titreOr: {
    color: couleurs.orClair,
    fontFamily: polices.titreItalique,
  },
  sousTitre: {
    color: couleurs.texteDoux,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
});
