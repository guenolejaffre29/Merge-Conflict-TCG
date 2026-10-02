// Première partie guidée lue dans data/tutoriel.json, et sa validation (messages en français,
// comme pour les autres fichiers de data/).

import { Resultat } from './types';

// Action attendue à une étape : les cartes sont désignées par leur identifiant (data/cartes/),
// la cible par l'identifiant d'une carte ou "moyenne". Les champs absents acceptent tout.
export type ActionTutoriel = {
  type: TypeActionTutoriel;
  carte?: string;
  cible?: string;
  place?: number;
  option?: number;
};

export const TYPES_ACTION_TUTORIEL = [
  'poser',
  'avancer',
  'attaquer',
  'effet',
  'sort',
  'reagir',
  'laisser_passer',
  'piocher',
  'finir_tour',
] as const;
export type TypeActionTutoriel = (typeof TYPES_ACTION_TUTORIEL)[number];

// Une étape : une explication (bouton « Continuer »), une action que le joueur doit faire,
// ou des actions jouées par l'ordinateur, l'une après l'autre.
export type EtapeTutoriel =
  | { genre: 'explication'; titre: string | null; texte: string }
  | { genre: 'joueur'; texte: string; action: ActionTutoriel }
  | { genre: 'ordinateur'; texte: string; actions: ActionTutoriel[] };

export type Tutoriel = {
  // Moyenne de départ de l'ordinateur (plus basse, pour une partie courte).
  moyenne_ordinateur: number | null;
  // Vie et attaque des personnages de la partie guidée, pour que son déroulé ne change pas
  // quand on équilibre les cartes.
  stats: Record<string, { vie: number; attaque: number }>;
  // Decks dans l'ordre de la pioche : les premières cartes font la main de départ.
  deck_joueur: string[];
  deck_ordinateur: string[];
  etapes: EtapeTutoriel[];
  // Texte affiché à la fin de la partie guidée.
  fin: string;
};

// Sans fichier (tests), pas de partie guidée.
export const TUTORIEL_VIDE: Tutoriel = {
  moyenne_ordinateur: null,
  stats: {},
  deck_joueur: [],
  deck_ordinateur: [],
  etapes: [],
  fin: '',
};

const FICHIER = 'data/tutoriel.json';
const CHAMPS = ['moyenne_ordinateur', 'stats', 'deck_joueur', 'deck_ordinateur', 'etapes', 'fin'];
const CHAMPS_ACTION = ['type', 'carte', 'cible', 'place', 'option'];

type Objet = Record<string, unknown>;

const estObjet = (v: unknown): v is Objet => typeof v === 'object' && v !== null && !Array.isArray(v);
const estEntier = (v: unknown, min: number) => typeof v === 'number' && Number.isInteger(v) && v >= min;
const recu = (v: unknown) => (v === undefined ? 'champ absent' : `reçu : ${JSON.stringify(v)}`);
const texteNonVide = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

function validerAction(action: unknown, prefixe: string, erreurs: string[]): ActionTutoriel | null {
  if (!estObjet(action)) {
    erreurs.push(`${prefixe} : l'action doit être un objet { "type": ... } (${recu(action)}).`);
    return null;
  }
  const avant = erreurs.length;
  if (!(TYPES_ACTION_TUTORIEL as readonly unknown[]).includes(action.type)) {
    erreurs.push(`${prefixe} : "type" doit valoir ${TYPES_ACTION_TUTORIEL.map((t) => `"${t}"`).join(', ')} (${recu(action.type)}).`);
  }
  for (const champ of ['carte', 'cible']) {
    if (action[champ] !== undefined && !texteNonVide(action[champ])) {
      erreurs.push(`${prefixe} : "${champ}" doit être l'identifiant d'une carte (${recu(action[champ])}).`);
    }
  }
  for (const champ of ['place', 'option']) {
    if (action[champ] !== undefined && !estEntier(action[champ], 0)) {
      erreurs.push(`${prefixe} : "${champ}" doit être un nombre entier d'au moins 0 (${recu(action[champ])}).`);
    }
  }
  for (const champ of Object.keys(action)) {
    if (!CHAMPS_ACTION.includes(champ)) {
      erreurs.push(`${prefixe} : champ "${champ}" inconnu (champs possibles : ${CHAMPS_ACTION.join(', ')}).`);
    }
  }
  return erreurs.length === avant ? (action as ActionTutoriel) : null;
}

