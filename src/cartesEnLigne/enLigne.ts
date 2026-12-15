// Cartes modifiées par les admins dans Firestore : documents cartes/{id}. Les comptes invités
// peuvent les lire ; seuls les admins (documents admins/{uid}) peuvent les écrire.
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
import { IllustrationEnLigne, lireIllustration, versDocument } from './illustrations';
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

// Illustrations : documents illustrations/{id}, mêmes droits que les cartes.
export function ecouterIllustrations(
  recu: (illustrations: Map<string, IllustrationEnLigne>) => void,
  erreur: () => void,
): Unsubscribe {
  return onSnapshot(
    collection(base(), 'illustrations'),
    (instantane) =>
      recu(
        new Map(
          instantane.docs.flatMap((d) => {
            const illustration = lireIllustration(d.data());
            return illustration ? [[d.id, illustration] as const] : [];
          }),
        ),
      ),
    erreur,
  );
}

export function enregistrerIllustration(id: string, illustration: IllustrationEnLigne, uid: string): Promise<void> {
  return setDoc(doc(base(), 'illustrations', id), { ...versDocument(illustration), modifie: serverTimestamp(), par: uid });
}

export function supprimerIllustration(id: string): Promise<void> {
  return deleteDoc(doc(base(), 'illustrations', id));
}
