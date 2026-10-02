// Parties en ligne dans Firestore. Documents (règles dans firestore.rules) :
// - attente/{uid} : joueur qui cherche un adversaire, ou qui défie un ami ;
// - parties/{id} : une partie (decks, graine, coups) ;
// - classement/{uid} : points, victoires et défaites.

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';

import { base } from '../enLigne/firebase';
import { Attente, lireAttente } from './attente';
import { indiceDe, lirePartieEnLigne, PartieEnLigne, pointsApres, RaisonFin } from './partieEnLigne';

export type Classement = {
  uid: string;
  pseudo: string;
  points: number;
  victoires: number;
  defaites: number;
};

const attente = (uid: string) => doc(base(), 'attente', uid);
const partie = (id: string) => doc(base(), 'parties', id);
const classement = (uid: string) => doc(base(), 'classement', uid);
const options = { serverTimestamps: 'estimate' } as const;

function lireClassement(uid: string, brut: unknown): Classement | null {
  if (typeof brut !== 'object' || brut === null) return null;
  const b = brut as Record<string, unknown>;
  const nombre = (v: unknown) => (typeof v === 'number' ? v : 0);
  return {
    uid,
    pseudo: typeof b.pseudo === 'string' ? b.pseudo : '?',
    points: nombre(b.points),
    victoires: nombre(b.victoires),
    defaites: nombre(b.defaites),
  };
}

// --- Classement

// Crée le classement du joueur (à zéro) s'il n'existe pas, et garde son pseudo à jour.
export async function preparerClassement(uid: string, pseudo: string): Promise<void> {
  const existant = await getDoc(classement(uid));
  if (!existant.exists()) {
    await setDoc(classement(uid), { pseudo, points: 0, victoires: 0, defaites: 0, derniere: null });
  } else if (existant.data().pseudo !== pseudo) {
    await updateDoc(classement(uid), { pseudo });
  }
}

export function ecouterClassement(nombre: number, recu: (liste: Classement[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(base(), 'classement'), orderBy('points', 'desc'), limit(nombre)),
    (instantane) => recu(instantane.docs.flatMap((d) => lireClassement(d.id, d.data()) ?? [])),
    () => recu([]),
  );
}

export function ecouterMonClassement(uid: string, recu: (c: Classement | null) => void): Unsubscribe {
  return onSnapshot(
    classement(uid),
    (instantane) => recu(lireClassement(uid, instantane.data())),
    () => recu(null),
  );
}

// --- Attente

export type MonAttente = Pick<Attente, 'pseudo' | 'deck' | 'version' | 'points' | 'ami'>;

export async function entrerEnAttente(uid: string, a: MonAttente): Promise<void> {
  await setDoc(attente(uid), { ...a, depuis: serverTimestamp(), vu: serverTimestamp(), partie: null });
}

export async function signalerPresence(uid: string): Promise<void> {
  await updateDoc(attente(uid), { vu: serverTimestamp() });
}

// Retire l'attente du joueur, ou refuse le défi d'un ami.
export async function quitterAttente(uid: string): Promise<void> {
  await deleteDoc(attente(uid));
}

export function ecouterMonAttente(uid: string, recu: (a: Attente | null) => void): Unsubscribe {
  return onSnapshot(
    attente(uid),
    (instantane) => recu(lireAttente(uid, instantane.data(options), Date.now())),
    () => recu(null),
  );
}

// Joueurs qui cherchent n'importe quel adversaire (ami : null), ou les défis adressés à `ami`.
export function ecouterAttentes(ami: string | null, recu: (liste: Attente[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(base(), 'attente'), where('ami', '==', ami)),
    (instantane) =>
      recu(instantane.docs.flatMap((d) => lireAttente(d.id, d.data(options), Date.now()) ?? [])),
    () => recu([]),
  );
}

