// Objectifs des quêtes liés aux cartes, en logique pure : ce qui compte pour une quête
// quand un booster est ouvert, et ce que mesure la collection.

import type { Collection } from '../collection/collection';
import type { GenreObjectif, ObjectifQuete } from '../donnees';

// Une carte qui vient d'être obtenue dans un booster.
export type CarteGagnee = { genre: GenreObjectif; rarete: string; nouvelle: boolean };

// Une carte du jeu, pour mesurer la collection.
export type CarteDuJeu = { id: string; genre: GenreObjectif };

// Objectifs qui avancent à chaque carte obtenue (on ajoute).
export const OBJECTIFS_CARTES_OBTENUES = ['nouvelles_cartes', 'obtenir_cartes'] as const;
// Objectifs qui se lisent dans la collection (on garde la plus haute valeur).
export const OBJECTIFS_DE_COLLECTION = ['cartes_differentes', 'versions', 'exemplaires_max'] as const;

// La rareté convient-elle au filtre de l'objectif ? `ordre` va de la plus commune à la plus rare
// (ordre de data/boosters.json) : « rarete_min » veut dire cette rareté ou une plus rare.
export function rareteConvient(rarete: string, objectif: ObjectifQuete, ordre: string[]): boolean {
  if (objectif.rarete !== undefined && rarete !== objectif.rarete) return false;
  if (objectif.rarete_min !== undefined && ordre.indexOf(rarete) < ordre.indexOf(objectif.rarete_min)) return false;
  return true;
}

const genreConvient = (genre: GenreObjectif, objectif: ObjectifQuete) =>
  objectif.genre === undefined || objectif.genre === genre;

// Combien de cartes d'un booster comptent pour l'objectif.
export function compterObtenues(cartes: CarteGagnee[], objectif: ObjectifQuete, ordre: string[]): number {
  if (objectif.type !== 'nouvelles_cartes' && objectif.type !== 'obtenir_cartes') return 0;
  return cartes.filter(
    (c) =>
      (objectif.type === 'obtenir_cartes' || c.nouvelle) &&
      genreConvient(c.genre, objectif) &&
      rareteConvient(c.rarete, objectif, ordre),
  ).length;
}

// Valeur actuelle d'un objectif de collection.
// - cartes_differentes : cartes possédées dans au moins une rareté ;
// - versions : versions (carte × rareté où elle existe) possédées ;
// - exemplaires_max : plus grand nombre d'exemplaires d'une même carte, toutes raretés confondues.
export function mesurerCollection(
  objectif: ObjectifQuete,
  collection: Collection,
  cartes: CarteDuJeu[],
  raretesDe: (idCarte: string) => string[],
  ordre: string[],
): number {
  const retenues = cartes.filter((c) => genreConvient(c.genre, objectif));
  const exemplaires = (id: string, rarete: string) => collection[id]?.[rarete] ?? 0;
  switch (objectif.type) {
    case 'cartes_differentes':
      return retenues.filter((c) =>
        raretesDe(c.id).some((r) => rareteConvient(r, objectif, ordre) && exemplaires(c.id, r) > 0),
      ).length;
    case 'versions':
      return retenues.reduce(
        (n, c) =>
          n + raretesDe(c.id).filter((r) => rareteConvient(r, objectif, ordre) && exemplaires(c.id, r) > 0).length,
        0,
      );
    case 'exemplaires_max':
      return retenues.reduce(
        (max, c) =>
          Math.max(
            max,
            raretesDe(c.id)
              .filter((r) => rareteConvient(r, objectif, ordre))
              .reduce((n, r) => n + exemplaires(c.id, r), 0),
          ),
        0,
      );
    default:
      return 0;
  }
}

// Total possible d'un objectif de collection : sa valeur avec une collection complète.
export function totalPossible(
  objectif: ObjectifQuete,
  cartes: CarteDuJeu[],
  raretesDe: (idCarte: string) => string[],
  ordre: string[],
): number {
  const complete: Collection = {};
  for (const c of cartes) complete[c.id] = Object.fromEntries(raretesDe(c.id).map((r) => [r, 1]));
  return mesurerCollection(objectif, complete, cartes, raretesDe, ordre);
}

// Quêtes du joueur : celles marquées « toutes » prennent pour nombre le total de ses cartes
// (au moins 1, pour qu'une quête ne soit jamais finie d'avance).
export function quetesDuJoueur<Q extends { objectif: ObjectifQuete }>(
  quetes: Q[],
  cartes: CarteDuJeu[],
  raretesDe: (idCarte: string) => string[],
  ordre: string[],
): Q[] {
  return quetes.map((q) =>
    q.objectif.toutes
      ? { ...q, objectif: { ...q.objectif, nombre: Math.max(1, totalPossible(q.objectif, cartes, raretesDe, ordre)) } }
      : q,
  );
}

const NOMS: Record<GenreObjectif | 'tout', string> = { personnage: 'profs', sort: 'sorts', tout: 'cartes' };

// Texte de l'objectif, sous le nom de la quête.
export function libelleObjectif(objectif: ObjectifQuete): string {
  const nom = NOMS[objectif.genre ?? 'tout'];
  const feminin = objectif.genre === undefined;
  const filtre =
    objectif.rarete !== undefined
      ? ` ${objectif.rarete}`
      : objectif.rarete_min !== undefined
        ? ` ${objectif.rarete_min} ou plus rares`
        : '';
  switch (objectif.type) {
    case 'ouvrir_boosters':
      return 'Ouvrir des boosters';
    case 'jouer_combats':
      return 'Jouer des combats';
    case 'gagner_combats':
      return 'Gagner des combats';
    case 'nouvelles_cartes':
      return `Obtenir des ${nom}${filtre} ${feminin ? 'nouvelles' : 'nouveaux'}`;
    case 'obtenir_cartes':
      return `Obtenir des ${nom}${filtre}`;
    case 'cartes_differentes':
      if (objectif.toutes) return `Posséder tous les ${nom}${filtre}`.replace('tous les cartes', 'toutes les cartes');
      return `Posséder des ${nom}${filtre} ${feminin ? 'différentes' : 'différents'}`;
    case 'versions':
      if (objectif.toutes) return `Posséder tous les ${nom}${filtre}`.replace('tous les cartes', 'toutes les cartes');
      return filtre === '' ? `Posséder des versions de ${nom}` : `Posséder des ${nom}${filtre}`;
    case 'exemplaires_max':
      return 'Avoir des exemplaires d’une même carte';
  }
}
