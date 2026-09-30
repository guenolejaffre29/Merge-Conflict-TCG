// Sauvegarde des decks sur l'appareil.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { Deck, lireDecks } from './decks';

export const CLE_DECKS = 'merge-conflict/decks/v1';

export type SauvegardeDecks = { decks: Deck[]; choisi: string | null };

export async function chargerDecks(): Promise<SauvegardeDecks> {
  const texte = await AsyncStorage.getItem(CLE_DECKS);
  if (texte === null) return { decks: [], choisi: null };
  try {
    const brut = JSON.parse(texte) as { decks?: unknown; choisi?: unknown };
    const decks = lireDecks(brut.decks);
    const choisi = typeof brut.choisi === 'string' && decks.some((d) => d.id === brut.choisi) ? brut.choisi : null;
    return { decks, choisi };
  } catch {
    return { decks: [], choisi: null };
  }
}

export async function sauvegarderDecks(sauvegarde: SauvegardeDecks): Promise<void> {
  await AsyncStorage.setItem(CLE_DECKS, JSON.stringify(sauvegarde));
}
