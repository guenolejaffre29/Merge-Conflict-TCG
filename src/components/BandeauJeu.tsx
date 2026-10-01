import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { couleurs, polices } from '../theme/theme';

// Bandeau en haut de tous les onglets : le logo et le titre du jeu.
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
          <Image source={require('../../assets/splash-icon.png')} style={styles.image} accessibilityIgnoresInvertColors />
        </View>
        <View>
          <Text style={styles.titre}>
            Merge <Text style={styles.titreOr}>Conflict</Text>
          </Text>
          <Text style={styles.sousTitre}>Le jeu de cartes de l’IUT info</Text>
        </View>
      </View>
      {/* Filet doré en bas du bandeau. */}
      <LinearGradient
        colors={['rgba(216,169,59,0)', 'rgba(245,217,138,0.85)', 'rgba(216,169,59,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.filet}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bandeau: {
    backgroundColor: couleurs.nuitClaire,
    paddingBottom: 10,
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
    bottom: 0,
    height: 1,
  },
  logo: {
    width: 46,
    height: 46,
    borderRadius: 13,
    boxShadow: '0px 0px 14px rgba(216,169,59,0.45)',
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
    letterSpacing: 0.3,
    textShadowColor: 'rgba(182,92,224,0.65)',
    textShadowRadius: 12,
  },
  titreOr: {
    color: couleurs.orClair,
    fontStyle: 'italic',
    textShadowColor: 'rgba(245,217,138,0.7)',
  },
  sousTitre: {
    color: couleurs.texteDoux,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
});
