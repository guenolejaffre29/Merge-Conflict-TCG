// Retours dans Firestore : documents retours/{id}. Tout le monde peut en envoyer, même sans
// compte ; seuls les admins (un document admins/{uid}, créé à la main dans la console Firebase)
// peuvent les lire. Règles dans firestore.rules.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';

import { base } from '../enLigne/firebase';
import { lireRetour, NouveauRetour, Retour, trierRetours } from './retours';

const retours = () => collection(base(), 'retours');

// Délai au-delà duquel on dit au joueur que l'envoi n'a pas abouti (pas de réseau).
const DELAI_ENVOI = 12000;

export async function envoyerRetour(retour: NouveauRetour): Promise<void> {
  const envoi = addDoc(retours(), { ...retour, cree: serverTimestamp(), lu: false });
  let minuteur: ReturnType<typeof setTimeout> | undefined;
  const delai = new Promise<never>((_, refuser) => {
    minuteur = setTimeout(() => refuser(new Error('delai')), DELAI_ENVOI);
  });
  try {
    await Promise.race([envoi, delai]);
  } finally {
    clearTimeout(minuteur);
  }
}

// Vrai si le joueur peut lire les retours.
export async function estAdmin(uid: string): Promise<boolean> {
  try {
    return (await getDoc(doc(base(), 'admins', uid))).exists();
  } catch {
    return false;
  }
}

export function ecouterRetours(recu: (liste: Retour[]) => void, erreur: () => void): Unsubscribe {
  return onSnapshot(
    retours(),
    (instantane) => recu(trierRetours(instantane.docs.flatMap((d) => lireRetour(d.id, d.data()) ?? []))),
    erreur,
  );
}

export function marquerLu(id: string, lu: boolean): Promise<void> {
  return updateDoc(doc(base(), 'retours', id), { lu });
}

export function supprimerRetour(id: string): Promise<void> {
  return deleteDoc(doc(base(), 'retours', id));
}
