// Sauvegarde des decks sur l'appareil.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { Deck, lireDecks } from './decks';

export const CLE_DECKS = 'merge-conflict/decks/v1';

export type SauvegardeDecks = { decks: Deck[]; choisi: string | null };

export async function chargerDecks(): Promise<SauvegardeDecks> {
  const texte = await AsyncStorage.getItem(CLE_DECKS);
  if (texte === null) return { decks: [], choisi: null };
  try {
    return lireSauvegardeDecks(JSON.parse(texte));
  } catch {
    return { decks: [], choisi: null };
  }
}

// Relit une sauvegarde de decks (de l'appareil ou en ligne), en ignorant ce qui est mal formé.
export function lireSauvegardeDecks(donnees: unknown): SauvegardeDecks {
  const brut = (typeof donnees === 'object' && donnees !== null ? donnees : {}) as { decks?: unknown; choisi?: unknown };
  const decks = lireDecks(brut.decks);
  const choisi = typeof brut.choisi === 'string' && decks.some((d) => d.id === brut.choisi) ? brut.choisi : null;
  return { decks, choisi };
}

export async function sauvegarderDecks(sauvegarde: SauvegardeDecks): Promise<void> {
  await AsyncStorage.setItem(CLE_DECKS, JSON.stringify(sauvegarde));
}
