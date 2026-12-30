// Amis dans Firestore. Documents (règles dans firestore.rules) :
// - profils/{uid} : profil public, lisible par tous les joueurs connectés ;
// - codes/{code} : { uid }, pour retrouver un joueur par son code ami ;
// - joueurs/{uid}/demandes/{de} : demande d'ami reçue de `de` ;
// - joueurs/{uid}/amis/{ami} : un ami (le lien existe des deux côtés).

import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  writeBatch,
} from 'firebase/firestore';

import { base } from '../enLigne/firebase';
import { genererCode, lireProfilPublic, ProfilPublic } from './amis';

const profil = (uid: string) => doc(base(), 'profils', uid);

function lire(donnees: unknown): ProfilPublic | null {
  if (typeof donnees !== 'string') return null;
  try {
    return lireProfilPublic(JSON.parse(donnees));
  } catch {
    return null;
  }
}

// Code ami du joueur : celui de son profil public, ou un nouveau code réservé pour lui.
// `publie` : le profil public déjà en ligne (texte JSON), pour ne pas le republier tel quel.
export async function obtenirCode(uid: string): Promise<{ code: string; publie: string | null }> {
  const texte = (await getDoc(profil(uid))).data()?.donnees;
  const existant = lire(texte);
  if (existant) return { code: existant.code, publie: typeof texte === 'string' ? texte : null };
  for (let essai = 0; essai < 5; essai++) {
    const code = genererCode(Math.random);
    const reserve = await runTransaction(base(), async (transaction) => {
      const reference = doc(base(), 'codes', code);
      if ((await transaction.get(reference)).exists()) return false;
      transaction.set(reference, { uid });
      return true;
    });
    if (reserve) return { code, publie: null };
  }
  throw new Error('Impossible de créer un code ami.');
}

export async function publierProfil(uid: string, publie: ProfilPublic): Promise<void> {
  await setDoc(profil(uid), { donnees: JSON.stringify(publie), misAJour: serverTimestamp() });
}

export function ecouterProfil(uid: string, recu: (profil: ProfilPublic | null) => void): Unsubscribe {
  return onSnapshot(
    profil(uid),
    (instantane) => recu(lire(instantane.data()?.donnees)),
    () => recu(null),
  );
}

// Écoute une liste d'uid (amis ou demandes reçues) du joueur.
export function ecouterListe(uid: string, liste: 'amis' | 'demandes', recu: (uids: string[]) => void): Unsubscribe {
  return onSnapshot(
    collection(base(), 'joueurs', uid, liste),
    (instantane) => recu(instantane.docs.map((d) => d.id)),
    () => recu([]),
  );
}

// Envoie une demande au joueur qui a ce code. Si lui-même nous a déjà fait une demande,
// on devient amis tout de suite. Renvoie un message pour le joueur.
export async function demanderAmi(moi: string, code: string): Promise<string> {
  const cible = (await getDoc(doc(base(), 'codes', code))).data()?.uid;
  if (typeof cible !== 'string') return 'Aucun joueur n’a ce code.';
  if (cible === moi) return 'C’est ton propre code !';
  if ((await getDoc(doc(base(), 'joueurs', moi, 'amis', cible))).exists()) return 'Vous êtes déjà amis.';
  if ((await getDoc(doc(base(), 'joueurs', moi, 'demandes', cible))).exists()) {
    await accepterAmi(moi, cible);
    return 'Vous êtes maintenant amis.';
  }
  await setDoc(doc(base(), 'joueurs', cible, 'demandes', moi), { depuis: serverTimestamp() });
  return 'Demande envoyée.';
}

export async function accepterAmi(moi: string, de: string): Promise<void> {
  const lot = writeBatch(base());
  lot.set(doc(base(), 'joueurs', moi, 'amis', de), { depuis: serverTimestamp() });
  lot.set(doc(base(), 'joueurs', de, 'amis', moi), { depuis: serverTimestamp() });
  lot.delete(doc(base(), 'joueurs', moi, 'demandes', de));
  await lot.commit();
}

export async function refuserAmi(moi: string, de: string): Promise<void> {
  const lot = writeBatch(base());
  lot.delete(doc(base(), 'joueurs', moi, 'demandes', de));
  await lot.commit();
}

export async function retirerAmi(moi: string, ami: string): Promise<void> {
  const lot = writeBatch(base());
  lot.delete(doc(base(), 'joueurs', moi, 'amis', ami));
  lot.delete(doc(base(), 'joueurs', ami, 'amis', moi));
  await lot.commit();
}
