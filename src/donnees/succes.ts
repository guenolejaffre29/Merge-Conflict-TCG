// Succès lus dans data/succes.json, et leur validation (messages en français,
// comme pour les autres fichiers de data/).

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
] as const;
export type TypeConditionSucces = (typeof TYPES_CONDITION_SUCCES)[number];

export type Succes = {
  id: string;
  nom: string;
  texte: string;
  // `nombre` manque seulement pour "collection_complete".
  condition: { type: TypeConditionSucces; nombre?: number };
};

const FICHIER = 'data/succes.json';
const FORMAT_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CHAMPS = ['id', 'nom', 'texte', 'condition'];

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
      if (!TYPES_CONDITION_SUCCES.includes(condition.type as TypeConditionSucces)) {
        erreur('condition.type', `doit valoir ${TYPES_CONDITION_SUCCES.map((t) => `"${t}"`).join(', ')}`, condition.type);
      } else if (condition.type === 'collection_complete') {
        if (condition.nombre !== undefined) erreur('condition.nombre', 'ne sert pas pour "collection_complete"', condition.nombre);
      } else if (!estEntier(condition.nombre, 1)) {
        erreur('condition.nombre', "doit être un nombre entier d'au moins 1", condition.nombre);
      }
      for (const champ of Object.keys(condition)) {
        if (champ !== 'type' && champ !== 'nombre') {
          erreurs.push(`${FICHIER}, succès ${nom} : champ "condition.${champ}" inconnu (champs possibles : type, nombre).`);
        }
      }
    }
    for (const champ of Object.keys(succes)) {
      if (!CHAMPS.includes(champ)) {
        erreurs.push(`${FICHIER}, succès ${nom} : champ "${champ}" inconnu (champs possibles : ${CHAMPS.join(', ')}).`);
      }
    }
  });
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, valeur: donnees as Succes[] };
}