// Prend l'attente de `adversaire` : crée la partie (le joueur est le joueur 0) et l'inscrit dans
// son attente, en retirant la sienne. `preparer` tire la graine et dit qui commence, d'après le
// deck adverse (null s'il est refusé). Renvoie l'identifiant de la partie, ou null si l'adversaire
// a déjà été pris ; si le joueur a lui-même été pris entre-temps, renvoie cette partie-là.
export async function prendre(
  moi: { uid: string; pseudo: string; deck: string[]; version: string },
  adversaire: string,
  preparer: (deckAdverse: string[]) => { graine: number; aQui: 0 | 1 } | null,
): Promise<string | null> {
  const nouvelle = doc(collection(base(), 'parties'));
  return runTransaction(base(), async (transaction) => {
    const sienne = await transaction.get(attente(adversaire));
    const mienne = await transaction.get(attente(moi.uid));
    const dejaPris = mienne.exists() ? mienne.data().partie : null;
    if (typeof dejaPris === 'string') return dejaPris;
    const lue = sienne.exists() ? lireAttente(adversaire, sienne.data(), Date.now()) : null;
    if (!lue || lue.partie !== null || lue.version !== moi.version) return null;
    if (lue.ami !== null && lue.ami !== moi.uid) return null;
    const depart = preparer(lue.deck);
    if (!depart) return null;
    const { graine, aQui } = depart;
    transaction.set(nouvelle, {
      joueurs: [moi.uid, adversaire],
      pseudos: [moi.pseudo, lue.pseudo],
      deck0: moi.deck,
      deck1: lue.deck,
      graine,
      version: moi.version,
      coups: [],
      aQui,
      dernierCoup: serverTimestamp(),
      creee: serverTimestamp(),
      statut: 'en_cours',
      vainqueur: null,
      raison: null,
      enCours: [moi.uid, adversaire],
      aCompter: [],
    });
    transaction.update(attente(adversaire), { partie: nouvelle.id });
    if (mienne.exists()) transaction.delete(attente(moi.uid));
    return nouvelle.id;
  });
}

// --- Parties

export function ecouterPartie(id: string, recu: (p: PartieEnLigne | null) => void): Unsubscribe {
  return onSnapshot(
    partie(id),
    (instantane) => recu(instantane.exists() ? lirePartieEnLigne(id, instantane.data(options)) : null),
    () => recu(null),
  );
}

// Parties du joueur dont le champ `champ` le contient : en cours, ou à compter au classement.
export function ecouterMesParties(
  uid: string,
  champ: 'enCours' | 'aCompter',
  recu: (parties: PartieEnLigne[]) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(base(), 'parties'), where(champ, 'array-contains', uid)),
    (instantane) => recu(instantane.docs.flatMap((d) => lirePartieEnLigne(d.id, d.data(options)) ?? [])),
    () => recu([]),
  );
}

// Ajoute un coup : `coups` est toute la liste telle qu'enregistrée (coupsBruts), le nouveau coup
// à la fin.
export async function envoyerCoup(id: string, coups: unknown[], aQui: 0 | 1): Promise<void> {
  await updateDoc(partie(id), { coups, aQui, dernierCoup: serverTimestamp() });
}

// Fin de partie : `vainqueur` est l'autre joueur (fin constatée ou abandon), ou soi-même quand
// l'autre ne joue plus (raison « temps »).
export async function terminer(p: PartieEnLigne, vainqueur: 0 | 1, raison: Exclude<RaisonFin, 'refus'>): Promise<void> {
  await updateDoc(partie(p.id), {
    statut: 'terminee',
    vainqueur,
    raison,
    enCours: [],
    aCompter: p.joueurs,
  });
}

// Un coup de l'autre a été refusé : la partie s'arrête, personne ne gagne de points.
export async function annuler(id: string): Promise<void> {
  await updateDoc(partie(id), { statut: 'annulee', raison: 'refus', enCours: [] });
}

// Compte la partie au classement de chaque joueur qui ne l'a pas encore comptée (les deux
// appareils peuvent le faire, un seul y arrive).
export async function compter(id: string): Promise<void> {
  await runTransaction(base(), async (transaction) => {
    const instantane = await transaction.get(partie(id));
    const p = instantane.exists() ? lirePartieEnLigne(id, instantane.data()) : null;
    if (!p || p.statut !== 'terminee' || p.vainqueur === null || p.aCompter.length === 0) return;
    const comptes: string[] = [];
    const ecritures: (() => void)[] = [];
    for (const uid of p.aCompter) {
      const c = await transaction.get(classement(uid));
      const lu = c.exists() ? lireClassement(uid, c.data()) : null;
      if (!lu) continue;
      const gagne = indiceDe(p, uid) === p.vainqueur;
      ecritures.push(() =>
        transaction.update(classement(uid), {
          points: pointsApres(lu.points, gagne),
          victoires: lu.victoires + (gagne ? 1 : 0),
          defaites: lu.defaites + (gagne ? 0 : 1),
          derniere: id,
        }),
      );
      comptes.push(uid);
    }
    if (comptes.length === 0) return;
    // Une transaction lit tout avant d'écrire.
    for (const ecrire of ecritures) ecrire();
    transaction.update(partie(id), { aCompter: p.aCompter.filter((uid) => !comptes.includes(uid)) });
  });
}
