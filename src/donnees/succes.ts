// Succès lus dans data/succes.json, et leur validation (messages en français,
// comme pour les autres fichiers de data/).

import { GENRES_OBJECTIF, GenreObjectif } from './quetes';
import { Resultat } from './types';

// Ce que mesure chaque condition (voir src/succes/succes.ts).
export const TYPES_CONDITION_SUCCES = [
  'parties',
  'victoires',
  'defaites',
  'victoires_parfaites',
  'serie',
  'victoire_en_tours',
  'parties_a_deux',
  'serie_defi',
  'defis_gagnes',
  'cartes_differentes',
  'collection_complete',
  'cartes_secretes',
  'amis',
  'versions',
  'exemplaires_max',
  'cartes_completes',
  'boosters_ouverts',
  'god_packs',
  'rares_dans_un_booster',
  'quetes_finies',
  'quetes_du_jour',
  'echanges',
  'vitrine',
] as const;
export type TypeConditionSucces = (typeof TYPES_CONDITION_SUCCES)[number];

// Conditions qui se lisent dans la collection et acceptent les filtres genre, rarete, rarete_min et toutes
// (mêmes règles que les objectifs des quêtes, src/quetes/objectifs.ts).
export const CONDITIONS_DE_COLLECTION = ['cartes_differentes', 'versions', 'exemplaires_max'] as const;
// Conditions sans nombre : elles sont remplies ou non.
const SANS_NOMBRE: TypeConditionSucces[] = ['collection_complete', 'quetes_du_jour'];

export type ConditionSucces = {
  type: TypeConditionSucces;
  // Absent pour "collection_complete", "quetes_du_jour" et avec `toutes`.
  nombre?: number;
  genre?: GenreObjectif;
  // Seulement cette rareté (collection).
  rarete?: string;
  // Cette rareté ou une plus rare (collection, "rares_dans_un_booster").
  rarete_min?: string;
  // Toutes les cartes du jeu qui passent les filtres (le nombre est le total du joueur).
  toutes?: true;
};

export type Succes = {
  id: string;
  nom: string;
  texte: string;
  // Succès caché : nom et texte restent secrets tant qu'il n'est pas débloqué.
  cache?: true;
  condition: ConditionSucces;
};

const FICHIER = 'data/succes.json';
const FORMAT_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CHAMPS = ['id', 'nom', 'texte', 'cache', 'condition'];
const CHAMPS_CONDITION = ['type', 'nombre', 'genre', 'rarete', 'rarete_min', 'toutes'];

type Objet = Record<string, unknown>;

const estObjet = (v: unknown): v is Objet => typeof v === 'object' && v !== null && !Array.isArray(v);
const estEntier = (v: unknown, min: number) => typeof v === 'number' && Number.isInteger(v) && v >= min;
const recu = (v: unknown) => (v === undefined ? 'champ absent' : `reçu : ${JSON.stringify(v)}`);
const texteNonVide = (v: unknown) => typeof v === 'string' && v.trim() !== '';

