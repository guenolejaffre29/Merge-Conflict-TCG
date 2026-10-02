// Copie sur l'appareil des cartes modifiées en ligne, pour jouer avec elles même sans réseau.

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ModifCarte } from '../donnees';
import { lireModifsSauvegardees, modifsASauvegarder } from './modifs';

export const CLE_CARTES_EN_LIGNE = 'merge-conflict/cartes-en-ligne/v1';

// null : aucune copie sur l'appareil.
export async function chargerModifs(): Promise<ModifCarte[] | null> {
  try {
    const texte = await AsyncStorage.getItem(CLE_CARTES_EN_LIGNE);
    return texte === null ? null : lireModifsSauvegardees(JSON.parse(texte));
  } catch {
    return null;
  }
}

export async function sauvegarderModifs(modifs: ModifCarte[]): Promise<void> {
  await AsyncStorage.setItem(CLE_CARTES_EN_LIGNE, JSON.stringify(modifsASauvegarder(modifs)));
}
