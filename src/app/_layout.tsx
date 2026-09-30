import { Stack } from 'expo-router';

import { ErreursDonnees } from '../components/ErreursDonnees';
import { chargement } from '../donnees';

export default function RootLayout() {
  if (!chargement.ok) {
    return <ErreursDonnees erreurs={chargement.erreurs} />;
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}
