// Sauvegarde de la collection sur l'appareil (stockage local, aussi sur le web), doublée
// en ligne pour un joueur connecté (CollectionProvider).

import AsyncStorage from '@react-native-async-storage/async-storage';

import { Collection, COLLECTION_VIDE, lireCollectionSauvegardee } from './collection';
import { marquer } from './remiseAZero';

// Changer le numéro de version si le format de la collection change.
// v2 : collection marquée de la remise à zéro du 2026-10-05 ; la v1 reste sur l'appareil, ignorée.
export const CLE_COLLECTION = 'merge-conflict/collection/v2';

export async function chargerCollection(): Promise<Collection> {
  const texte = await AsyncStorage.getItem(CLE_COLLECTION);
  if (texte === null) return COLLECTION_VIDE;
  try {
    return lireCollectionSauvegardee(JSON.parse(texte));
  } catch {
    return COLLECTION_VIDE;
  }
}

export async function sauvegarderCollection(collection: Collection): Promise<void> {
  await AsyncStorage.setItem(CLE_COLLECTION, JSON.stringify(marquer(collection)));
}
