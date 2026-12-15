// Quêtes lues dans data/quetes.json, et leur validation (messages en français,
// comme pour les autres fichiers de data/).

import { Resultat } from './types';

export const PERIODES_QUETE = ['jour', 'semaine', 'mois', 'evenement', 'unique'] as const;
export type PeriodeQuete = (typeof PERIODES_QUETE)[number];

// Types d'objectif (voir src/quetes/objectifs.ts pour ce que chacun compte). Les quêtes de combat
// ont été retirées de data/quetes.json le 2026-12-14 (combat en rodage), leurs types restent.
export const TYPES_OBJECTIF = [
  'ouvrir_boosters',
  'jouer_combats',
  'gagner_combats',
  'nouvelles_cartes',
  'obtenir_cartes',
  'cartes_differentes',
  'versions',
  'exemplaires_max',
] as const;
export type TypeObjectif = (typeof TYPES_OBJECTIF)[number];

// Objectifs qui acceptent un filtre de genre ou de rareté.
export const TYPES_AVEC_FILTRE: TypeObjectif[] = [
  'nouvelles_cartes',
  'obtenir_cartes',
  'cartes_differentes',
  'versions',
  'exemplaires_max',
];
export const GENRES_OBJECTIF = ['personnage', 'sort'] as const;
export type GenreObjectif = (typeof GENRES_OBJECTIF)[number];

export type ObjectifQuete = {
  type: TypeObjectif;
  nombre: number;
  // Seulement les profs ou seulement les sorts.
  genre?: GenreObjectif;
  // Seulement cette rareté, ou cette rareté et les plus rares (ordre de data/boosters.json).
  rarete?: string;
  rarete_min?: string;
  // Toutes les cartes (ou versions) qui correspondent : « nombre » est alors remplacé par le total
  // du joueur (cartes réservées aux admins et retirées non comptées). Collection seulement.
  toutes?: boolean;
};

export type Quete = {
  id: string;
  nom: string;
  periode: PeriodeQuete;
  // Jours AAAA-MM-JJ inclus, seulement pour une quête d'événement.
  debut?: string;
  fin?: string;
  objectif: ObjectifQuete;
  // Pièces gagnées, qui achètent des boosters (prix dans data/boosters.json, prix_booster_en_pieces).
  recompense: { pieces: number };
};

const FICHIER = 'data/quetes.json';
const FORMAT_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FORMAT_JOUR = /^\d{4}-\d{2}-\d{2}$/;
const CHAMPS = ['id', 'nom', 'periode', 'debut', 'fin', 'objectif', 'recompense'];

type Objet = Record<string, unknown>;

const estObjet = (v: unknown): v is Objet => typeof v === 'object' && v !== null && !Array.isArray(v);
const estEntier = (v: unknown, min: number) => typeof v === 'number' && Number.isInteger(v) && v >= min;
const recu = (v: unknown) => (v === undefined ? 'champ absent' : `reçu : ${JSON.stringify(v)}`);