// Valide le fichier ; `idsCartes` : identifiants des cartes du jeu (personnages et sorts).
export function validerTutoriel(donnees: unknown, idsCartes?: Set<string>): Resultat<Tutoriel> {
  if (!estObjet(donnees)) {
    return { ok: false, erreurs: [`${FICHIER} : le fichier doit contenir un objet entre { et }.`] };
  }
  const erreurs: string[] = [];
  const erreur = (champ: string, attendu: string, valeur: unknown) =>
    erreurs.push(`${FICHIER} : "${champ}" ${attendu} (${recu(valeur)}).`);
  const carteConnue = (id: unknown, ou: string) => {
    if (idsCartes && typeof id === 'string' && id !== 'moyenne' && !idsCartes.has(id)) {
      erreurs.push(`${FICHIER}, ${ou} : la carte "${id}" n'existe pas dans data/cartes/.`);
    }
  };

  for (const champ of Object.keys(donnees)) {
    if (!CHAMPS.includes(champ)) erreurs.push(`${FICHIER} : champ "${champ}" inconnu (champs possibles : ${CHAMPS.join(', ')}).`);
  }
  if (donnees.moyenne_ordinateur !== undefined && !estEntier(donnees.moyenne_ordinateur, 1)) {
    erreur('moyenne_ordinateur', "doit être un nombre entier d'au moins 1", donnees.moyenne_ordinateur);
  }
  if (!texteNonVide(donnees.fin)) erreur('fin', 'doit être un texte non vide', donnees.fin);

  const stats: Tutoriel['stats'] = {};
  if (donnees.stats !== undefined) {
    if (!estObjet(donnees.stats)) erreur('stats', 'doit être un objet { "carte": { "vie": ..., "attaque": ... } }', donnees.stats);
    else {
      for (const [id, valeurs] of Object.entries(donnees.stats)) {
        carteConnue(id, `"stats"`);
        if (!estObjet(valeurs) || !estEntier(valeurs.vie, 1) || !estEntier(valeurs.attaque, 0)) {
          erreurs.push(`${FICHIER}, "stats" de "${id}" : il faut { "vie": entier d'au moins 1, "attaque": entier d'au moins 0 } (${recu(valeurs)}).`);
        } else {
          stats[id] = { vie: valeurs.vie as number, attaque: valeurs.attaque as number };
        }
      }
    }
  }

  for (const champ of ['deck_joueur', 'deck_ordinateur']) {
    const deck = donnees[champ];
    if (!Array.isArray(deck) || deck.length === 0 || !deck.every(texteNonVide)) {
      erreur(champ, 'doit être une liste non vide d’identifiants de cartes', deck);
    } else {
      deck.forEach((id) => carteConnue(id, `"${champ}"`));
    }
  }

  const etapes: EtapeTutoriel[] = [];
  if (!Array.isArray(donnees.etapes) || donnees.etapes.length === 0) {
    erreur('etapes', 'doit être une liste d’au moins une étape entre [ et ]', donnees.etapes);
  } else {
    donnees.etapes.forEach((etape, index) => {
      const prefixe = `${FICHIER}, étape n°${index + 1}`;
      if (!estObjet(etape)) {
        erreurs.push(`${prefixe} : ce n'est pas une étape entre { et } (${recu(etape)}).`);
        return;
      }
      if (!texteNonVide(etape.texte)) erreurs.push(`${prefixe} : "texte" doit être un texte non vide (${recu(etape.texte)}).`);
      const genres = ['action', 'ordinateur'].filter((c) => etape[c] !== undefined);
      if (genres.length > 1) {
        erreurs.push(`${prefixe} : une étape a soit "action" (le joueur), soit "ordinateur", pas les deux.`);
        return;
      }
      for (const champ of Object.keys(etape)) {
        if (!['texte', 'titre', 'action', 'ordinateur'].includes(champ)) {
          erreurs.push(`${prefixe} : champ "${champ}" inconnu (champs possibles : texte, titre, action, ordinateur).`);
        }
      }
      if (etape.titre !== undefined && !texteNonVide(etape.titre)) {
        erreurs.push(`${prefixe} : "titre" doit être un texte non vide (${recu(etape.titre)}).`);
      }
      const texte = typeof etape.texte === 'string' ? etape.texte : '';
      if (etape.action !== undefined) {
        const action = validerAction(etape.action, prefixe, erreurs);
        if (action) {
          carteConnue(action.carte, `étape n°${index + 1}`);
          carteConnue(action.cible, `étape n°${index + 1}`);
          etapes.push({ genre: 'joueur', texte, action });
        }
      } else if (etape.ordinateur !== undefined) {
        if (!Array.isArray(etape.ordinateur) || etape.ordinateur.length === 0) {
          erreurs.push(`${prefixe} : "ordinateur" doit être une liste d'au moins une action (${recu(etape.ordinateur)}).`);
          return;
        }
        const actions = etape.ordinateur.flatMap((a, i) => {
          const action = validerAction(a, `${prefixe}, action n°${i + 1}`, erreurs);
          if (action) {
            carteConnue(action.carte, `étape n°${index + 1}`);
            carteConnue(action.cible, `étape n°${index + 1}`);
          }
          return action ? [action] : [];
        });
        etapes.push({ genre: 'ordinateur', texte, actions });
      } else {
        etapes.push({ genre: 'explication', titre: texteNonVide(etape.titre) ? etape.titre : null, texte });
      }
    });
  }

  if (erreurs.length > 0) return { ok: false, erreurs };
  return {
    ok: true,
    valeur: {
      moyenne_ordinateur: (donnees.moyenne_ordinateur as number | undefined) ?? null,
      stats,
      deck_joueur: donnees.deck_joueur as string[],
      deck_ordinateur: donnees.deck_ordinateur as string[],
      etapes,
      fin: donnees.fin as string,
    },
  };
}
