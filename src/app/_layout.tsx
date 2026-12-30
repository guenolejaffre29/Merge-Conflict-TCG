import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, View } from 'react-native';

import { CartesEnLigneProvider } from '../cartesEnLigne/CartesEnLigneProvider';
import { IllustrationsProvider } from '../cartesEnLigne/IllustrationsProvider';
import { CarteEnGrandProvider } from '../components/carte/CarteEnGrand';
import { EcranAccueil } from '../components/EcranAccueil';
import { ErreursDonnees } from '../components/ErreursDonnees';
import { PorteInvitation } from '../components/PorteInvitation';
import { chargement } from '../donnees';
import { CompteProvider } from '../enLigne/CompteProvider';
import { ReglagesProvider } from '../sons/ReglagesProvider';
import { couleurs, POLICES_A_CHARGER } from '../theme/theme';

// L'écran de démarrage (app.json) reste affiché jusqu'au premier affichage de l'appli,
// où l'écran d'accueil prend le relais avec le même logo.
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 200, fade: true });

const cacherDemarrage = () => {
  SplashScreen.hideAsync().catch(() => {});
};

export default function RootLayout() {
  // Les titres (Playfair Display) sont dans l'appli : leur chargement est presque immédiat.
  const [policesChargees, erreurPolices] = useFonts(POLICES_A_CHARGER);
  if (!policesChargees && !erreurPolices) return <View style={styles.racine} />;
  if (!chargement.ok) {
    return (
      <View style={styles.racine} onLayout={cacherDemarrage}>
        <ErreursDonnees erreurs={chargement.erreurs} />
      </View>
    );
  }
  return (
    <View style={styles.racine} onLayout={cacherDemarrage}>
      {/* Titre de l'onglet du navigateur (web seulement) : sans lui, il restait vide. */}
      <Head>
        <title>Merge Conflict</title>
      </Head>
      {/* Compte Google d'abord : sur le site publié, le jeu ne s'ouvre qu'aux invités. */}
      <CompteProvider>
        <PorteInvitation>
          {/* Les onglets attendent les cartes modifiées en ligne, pendant l'écran d'accueil. */}
          <CartesEnLigneProvider>
            <IllustrationsProvider>
              {/* Réglages de l'appareil ici : la carte en grand suit aussi « cartes épurées ». */}
              <ReglagesProvider>
                {/* Clic droit sur une carte, n'importe où : la carte en grand. */}
                <CarteEnGrandProvider>
                  <Stack screenOptions={{ headerShown: false }} />
                  <EcranAccueil />
                </CarteEnGrandProvider>
              </ReglagesProvider>
            </IllustrationsProvider>
          </CartesEnLigneProvider>
        </PorteInvitation>
      </CompteProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  racine: {
    flex: 1,
    backgroundColor: couleurs.nuit,
  },
});
