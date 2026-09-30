// Défi du jour lu dans data/defi.json, et sa validation (messages en français,
// comme pour les autres fichiers de data/).

import { Resultat } from './types';

// Ce qui change dans la partie du jour. Les champs absents gardent les règles habituelles.
export type VarianteDefi = {
  id: string;
  nom: string;
  texte: string;
  moyenne_joueur?: number;
  moyenne_ordinateur?: number;
  main_joueur?: number;
  main_ordinateur?: number;
  premier?: 'joueur' | 'ordinateur';
};

export type Defi = {
  // Boosters bonus gagnés par la première victoire du jour.
  recompense_boosters: number;
  taille_deck: number;
  variantes: VarianteDefi[];
};

// Sans fichier (tests), un défi sans variante particulière.
export const DEFI_PAR_DEFAUT: Defi = {
  recompense_boosters: 1,
  taille_deck: 20,
  variantes: [{ id: 'partiel-classique', nom: 'Partiel classique', texte: 'Decks imposés, règles habituelles.' }],
};

const FICHIER = 'data/defi.json';
const FORMAT_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CHAMPS = ['recompense_boosters', 'taille_deck', 'variantes'];
const CHAMPS_VARIANTE = ['id', 'nom', 'texte', 'moyenne_joueur', 'moyenne_ordinateur', 'main_joueur', 'main_ordinateur', 'premier'];

type Objet = Record<string, unknown>;

const estObjet = (v: unknown): v is Objet => typeof v === 'object' && v !== null && !Array.isArray(v);
const estEntier = (v: unknown, min: number) => typeof v === 'number' && Number.isInteger(v) && v >= min;
const recu = (v: unknown) => (v === undefined ? 'champ absent' : `reçu : ${JSON.stringify(v)}`);
const texteNonVide = (v: unknown) => typeof v === 'string' && v.trim() !== '';

export function validerDefi(donnees: unknown): Resultat<Defi> {
  if (!estObjet(donnees)) {
    return { ok: false, erreurs: [`${FICHIER} : le fichier doit contenir un objet entre { et }.`] };
  }
  const erreurs: string[] = [];
  const erreur = (champ: string, attendu: string, valeur: unknown) =>
    erreurs.push(`${FICHIER} : "${champ}" ${attendu} (${recu(valeur)}).`);

  if (!estEntier(donnees.recompense_boosters, 0)) {
    erreur('recompense_boosters', "doit être un nombre entier d'au moins 0", donnees.recompense_boosters);
  }
  if (!estEntier(donnees.taille_deck, 1)) erreur('taille_deck', "doit être un nombre entier d'au moins 1", donnees.taille_deck);
  for (const champ of Object.keys(donnees)) {
    if (!CHAMPS.includes(champ)) erreurs.push(`${FICHIER} : champ "${champ}" inconnu (champs possibles : ${CHAMPS.join(', ')}).`);
  }

  const variantes = donnees.variantes;
  if (!Array.isArray(variantes) || variantes.length === 0) {
    erreur('variantes', 'doit être une liste d’au moins une variante entre [ et ]', variantes);
    return { ok: false, erreurs };
  }
  const ids = new Set<string>();
  variantes.forEach((variante, index) => {
    if (!estObjet(variante)) {
      erreurs.push(`${FICHIER}, variante n°${index + 1} : ce n'est pas une variante entre { et } (${recu(variante)}).`);
      return;
    }
    const nom = texteNonVide(variante.nom) ? `"${variante.nom}"` : `n°${index + 1}`;
    const erreurVariante = (champ: string, attendu: string, valeur: unknown) =>
      erreurs.push(`${FICHIER}, variante ${nom} : "${champ}" ${attendu} (${recu(valeur)}).`);
    if (typeof variante.id !== 'string' || !FORMAT_ID.test(variante.id)) {
      erreurVariante('id', 'doit être en minuscules, sans accents ni espaces, avec des tirets', variante.id);
    } else if (ids.has(variante.id)) {
      erreurs.push(`${FICHIER}, variante ${nom} : l'identifiant "${variante.id}" est déjà utilisé.`);
    } else {
      ids.add(variante.id);
    }
    if (!texteNonVide(variante.nom)) erreurVariante('nom', 'doit être un texte non vide', variante.nom);
    if (!texteNonVide(variante.texte)) erreurVariante('texte', 'doit être un texte non vide', variante.texte);
    for (const champ of ['moyenne_joueur', 'moyenne_ordinateur']) {
      if (variante[champ] !== undefined && !estEntier(variante[champ], 1)) {
        erreurVariante(champ, "doit être un nombre entier d'au moins 1", variante[champ]);
      }
    }
    for (const champ of ['main_joueur', 'main_ordinateur']) {
      const valeur = variante[champ];
      if (valeur === undefined) continue;
      if (!estEntier(valeur, 0)) erreurVariante(champ, "doit être un nombre entier d'au moins 0", valeur);
      else if (estEntier(donnees.taille_deck, 1) && (valeur as number) > (donnees.taille_deck as number)) {
        erreurVariante(champ, 'ne peut pas dépasser "taille_deck"', valeur);
      }
    }
    if (variante.premier !== undefined && variante.premier !== 'joueur' && variante.premier !== 'ordinateur') {
      erreurVariante('premier', 'doit valoir "joueur" ou "ordinateur"', variante.premier);
    }
    for (const champ of Object.keys(variante)) {
      if (!CHAMPS_VARIANTE.includes(champ)) {
        erreurs.push(`${FICHIER}, variante ${nom} : champ "${champ}" inconnu (champs possibles : ${CHAMPS_VARIANTE.join(', ')}).`);
      }
    }
  });
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, valeur: donnees as Defi };
}
