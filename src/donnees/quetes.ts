// Quêtes lues dans data/quetes.json, et leur validation (messages en français,
// comme pour les autres fichiers de data/).

import { Resultat } from './types';

export const PERIODES_QUETE = ['jour', 'semaine', 'mois', 'evenement', 'unique'] as const;
export type PeriodeQuete = (typeof PERIODES_QUETE)[number];

// Les combats ne sont pas encore jouables : leurs quêtes avanceront quand le moteur
// de partie signalera ses résultats (voir src/quetes/).
export const TYPES_OBJECTIF = ['ouvrir_boosters', 'jouer_combats', 'gagner_combats', 'cartes_differentes'] as const;
export type TypeObjectif = (typeof TYPES_OBJECTIF)[number];

export type Quete = {
  id: string;
  nom: string;
  periode: PeriodeQuete;
  // Jours AAAA-MM-JJ inclus, seulement pour une quête d'événement.
  debut?: string;
  fin?: string;
  objectif: { type: TypeObjectif; nombre: number };
  // Provisoire : les quêtes rapportent des boosters bonus.
  recompense: { boosters: number };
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
    }
    const recompense = quete.recompense;
    if (!estObjet(recompense) || !estEntier(recompense.boosters, 1)) {
      erreur('recompense', 'doit être un objet { "boosters": nombre entier d’au moins 1 }', recompense);
    }
    for (const champ of Object.keys(quete)) {
      if (!CHAMPS.includes(champ)) {
        erreurs.push(`${FICHIER}, quête ${nom} : champ "${champ}" inconnu (champs possibles : ${CHAMPS.join(', ')}).`);
      }
    }
  });
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, valeur: donnees as Quete[] };
}
