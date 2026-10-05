// Échanges dans Firestore : documents echanges/{id} (règles dans firestore.rules,
// étapes dans echanges.ts), et lecture de la collection d'un ami.

import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Unsubscribe,
  where,
} from 'firebase/firestore';

import { Collection, lireCollectionSauvegardee } from '../collection/collection';
import { base } from '../enLigne/firebase';
import { CarteEchangee, Echange, lireEchange, StatutEchange } from './echanges';

const echanges = () => collection(base(), 'echanges');

export async function proposerEchange(de: string, a: string, donne: CarteEchangee, demande: CarteEchangee): Promise<void> {
  await addDoc(echanges(), { de, a, donne, demande, statut: 'proposee', cree: serverTimestamp() });
}

// Écoute les échanges où le joueur donne ou reçoit.
export function ecouterEchanges(moi: string, recu: (liste: Echange[]) => void, erreur: () => void): Unsubscribe {
  const parCote: Record<'de' | 'a', Echange[]> = { de: [], a: [] };
  const arrets = (['de', 'a'] as const).map((cote) =>
    onSnapshot(
      query(echanges(), where(cote, '==', moi)),
      (instantane) => {
        parCote[cote] = instantane.docs.flatMap((d) => lireEchange(d.id, d.data()) ?? []);
        recu([...parCote.de, ...parCote.a]);
      },
      erreur,
    ),
  );
  return () => arrets.forEach((arreter) => arreter());
}

// Fait passer l'échange de `attendu` à `nouveau` (ou l'efface si `nouveau` est null).
// Renvoie faux si l'échange n'est plus dans l'état attendu : un autre appareil, ou l'ami,
// est passé avant. Seul l'appareil qui reçoit vrai touche à sa collection.
export async function changerStatut(id: string, attendu: StatutEchange, nouveau: StatutEchange | null): Promise<boolean> {
  return runTransaction(base(), async (transaction) => {
    const reference = doc(base(), 'echanges', id);
    const instantane = await transaction.get(reference);
    if (!instantane.exists() || instantane.data().statut !== attendu) return false;
    if (nouveau === null) transaction.delete(reference);
    else transaction.update(reference, { statut: nouveau });
    return true;
  });
}

// Collection d'un ami : ses amis ont le droit de la lire (voir firestore.rules).
export function ecouterCollectionAmi(uid: string, recu: (collection: Collection) => void, erreur: () => void): Unsubscribe {
  return onSnapshot(
    doc(base(), 'joueurs', uid, 'sauvegardes', 'collection'),
    (instantane) => {
      const donnees = instantane.data()?.donnees;
      try {
        recu(typeof donnees === 'string' ? lireCollectionSauvegardee(JSON.parse(donnees)) : {});
      } catch {
        recu({});
      }
    },
    erreur,
  );
}
