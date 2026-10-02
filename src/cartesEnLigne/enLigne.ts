// Cartes modifiées par les admins dans Firestore : documents cartes/{id}. Tout le monde peut les
// lire, même sans compte ; seuls les admins (documents admins/{uid}) peuvent les écrire.
// Règles dans firestore.rules.

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';

import type { ModifCarte } from '../donnees';
import { base } from '../enLigne/firebase';
import { documentDeModif, lireModif } from './modifs';

const cartes = () => collection(base(), 'cartes');

export async function lireModifsEnLigne(): Promise<ModifCarte[]> {
  const instantane = await getDocs(cartes());
  return instantane.docs.flatMap((d) => lireModif(d.id, d.data()) ?? []);
}

export function ecouterModifsEnLigne(recu: (modifs: ModifCarte[]) => void, erreur: () => void): Unsubscribe {
  return onSnapshot(
    cartes(),
    (instantane) => recu(instantane.docs.flatMap((d) => lireModif(d.id, d.data()) ?? [])),
    erreur,
  );
}

export function enregistrerModifEnLigne(modif: ModifCarte, uid: string): Promise<void> {
  return setDoc(doc(base(), 'cartes', modif.id), { ...documentDeModif(modif), modifie: serverTimestamp(), par: uid });
}

export function supprimerModifEnLigne(id: string): Promise<void> {
  return deleteDoc(doc(base(), 'cartes', id));
}
