import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, View } from 'react-native';

import { CartesEnLigneProvider } from '../cartesEnLigne/CartesEnLigneProvider';
import { IllustrationsProvider } from '../cartesEnLigne/IllustrationsProvider';
import { EcranAccueil } from '../components/EcranAccueil';
import { ErreursDonnees } from '../components/ErreursDonnees';
import { chargement } from '../donnees';
import { couleurs } from '../theme/theme';

// L'écran de démarrage (app.json) reste affiché jusqu'au premier affichage de l'appli,
// où l'écran d'accueil prend le relais avec le même logo.
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 200, fade: true });

const cacherDemarrage = () => {
  SplashScreen.hideAsync().catch(() => {});
};

export default function RootLayout() {
  if (!chargement.ok) {
    return (
      <View style={styles.racine} onLayout={cacherDemarrage}>
        <ErreursDonnees erreurs={chargement.erreurs} />
      </View>
    );
  }
  return (
    <View style={styles.racine} onLayout={cacherDemarrage}>
      {/* Les onglets attendent les cartes modifiées en ligne, pendant l'écran d'accueil. */}
      <CartesEnLigneProvider>
        <IllustrationsProvider>
          <Stack screenOptions={{ headerShown: false }} />
          <EcranAccueil />
        </IllustrationsProvider>
      </CartesEnLigneProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  racine: {
    flex: 1,
    backgroundColor: couleurs.nuit,
  },
});
