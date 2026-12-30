// Copie sur l'appareil des cartes modifiées en ligne, pour jouer avec elles même sans réseau.

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ModifCarte } from '../donnees';
import { DatesCartes, lireDates } from './copieCartes';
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

// Dates des cartes de la copie (copieCartes.ts), sous une clé à part : la copie garde son format
// (l'outil d'équilibrage la lit avec --en-ligne).
const CLE_DATES = 'merge-conflict/cartes-en-ligne/dates/v1';

export async function chargerDates(): Promise<DatesCartes> {
  try {
    const texte = await AsyncStorage.getItem(CLE_DATES);
    return texte === null ? {} : lireDates(JSON.parse(texte));
  } catch {
    return {};
  }
}

export async function sauvegarderDates(dates: DatesCartes): Promise<void> {
  await AsyncStorage.setItem(CLE_DATES, JSON.stringify(dates));
}
