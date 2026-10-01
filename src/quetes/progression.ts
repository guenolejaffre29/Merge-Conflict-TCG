// Progression des quêtes, en logique pure. Chaque quête avance sur une période
// (jour, semaine, mois…) ; quand la période change, sa progression repart de zéro.

import { jourLocal } from '../boosters/boostersDuJour';
import type { Quete, TypeObjectif } from '../donnees';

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
// - « ajout » : ajoute une quantité (un booster ouvert, un combat joué ou gagné) ;
// - « valeur » : donne la valeur actuelle (nombre de cartes différentes possédées).
export type Evenement =
  | { type: Exclude<TypeObjectif, 'cartes_differentes'>; quantite?: number }
  | { type: 'cartes_differentes'; valeur: number };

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
    if (quete.objectif.type !== evenement.type || !estActive(quete, date)) continue;
    const actuel = suiviActuel(suivi, quete, date);
    const progression =
      evenement.type === 'cartes_differentes'
        ? Math.max(actuel.progression, evenement.valeur)
        : actuel.progression + (evenement.quantite ?? 1);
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
