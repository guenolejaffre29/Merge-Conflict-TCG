// Sauvegarde sur l'appareil des boosters gratuits déjà ouverts aujourd'hui.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { marquer } from '../collection/remiseAZero';
import { AUCUN_BOOSTER_OUVERT, BoostersDuJour, lireBoostersSauvegardes } from './boostersDuJour';

// v2 : réserve marquée de la remise à zéro du 2026-10-05 ; la v1 reste sur l'appareil, ignorée.
export const CLE_BOOSTERS_DU_JOUR = 'merge-conflict/boosters-du-jour/v2';

export async function chargerBoostersDuJour(): Promise<BoostersDuJour> {
  const texte = await AsyncStorage.getItem(CLE_BOOSTERS_DU_JOUR);
  if (texte === null) return AUCUN_BOOSTER_OUVERT;
  try {
    return lireBoostersSauvegardes(JSON.parse(texte));
  } catch {
    return AUCUN_BOOSTER_OUVERT;
  }
}

export async function sauvegarderBoostersDuJour(etat: BoostersDuJour): Promise<void> {
  await AsyncStorage.setItem(CLE_BOOSTERS_DU_JOUR, JSON.stringify(marquer(etat)));
}
