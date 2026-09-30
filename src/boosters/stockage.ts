// Sauvegarde sur l'appareil des boosters gratuits déjà ouverts aujourd'hui.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { AUCUN_BOOSTER_OUVERT, BoostersDuJour, lireBoostersDuJour } from './boostersDuJour';

export const CLE_BOOSTERS_DU_JOUR = 'merge-conflict/boosters-du-jour/v1';

export async function chargerBoostersDuJour(): Promise<BoostersDuJour> {
  const texte = await AsyncStorage.getItem(CLE_BOOSTERS_DU_JOUR);
  if (texte === null) return AUCUN_BOOSTER_OUVERT;
  try {
    return lireBoostersDuJour(JSON.parse(texte));
  } catch {
    return AUCUN_BOOSTER_OUVERT;
  }
}

export async function sauvegarderBoostersDuJour(etat: BoostersDuJour): Promise<void> {
  await AsyncStorage.setItem(CLE_BOOSTERS_DU_JOUR, JSON.stringify(etat));
}
