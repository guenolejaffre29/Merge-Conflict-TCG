import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { couleurs, polices } from '../theme/theme';
import { BoutonAvis } from './DonnerAvis';

// Bandeau en haut de tous les onglets : le logo et le titre du jeu, et le bouton « Donner mon avis ».
export function BandeauJeu() {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.bandeau, { paddingTop: top + 8 }]}>
      <LinearGradient
        colors={['#3A1450', '#241030', '#1A0B24']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.contenu}>
        <View style={styles.logo}>
          <Image
            source={require('../../assets/splash-icon.png')}
            style={styles.image}
            accessibilityIgnoresInvertColors
          />
        </View>
        <View>
          <Text style={styles.titre}>
            Merge <Text style={styles.titreOr}>Conflict</Text>
          </Text>
          <Text style={styles.sousTitre}>Le jeu de cartes de l’IUT info</Text>
        </View>
        {/* Retours des joueurs, à portée de main sur tous les onglets. */}
        <BoutonAvis />
      </View>
      {/* Filet doré en bas du bandeau. */}
      <LinearGradient
        colors={['rgba(216,169,59,0)', 'rgba(245,217,138,0.85)', 'rgba(216,169,59,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.filet}
      />
      <LinearGradient
        colors={['rgba(216,169,59,0)', 'rgba(245,217,138,0.35)', 'rgba(216,169,59,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.filet, styles.filetBas]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bandeau: {
    backgroundColor: couleurs.nuitClaire,
    paddingBottom: 12,
    boxShadow: '0px 6px 18px rgba(0,0,0,0.45)',
    zIndex: 1,
    paddingHorizontal: 16,
  },
  contenu: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  filet: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    bottom: 3,
  },
  filetBas: {
    bottom: 0,
  },
  logo: {
    width: 46,
    height: 46,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: couleurs.violetFonce,
    borderWidth: 1,
    borderColor: couleurs.bordOr,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 44,
    height: 44,
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 27,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  titreOr: {
    color: couleurs.orClair,
    fontStyle: 'italic',
  },
  sousTitre: {
    color: couleurs.texteDoux,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2.2,
    textTransform: 'uppercase',
    marginTop: 2,
  },
});
