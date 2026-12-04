// Cartes ajoutées ou modifiées en ligne par les admins, telles qu'on les lit dans Firestore
// (documents cartes/{id}) ou dans la copie gardée sur l'appareil.

import type { GenreCarte, ModifCarte } from '../donnees';

export const LONGUEUR_MAX_CONTENU = 20000;

// Document cartes/{id} : la carte en JSON, comme dans data/cartes/. Une carte réservée aux
// admins porte en plus `"admins_seulement": true` dans ce JSON (les règles Firestore n'acceptent
// pas d'autre champ dans le document) ; une version du jeu qui ne connaît pas ce champ refuse la
// carte, elle reste donc cachée là aussi.
export type DocumentCarte = { genre: GenreCarte; nom: string; contenu: string };

const CHAMP_ADMINS = 'admins_seulement';

export function documentDeModif(modif: ModifCarte): DocumentCarte {
  const nom = (modif.carte as { nom?: unknown }).nom;
  const carte = modif.adminsSeulement ? { ...(modif.carte as object), [CHAMP_ADMINS]: true } : modif.carte;
  return {
    genre: modif.genre,
    nom: typeof nom === 'string' ? nom.slice(0, 100) : modif.id,
    contenu: JSON.stringify(carte),
  };
}

// Relit un document cartes/{id} ; null s'il est abîmé.
export function lireModif(id: string, brut: unknown): ModifCarte | null {
  if (typeof brut !== 'object' || brut === null) return null;
  const d = brut as Record<string, unknown>;
  if ((d.genre !== 'personnage' && d.genre !== 'sort') || typeof d.contenu !== 'string') return null;
  try {
    const carte: unknown = JSON.parse(d.contenu);
    if (typeof carte === 'object' && carte !== null && CHAMP_ADMINS in carte) {
      const { [CHAMP_ADMINS]: reservee, ...reste } = carte as Record<string, unknown>;
      return { id, genre: d.genre, carte: reste, adminsSeulement: reservee === true };
    }
    return { id, genre: d.genre, carte };
  } catch {
    return null;
  }
}

// Relit la copie gardée sur l'appareil (liste de documents avec leur identifiant).
export function lireModifsSauvegardees(brut: unknown): ModifCarte[] {
  if (!Array.isArray(brut)) return [];
  return brut.flatMap((element) => {
    if (typeof element !== 'object' || element === null) return [];
    const { id, ...document } = element as { id?: unknown };
    if (typeof id !== 'string') return [];
    return lireModif(id, document) ?? [];
  });
}

export function modifsASauvegarder(modifs: ModifCarte[]): (DocumentCarte & { id: string })[] {
  return modifs.map((m) => ({ id: m.id, ...documentDeModif(m) }));
}

// Deux listes donnent-elles les mêmes cartes ?
export function memesModifs(a: ModifCarte[], b: ModifCarte[]): boolean {
  return JSON.stringify(modifsASauvegarder(a)) === JSON.stringify(modifsASauvegarder(b));
}
