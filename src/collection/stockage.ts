// Sauvegarde de la collection sur l'appareil (stockage local, aussi sur le web).
// Sera remplacée ou doublée par la sauvegarde en ligne à l'étape 10.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { Collection, COLLECTION_VIDE, lireCollection } from './collection';

// Changer le numéro de version si le format de la collection change.
export const CLE_COLLECTION = 'merge-conflict/collection/v1';

export async function chargerCollection(): Promise<Collection> {
  const texte = await AsyncStorage.getItem(CLE_COLLECTION);
  if (texte === null) return COLLECTION_VIDE;
  try {
    return lireCollection(JSON.parse(texte));
  } catch {
    return COLLECTION_VIDE;
  }
}

export async function sauvegarderCollection(collection: Collection): Promise<void> {
  await AsyncStorage.setItem(CLE_COLLECTION, JSON.stringify(collection));
}
