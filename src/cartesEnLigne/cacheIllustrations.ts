// Copie sur l'appareil des illustrations envoyées par les admins (documents illustrations/{id}).
// Chaque image pèse environ 100 Ko : les relire toutes à chaque lancement coûtait autant de
// lectures Firestore et de transfert (forfait gratuit : 50 000 lectures par jour, 10 Gio de sortie
// par mois). Avec cette copie, le jeu ne demande que les images modifiées depuis la dernière
// (champ `modifie`), et compte les documents pour voir s'il y en a eu de supprimées.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { IllustrationEnLigne } from './illustrations';

// Date du document (Timestamp de Firestore), gardée exactement pour ne pas relire la dernière image.
export type Horodatage = { secondes: number; nanos: number };
export type IllustrationDatee = { illustration: IllustrationEnLigne; modifie: Horodatage };
export type CacheIllustrations = Map<string, IllustrationDatee>;

export const CLE_ILLUSTRATIONS = 'merge-conflict/illustrations/v1';
// Sur le web, l'appareil garde ses données dans le localStorage du navigateur (environ 5 Mo pour
// tout le jeu) : au-delà, on ne garde pas de copie, le jeu relit tout comme avant.
const TAILLE_MAX = 3_000_000;

function comparer(a: Horodatage, b: Horodatage): number {
  return a.secondes - b.secondes || a.nanos - b.nanos;
}

// Date la plus récente de la copie ; null si elle est vide.
export function plusRecente(cache: CacheIllustrations): Horodatage | null {
  let max: Horodatage | null = null;
  for (const { modifie } of cache.values()) if (max === null || comparer(modifie, max) > 0) max = modifie;
  return max;
}

// Copie mise à jour avec des documents reçus (nouveaux ou modifiés).
export function fusionner(cache: CacheIllustrations, recues: Iterable<[string, IllustrationDatee]>): CacheIllustrations {
  const resultat = new Map(cache);
  for (const [id, recue] of recues) resultat.set(id, recue);
  return resultat;
}

export function illustrationsSeules(cache: CacheIllustrations): Map<string, IllustrationEnLigne> {
  return new Map([...cache].map(([id, { illustration }]) => [id, illustration] as const));
}

function estDate(v: unknown): v is Horodatage {
  const d = v as Horodatage;
  return typeof d === 'object' && d !== null && Number.isFinite(d.secondes) && Number.isFinite(d.nanos);
}

export function lireCache(brut: unknown): CacheIllustrations {
  const resultat: CacheIllustrations = new Map();
  if (typeof brut !== 'object' || brut === null) return resultat;
  for (const [id, valeur] of Object.entries(brut as Record<string, unknown>)) {
    const v = valeur as { illustration?: Partial<IllustrationEnLigne>; modifie?: unknown };
    const ill = v?.illustration;
    if (
      !estDate(v?.modifie) ||
      typeof ill?.image !== 'string' ||
      ![ill.gauche, ill.haut, ill.zoom].every((n) => typeof n === 'number' && Number.isFinite(n))
    ) {
      continue;
    }
    resultat.set(id, { illustration: ill as IllustrationEnLigne, modifie: v.modifie });
  }
  return resultat;
}

export async function chargerCache(): Promise<CacheIllustrations> {
  try {
    const texte = await AsyncStorage.getItem(CLE_ILLUSTRATIONS);
    return texte === null ? new Map() : lireCache(JSON.parse(texte));
  } catch {
    return new Map();
  }
}

export async function sauvegarderCache(cache: CacheIllustrations): Promise<void> {
  try {
    const texte = JSON.stringify(Object.fromEntries(cache));
    if (texte.length > TAILLE_MAX) await AsyncStorage.removeItem(CLE_ILLUSTRATIONS);
    else await AsyncStorage.setItem(CLE_ILLUSTRATIONS, texte);
  } catch {
    // Appareil plein : on se passe de copie.
  }
}