export function validerQuetes(donnees: unknown): Resultat<Quete[]> {
  if (!Array.isArray(donnees)) {
    return { ok: false, erreurs: [`${FICHIER} : le fichier doit contenir une liste de quêtes entre [ et ].`] };
  }
  const erreurs: string[] = [];
  const ids = new Set<string>();
  donnees.forEach((quete, index) => {
    if (!estObjet(quete)) {
      erreurs.push(`${FICHIER}, quête n°${index + 1} : ce n'est pas une quête entre { et } (${recu(quete)}).`);
      return;
    }
    const nom = typeof quete.nom === 'string' && quete.nom.trim() !== '' ? `"${quete.nom}"` : `n°${index + 1}`;
    const erreur = (champ: string, attendu: string, valeur: unknown) =>
      erreurs.push(`${FICHIER}, quête ${nom} : "${champ}" ${attendu} (${recu(valeur)}).`);

    if (typeof quete.id !== 'string' || !FORMAT_ID.test(quete.id)) {
      erreur('id', 'doit être en minuscules, sans accents ni espaces, avec des tirets', quete.id);
    } else if (ids.has(quete.id)) {
      erreurs.push(`${FICHIER}, quête ${nom} : l'identifiant "${quete.id}" est déjà utilisé.`);
    } else {
      ids.add(quete.id);
    }
    if (typeof quete.nom !== 'string' || quete.nom.trim() === '') erreur('nom', 'doit être un texte non vide', quete.nom);
    if (!PERIODES_QUETE.includes(quete.periode as PeriodeQuete)) {
      erreur('periode', `doit valoir ${PERIODES_QUETE.map((p) => `"${p}"`).join(', ')}`, quete.periode);
    }
    if (quete.periode === 'evenement') {
      for (const champ of ['debut', 'fin']) {
        if (typeof quete[champ] !== 'string' || !FORMAT_JOUR.test(quete[champ] as string)) {
          erreur(champ, 'doit être une date AAAA-MM-JJ pour une quête d’événement', quete[champ]);
        }
      }
      if (typeof quete.debut === 'string' && typeof quete.fin === 'string' && quete.debut > quete.fin) {
        erreurs.push(`${FICHIER}, quête ${nom} : "debut" doit être avant "fin".`);
      }
    } else {
      for (const champ of ['debut', 'fin']) {
        if (quete[champ] !== undefined) erreur(champ, 'ne sert que pour une quête d’événement', quete[champ]);
      }
    }
    const objectif = quete.objectif;
    if (!estObjet(objectif)) {
      erreur('objectif', 'doit être un objet { "type", "nombre" }', objectif);
    } else {
      if (!TYPES_OBJECTIF.includes(objectif.type as TypeObjectif)) {
        erreur('objectif.type', `doit valoir ${TYPES_OBJECTIF.map((t) => `"${t}"`).join(', ')}`, objectif.type);
      }
      if (!estEntier(objectif.nombre, 1)) erreur('objectif.nombre', "doit être un nombre entier d'au moins 1", objectif.nombre);
      const filtre = TYPES_AVEC_FILTRE.includes(objectif.type as TypeObjectif);
      for (const champ of ['genre', 'rarete', 'rarete_min']) {
        if (objectif[champ] !== undefined && !filtre) {
          erreur(`objectif.${champ}`, `ne sert pas pour l'objectif "${String(objectif.type)}"`, objectif[champ]);
        }
      }
      if (objectif.genre !== undefined && !GENRES_OBJECTIF.includes(objectif.genre as GenreObjectif)) {
        erreur('objectif.genre', 'doit valoir "personnage" ou "sort"', objectif.genre);
      }
      for (const champ of ['rarete', 'rarete_min']) {
        if (objectif[champ] !== undefined && (typeof objectif[champ] !== 'string' || objectif[champ] === '')) {
          erreur(`objectif.${champ}`, 'doit être le nom d’une rareté', objectif[champ]);
        }
      }
      if (objectif.toutes !== undefined && objectif.toutes !== true) {
        erreur('objectif.toutes', 'doit valoir true (ou être absent)', objectif.toutes);
      } else if (objectif.toutes === true && objectif.type !== 'cartes_differentes' && objectif.type !== 'versions') {
        erreur('objectif.toutes', 'ne sert que pour "cartes_differentes" et "versions"', objectif.toutes);
      }
      if (objectif.rarete !== undefined && objectif.rarete_min !== undefined) {
        erreurs.push(`${FICHIER}, quête ${nom} : "objectif" ne peut pas avoir à la fois "rarete" et "rarete_min".`);
      }
      for (const champ of Object.keys(objectif)) {
        if (!['type', 'nombre', 'genre', 'rarete', 'rarete_min', 'toutes'].includes(champ)) {
          erreurs.push(`${FICHIER}, quête ${nom} : champ "objectif.${champ}" inconnu.`);
        }
      }
    }
    const recompense = quete.recompense;
    if (!estObjet(recompense) || !estEntier(recompense.pieces, 1) || Object.keys(recompense).length !== 1) {
      erreur('recompense', 'doit être un objet { "pieces": nombre entier d’au moins 1 }', recompense);
    }
    for (const champ of Object.keys(quete)) {
      if (!CHAMPS.includes(champ)) {
        erreurs.push(`${FICHIER}, quête ${nom} : champ "${champ}" inconnu (champs possibles : ${CHAMPS.join(', ')}).`);
      }
    }
  });
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, valeur: donnees as Quete[] };
}
