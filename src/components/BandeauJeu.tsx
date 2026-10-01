import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { couleurs, polices } from '../theme/theme';

// Bandeau en haut de tous les onglets : le logo et le titre du jeu.
export function BandeauJeu() {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.bandeau, { paddingTop: top + 8 }]}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  bandeau: {
    backgroundColor: couleurs.nuitClaire,
    borderBottomWidth: 1,
    borderBottomColor: couleurs.bord,
    paddingBottom: 8,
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
  logo: {
    width: 36,
    height: 36,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: couleurs.violetFonce,
    borderWidth: 1,
    borderColor: couleurs.bordOr,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: 34,
    height: 34,
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 19,
    fontWeight: '700',
  },
  titreOr: {
    color: couleurs.orClair,
    fontStyle: 'italic',
  },
  sousTitre: {
    color: couleurs.texteDoux,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
});
