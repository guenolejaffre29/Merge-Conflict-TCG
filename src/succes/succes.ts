// Succès, en logique pure : où en est le joueur pour chaque succès de data/succes.json,
// et lesquels débloquer. Un succès débloqué le reste, même si le chiffre redescend.

import type { Collection } from '../collection/collection';
import type { ConditionSucces, ObjectifQuete, Succes } from '../donnees';
import { CarteDuJeu, mesurerCollection, totalPossible } from '../quetes/objectifs';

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
  // Conditions lues dans la collection (cartes_differentes, versions, exemplaires_max, cartes_completes).
  collection: MesureDeCollection;
  // Compteurs gardés avec les succès (boosters, god packs, échanges, quêtes).
  compteurs: CompteursSucces;
  // Toutes les quêtes du jour sont faites en ce moment.
  quetesDuJourFaites: boolean;
  // Cartes de la vitrine encore dans la collection.
  vitrine: number;
};

// Valeur du joueur et total possible pour une condition de collection.
export type MesureDeCollection = (condition: ConditionSucces) => { valeur: number; total: number };

export const SANS_MESURE: MesureDeCollection = () => ({ valeur: 0, total: 1 });

// Mesure de la collection pour les succès, avec les mêmes règles que les quêtes. En plus,
// cartes_completes : cartes qui existent en au moins deux raretés et sont possédées dans toutes.
export function mesureDeCollection(
  collection: Collection,
  cartes: CarteDuJeu[],
  raretesDe: (idCarte: string) => string[],
  ordre: string[],
): MesureDeCollection {
  return (condition) => {
    if (condition.type === 'cartes_completes') {
      const candidates = cartes.filter(
        (c) => (condition.genre === undefined || c.genre === condition.genre) && raretesDe(c.id).length >= 2,
      );
      const valeur = candidates.filter((c) => raretesDe(c.id).every((r) => (collection[c.id]?.[r] ?? 0) > 0)).length;
      return { valeur, total: candidates.length };
    }
    const objectif = { ...condition, nombre: condition.nombre ?? 1 } as unknown as ObjectifQuete;
    return {
      valeur: mesurerCollection(objectif, collection, cartes, raretesDe, ordre),
      total: totalPossible(objectif, cartes, raretesDe, ordre),
    };
  };
}

// Compteurs propres aux succès, sauvegardés avec eux.
export type CompteursSucces = {
  boosters: number;
  godPacks: number;
  echanges: number;
  quetesFinies: number;
  // Quêtes terminées déjà comptées (identifiant@période), pour ne compter chacune qu'une fois.
  quetesVues: string[];
  // Pour chaque rareté : le plus de cartes de cette rareté ou plus rares dans un même booster.
  meilleurBooster: Record<string, number>;
};

export const AUCUN_COMPTEUR: CompteursSucces = {
  boosters: 0,
  godPacks: 0,
  echanges: 0,
  quetesFinies: 0,
  quetesVues: [],
  meilleurBooster: {},
};

// Un booster ouvert : `raretes` sont celles de ses cartes, `ordre` va de la plus commune à la plus rare.
export function compterBooster(
  compteurs: CompteursSucces,
  raretes: string[],
  godPack: boolean,
  ordre: string[],
): CompteursSucces {
  const meilleurBooster = { ...compteurs.meilleurBooster };
  for (const seuil of ordre) {
    const n = raretes.filter((r) => ordre.indexOf(r) >= ordre.indexOf(seuil)).length;
    if (n > (meilleurBooster[seuil] ?? 0)) meilleurBooster[seuil] = n;
  }
  return {
    ...compteurs,
    boosters: compteurs.boosters + 1,
    godPacks: compteurs.godPacks + (godPack ? 1 : 0),
    meilleurBooster,
  };
}

export function compterEchange(compteurs: CompteursSucces): CompteursSucces {
  return { ...compteurs, echanges: compteurs.echanges + 1 };
}

// Quêtes terminées en ce moment (identifiant@période) : celles pas encore vues comptent une fois.
// Renvoie le même objet si rien ne change.
export function compterQuetes(compteurs: CompteursSucces, terminees: string[]): CompteursSucces {
  const nouvelles = terminees.filter((cle) => !compteurs.quetesVues.includes(cle));
  const memes = nouvelles.length === 0 && terminees.length === compteurs.quetesVues.length;
  if (memes) return compteurs;
  return { ...compteurs, quetesFinies: compteurs.quetesFinies + nouvelles.length, quetesVues: [...terminees] };
}

export function lireCompteurs(brut: unknown): CompteursSucces {
  if (typeof brut !== 'object' || brut === null) return AUCUN_COMPTEUR;
  const b = brut as Record<string, unknown>;
  const entier = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);
  const meilleur: Record<string, number> = {};
  if (typeof b.meilleurBooster === 'object' && b.meilleurBooster !== null) {
    for (const [rarete, n] of Object.entries(b.meilleurBooster)) meilleur[rarete] = entier(n);
  }
  return {
    boosters: entier(b.boosters),
    godPacks: entier(b.godPacks),
    echanges: entier(b.echanges),
    quetesFinies: entier(b.quetesFinies),
    quetesVues: Array.isArray(b.quetesVues) ? b.quetesVues.filter((c): c is string => typeof c === 'string') : [],
    meilleurBooster: meilleur,
  };
}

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
    case 'versions':
    case 'exemplaires_max':
    case 'cartes_completes': {
      const { valeur, total } = stats.collection(succes.condition);
      return compte(valeur, succes.condition.toutes ? Math.max(1, total) : nombre);
    }
    case 'collection_complete':
      return compte(stats.cartesDifferentes, stats.cartesExistantes);
    case 'cartes_secretes':
      return compte(stats.cartesSecretes);
    case 'amis':
      return compte(stats.amis);
    case 'boosters_ouverts':
      return compte(stats.compteurs.boosters);
    case 'god_packs':
      return compte(stats.compteurs.godPacks);
    case 'rares_dans_un_booster':
      return compte(stats.compteurs.meilleurBooster[succes.condition.rarete_min ?? ''] ?? 0);
    case 'quetes_finies':
      return compte(stats.compteurs.quetesFinies);
    case 'quetes_du_jour':
      return compte(stats.quetesDuJourFaites ? 1 : 0, 1);
    case 'echanges':
      return compte(stats.compteurs.echanges);
    case 'vitrine':
      return compte(stats.vitrine);
  }
}

// Succès débloqués (identifiant et date ISO), et compteurs propres aux succès.
export type EtatSucces = { debloques: { id: string; date: string }[]; compteurs: CompteursSucces };

export const AUCUN_SUCCES: EtatSucces = { debloques: [], compteurs: AUCUN_COMPTEUR };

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
  return {
    ...etat,
    debloques: [...etat.debloques, ...nouveaux.map((id) => ({ id, date: date.toISOString() }))],
  };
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
  return {
    debloques: debloques.map(({ id, date }) => ({ id, date })),
    compteurs: lireCompteurs((brut as { compteurs?: unknown }).compteurs),
  };
}
