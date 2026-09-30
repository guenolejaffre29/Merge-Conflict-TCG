// Succès, en logique pure : où en est le joueur pour chaque succès de data/succes.json,
// et lesquels débloquer. Un succès débloqué le reste, même si le chiffre redescend.

import type { Succes } from '../donnees';

// Chiffres du joueur mesurés par les conditions des succès.
export type StatistiquesSucces = {
  parties: number;
  victoires: number;
  defaites: number;
  victoiresParfaites: number;
  meilleureSerie: number;
  // Moins de tours pour gagner une partie (null : aucune victoire).
  victoireLaPlusRapide: number | null;
  partiesADeux: number;
  meilleureSerieDefi: number;
  defisGagnes: number;
  cartesDifferentes: number;
  cartesExistantes: number;
  cartesSecretes: number;
  amis: number;
};

// Avancée vers un succès : `valeur` sur `objectif` (le texte dit comment la lire).
export function avancee(succes: Succes, stats: StatistiquesSucces): { valeur: number; objectif: number; atteint: boolean } {
  const { type, nombre = 0 } = succes.condition;
  const compte = (valeur: number, objectif = nombre) => ({ valeur: Math.min(valeur, objectif), objectif, atteint: valeur >= objectif });
  switch (type) {
    case 'parties':
      return compte(stats.parties);
    case 'victoires':
      return compte(stats.victoires);
    case 'defaites':
      return compte(stats.defaites);
    case 'victoires_parfaites':
      return compte(stats.victoiresParfaites);
    case 'serie':
      return compte(stats.meilleureSerie);
    case 'victoire_en_tours': {
      const atteint = stats.victoireLaPlusRapide !== null && stats.victoireLaPlusRapide <= nombre;
      return { valeur: atteint ? 1 : 0, objectif: 1, atteint };
    }
    case 'parties_a_deux':
      return compte(stats.partiesADeux);
    case 'serie_defi':
      return compte(stats.meilleureSerieDefi);
    case 'defis_gagnes':
      return compte(stats.defisGagnes);
    case 'cartes_differentes':
      return compte(stats.cartesDifferentes);
    case 'collection_complete':
      return compte(stats.cartesDifferentes, stats.cartesExistantes);
    case 'cartes_secretes':
      return compte(stats.cartesSecretes);
    case 'amis':
      return compte(stats.amis);
  }
}

// Succès débloqués : identifiant et date (ISO).
export type EtatSucces = { debloques: { id: string; date: string }[] };

export const AUCUN_SUCCES: EtatSucces = { debloques: [] };

export function estDebloque(etat: EtatSucces, id: string): boolean {
  return etat.debloques.some((d) => d.id === id);
}

// Succès atteints mais pas encore débloqués.
export function aDebloquer(liste: Succes[], etat: EtatSucces, stats: StatistiquesSucces): Succes[] {
  return liste.filter((s) => !estDebloque(etat, s.id) && avancee(s, stats).atteint);
}

export function debloquer(etat: EtatSucces, ids: string[], date: Date): EtatSucces {
  const nouveaux = ids.filter((id, i) => !estDebloque(etat, id) && ids.indexOf(id) === i);
  if (nouveaux.length === 0) return etat;
  return { debloques: [...etat.debloques, ...nouveaux.map((id) => ({ id, date: date.toISOString() }))] };
}

export function lireEtatSucces(brut: unknown): EtatSucces {
  if (typeof brut !== 'object' || brut === null || !Array.isArray((brut as EtatSucces).debloques)) return AUCUN_SUCCES;
  const vus = new Set<string>();
  const debloques = (brut as EtatSucces).debloques.filter((d): d is { id: string; date: string } => {
    if (typeof d !== 'object' || d === null || typeof d.id !== 'string' || typeof d.date !== 'string' || vus.has(d.id)) {
      return false;
    }
    vus.add(d.id);
    return true;
  });
  return { debloques: debloques.map(({ id, date }) => ({ id, date })) };
}