export function validerSucces(donnees: unknown): Resultat<Succes[]> {
  if (!Array.isArray(donnees)) {
    return { ok: false, erreurs: [`${FICHIER} : le fichier doit contenir une liste de succès entre [ et ].`] };
  }
  const erreurs: string[] = [];
  const ids = new Set<string>();
  donnees.forEach((succes, index) => {
    if (!estObjet(succes)) {
      erreurs.push(`${FICHIER}, succès n°${index + 1} : ce n'est pas un succès entre { et } (${recu(succes)}).`);
      return;
    }
    const nom = texteNonVide(succes.nom) ? `"${succes.nom}"` : `n°${index + 1}`;
    const erreur = (champ: string, attendu: string, valeur: unknown) =>
      erreurs.push(`${FICHIER}, succès ${nom} : "${champ}" ${attendu} (${recu(valeur)}).`);

    if (typeof succes.id !== 'string' || !FORMAT_ID.test(succes.id)) {
      erreur('id', 'doit être en minuscules, sans accents ni espaces, avec des tirets', succes.id);
    } else if (ids.has(succes.id)) {
      erreurs.push(`${FICHIER}, succès ${nom} : l'identifiant "${succes.id}" est déjà utilisé.`);
    } else {
      ids.add(succes.id);
    }
    if (!texteNonVide(succes.nom)) erreur('nom', 'doit être un texte non vide', succes.nom);
    if (!texteNonVide(succes.texte)) erreur('texte', 'doit être un texte non vide', succes.texte);
    const condition = succes.condition;
    if (!estObjet(condition)) {
      erreur('condition', 'doit être un objet { "type", "nombre" }', condition);
    } else {
      const type = condition.type as TypeConditionSucces;
      const deCollection = (CONDITIONS_DE_COLLECTION as readonly string[]).includes(type);
      const toutes = condition.toutes === true && deCollection && type !== 'exemplaires_max';
      if (!TYPES_CONDITION_SUCCES.includes(type)) {
        erreur('condition.type', `doit valoir ${TYPES_CONDITION_SUCCES.map((t) => `"${t}"`).join(', ')}`, condition.type);
      } else if (SANS_NOMBRE.includes(type) || toutes) {
        if (condition.nombre !== undefined) erreur('condition.nombre', `ne sert pas ici`, condition.nombre);
      } else if (!estEntier(condition.nombre, 1)) {
        erreur('condition.nombre', "doit être un nombre entier d'au moins 1", condition.nombre);
      }
      if (condition.toutes !== undefined && !toutes) {
        erreur('condition.toutes', 'vaut true, et seulement pour "cartes_differentes" et "versions"', condition.toutes);
      }
      if (condition.genre !== undefined) {
        if (!deCollection && type !== 'cartes_completes') erreur('condition.genre', `ne sert pas pour "${type}"`, condition.genre);
        else if (!GENRES_OBJECTIF.includes(condition.genre as GenreObjectif)) {
          erreur('condition.genre', 'doit valoir "personnage" ou "sort"', condition.genre);
        }
      }
      for (const champ of ['rarete', 'rarete_min']) {
        const valeur = condition[champ];
        if (valeur === undefined) continue;
        const permis = deCollection || (champ === 'rarete_min' && type === 'rares_dans_un_booster');
        if (!permis) erreur(`condition.${champ}`, `ne sert pas pour "${type}"`, valeur);
        else if (typeof valeur !== 'string' || valeur === '') erreur(`condition.${champ}`, 'doit être le nom d’une rareté', valeur);
      }
      if (condition.rarete !== undefined && condition.rarete_min !== undefined) {
        erreurs.push(`${FICHIER}, succès ${nom} : "condition" ne peut pas avoir à la fois "rarete" et "rarete_min".`);
      }
      if (type === 'rares_dans_un_booster' && condition.rarete_min === undefined) {
        erreur('condition.rarete_min', 'est obligatoire pour "rares_dans_un_booster"', condition.rarete_min);
      }
      for (const champ of Object.keys(condition)) {
        if (!CHAMPS_CONDITION.includes(champ)) {
          erreurs.push(
            `${FICHIER}, succès ${nom} : champ "condition.${champ}" inconnu (champs possibles : ${CHAMPS_CONDITION.join(', ')}).`,
          );
        }
      }
    }
    if (succes.cache !== undefined && succes.cache !== true) erreur('cache', 'doit valoir true (ou être absent)', succes.cache);
    for (const champ of Object.keys(succes)) {
      if (!CHAMPS.includes(champ)) {
        erreurs.push(`${FICHIER}, succès ${nom} : champ "${champ}" inconnu (champs possibles : ${CHAMPS.join(', ')}).`);
      }
    }
  });
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, valeur: donnees as Succes[] };
}
