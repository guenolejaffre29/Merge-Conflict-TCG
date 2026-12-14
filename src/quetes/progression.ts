// Progression des quêtes, en logique pure. Chaque quête avance sur une période
// (jour, semaine, mois…) ; quand la période change, sa progression repart de zéro.

import { jourLocal } from '../boosters/boostersDuJour';
import type { ObjectifQuete, Quete } from '../donnees';
import { CarteGagnee, compterObtenues, OBJECTIFS_DE_COLLECTION } from './objectifs';

export type SuiviQuete = {
  // Période à laquelle se rapporte la progression (voir clePeriode).
  periode: string;
  progression: number;
  recompenseRecue: boolean;
};

// Clé : identifiant de la quête.
export type Suivi = Record<string, SuiviQuete>;

export const SUIVI_VIDE: Suivi = {};

// Ce que le jeu signale aux quêtes.
// - un booster ouvert, un combat joué ou gagné : ajoute une quantité ;
// - « cartes_obtenues » : les cartes d'un booster (quêtes nouvelles_cartes et obtenir_cartes) ;
// - « collection » : mesure la collection pour chaque objectif de collection (on garde le maximum).
export type Evenement =
  | { type: 'ouvrir_boosters' | 'jouer_combats' | 'gagner_combats'; quantite?: number }
  | { type: 'cartes_obtenues'; cartes: CarteGagnee[]; ordre: string[] }
  | { type: 'collection'; mesurer: (objectif: ObjectifQuete) => number };

function avancee(evenement: Evenement, objectif: ObjectifQuete): number | null {
  switch (evenement.type) {
    case 'cartes_obtenues': {
      if (objectif.type !== 'nouvelles_cartes' && objectif.type !== 'obtenir_cartes') return null;
      return compterObtenues(evenement.cartes, objectif, evenement.ordre);
    }
    case 'collection':
      return (OBJECTIFS_DE_COLLECTION as readonly string[]).includes(objectif.type) ? evenement.mesurer(objectif) : null;
    default:
      return objectif.type === evenement.type ? (evenement.quantite ?? 1) : null;
  }
}

const deux = (n: number) => String(n).padStart(2, '0');

// Semaine ISO 8601 (du lundi au dimanche), par exemple « 2026-S40 ».
export function semaineIso(date: Date): string {
  const jeudi = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  jeudi.setDate(jeudi.getDate() + 3 - ((jeudi.getDay() + 6) % 7));
  // La semaine appartient à l'année de son jeudi ; son numéro se déduit du rang de ce jeudi.
  const rang = Math.round((jeudi.getTime() - new Date(jeudi.getFullYear(), 0, 1).getTime()) / 86_400_000);
  const numero = Math.floor(rang / 7) + 1;
  return `${jeudi.getFullYear()}-S${deux(numero)}`;
}

export function clePeriode(quete: Quete, date: Date): string {
  switch (quete.periode) {
    case 'jour':
      return jourLocal(date);
    case 'semaine':
      return semaineIso(date);
    case 'mois':
      return `${date.getFullYear()}-${deux(date.getMonth() + 1)}`;
    case 'evenement':
      return `${quete.debut}/${quete.fin}`;
    case 'unique':
      return 'toujours';
  }
}

// Une quête d'événement n'est visible et ne progresse qu'entre ses dates.
export function estActive(quete: Quete, date: Date): boolean {
  if (quete.periode !== 'evenement') return true;
  const jour = jourLocal(date);
  return (quete.debut ?? '') <= jour && jour <= (quete.fin ?? '');
}

// Suivi d'une quête pour la période en cours (à zéro si la période a changé).
export function suiviActuel(suivi: Suivi, quete: Quete, date: Date): SuiviQuete {
  const periode = clePeriode(quete, date);
  const existant = suivi[quete.id];
  return existant && existant.periode === periode
    ? existant
    : { periode, progression: 0, recompenseRecue: false };
}

export function estTerminee(suivi: Suivi, quete: Quete, date: Date): boolean {
  return suiviActuel(suivi, quete, date).progression >= quete.objectif.nombre;
}

export function signaler(suivi: Suivi, quetes: Quete[], evenement: Evenement, date: Date): Suivi {
  const resultat: Suivi = { ...suivi };
  for (const quete of quetes) {
    const valeur = avancee(evenement, quete.objectif);
    if (valeur === null || !estActive(quete, date)) continue;
    const actuel = suiviActuel(suivi, quete, date);
    const progression =
      evenement.type === 'collection' ? Math.max(actuel.progression, valeur) : actuel.progression + valeur;
    resultat[quete.id] = { ...actuel, progression: Math.min(progression, quete.objectif.nombre) };
  }
  return resultat;
}

// Récupère la récompense d'une quête terminée, une seule fois par période.
// Renvoie null si la quête n'est pas terminée ou si la récompense est déjà prise.
export function reclamer(
  suivi: Suivi,
  quete: Quete,
  date: Date,
): { suivi: Suivi; boosters: number } | null {
  const actuel = suiviActuel(suivi, quete, date);
  if (!estActive(quete, date) || actuel.recompenseRecue || actuel.progression < quete.objectif.nombre) {
    return null;
  }
  return {
    suivi: { ...suivi, [quete.id]: { ...actuel, recompenseRecue: true } },
    boosters: quete.recompense.boosters,
  };
}

// Récupère d'un coup les récompenses de toutes les quêtes terminées.
export function reclamerTout(suivi: Suivi, quetes: Quete[], date: Date): { suivi: Suivi; boosters: number } {
  return quetes.reduce(
    (acc, quete) => {
      const resultat = reclamer(acc.suivi, quete, date);
      return resultat ? { suivi: resultat.suivi, boosters: acc.boosters + resultat.boosters } : acc;
    },
    { suivi, boosters: 0 },
  );
}

// Quêtes terminées dont la récompense attend d'être récupérée.
export function recompensesEnAttente(suivi: Suivi, quetes: Quete[], date: Date): Quete[] {
  return quetes.filter(
    (q) => estActive(q, date) && estTerminee(suivi, q, date) && !suiviActuel(suivi, q, date).recompenseRecue,
  );
}

// Relit un suivi sauvegardé ; ce qui n'a pas la bonne forme est ignoré.
export function lireSuivi(brut: unknown): Suivi {
  if (typeof brut !== 'object' || brut === null || Array.isArray(brut)) return SUIVI_VIDE;
  const suivi: Suivi = {};
  for (const [id, valeur] of Object.entries(brut)) {
    if (typeof valeur !== 'object' || valeur === null) continue;
    const { periode, progression, recompenseRecue } = valeur as Record<string, unknown>;
    if (
      typeof periode === 'string' &&
      typeof progression === 'number' &&
      Number.isInteger(progression) &&
      progression >= 0 &&
      typeof recompenseRecue === 'boolean'
    ) {
      suivi[id] = { periode, progression, recompenseRecue };
    }
  }
  return suivi;
}
