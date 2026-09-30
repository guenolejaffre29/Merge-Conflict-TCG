// Sauvegarde sur l'appareil de la progression des quêtes.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { lireSuivi, Suivi, SUIVI_VIDE } from './progression';

export const CLE_QUETES = 'merge-conflict/quetes/v1';

export async function chargerSuivi(): Promise<Suivi> {
  const texte = await AsyncStorage.getItem(CLE_QUETES);
  if (texte === null) return SUIVI_VIDE;
  try {
    return lireSuivi(JSON.parse(texte));
  } catch {
    return SUIVI_VIDE;
  }
}

export async function sauvegarderSuivi(suivi: Suivi): Promise<void> {
  await AsyncStorage.setItem(CLE_QUETES, JSON.stringify(suivi));
}
