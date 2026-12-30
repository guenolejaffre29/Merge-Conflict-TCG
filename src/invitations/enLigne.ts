// Invités dans Firestore : documents invites/{adresse} (l'adresse Gmail en minuscules). Chacun peut
// seulement vérifier sa propre invitation ; les admins voient, ajoutent et retirent les invités.
// Sans invitation (ni document admins/{uid}), les règles de firestore.rules refusent tout le reste
// de la base, sauf l'envoi d'un retour.

import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, Unsubscribe } from 'firebase/firestore';

import { base } from '../enLigne/firebase';
import { Invite, lireInvite, normaliserAdresse, trierInvites } from './invitations';

// Suit l'invitation d'une adresse : le jeu s'ouvre dès qu'un admin l'ajoute. null : on ne sait pas
// encore (sans réseau, Firestore répond d'abord avec son cache, où le document n'existe pas).
export function ecouterMonInvitation(
  adresse: string,
  recu: (invite: boolean | null) => void,
  erreur: () => void,
): Unsubscribe {
  return onSnapshot(
    doc(base(), 'invites', normaliserAdresse(adresse)),
    (d) => recu(d.exists() ? true : d.metadata.fromCache ? null : false),
    erreur,
  );
}

export function ecouterInvites(recu: (invites: Invite[]) => void, erreur: () => void): Unsubscribe {
  return onSnapshot(
    collection(base(), 'invites'),
    (instantane) => recu(trierInvites(instantane.docs.map((d) => lireInvite(d.id, d.data())))),
    erreur,
  );
}

export function inviter(adresse: string, uid: string): Promise<void> {
  return setDoc(doc(base(), 'invites', normaliserAdresse(adresse)), { ajoute: serverTimestamp(), par: uid });
}

export function retirerInvite(adresse: string): Promise<void> {
  return deleteDoc(doc(base(), 'invites', adresse));
}
