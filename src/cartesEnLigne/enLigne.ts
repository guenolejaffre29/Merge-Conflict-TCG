// Cartes modifiées par les admins dans Firestore : documents cartes/{id}. Les comptes invités
// peuvent les lire ; seuls les admins (documents admins/{uid}) peuvent les écrire.
// Règles dans firestore.rules.

import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocs,
  onSnapshot,
  query,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  where,
} from 'firebase/firestore';

import type { ModifCarte } from '../donnees';
import { base } from '../enLigne/firebase';
import type { Horodatage, IllustrationDatee } from './cacheIllustrations';
import { IllustrationEnLigne, lireIllustration, versDocument } from './illustrations';
import { copieDatee, DatesCartes, fusionnerModifs, ModifDatee, plusRecenteDate } from './copieCartes';
import { documentDeModif, lireModif } from './modifs';

const cartes = () => collection(base(), 'cartes');

function lireModifDatee(d: QueryDocumentSnapshot): ModifDatee[] {
  const modif = lireModif(d.id, d.data());
  const modifie = d.data().modifie;
  if (!modif) return [];
  return [{ modif, modifie: modifie instanceof Timestamp ? { secondes: modifie.seconds, nanos: modifie.nanoseconds } : null }];
}

// Cartes du lancement. Avec une copie datée sur l'appareil : seulement les cartes modifiées depuis
// la plus récente, plus un comptage (une lecture) ; si le compte ne tombe pas juste (carte
// supprimée, document illisible), on relit tout. Sans copie : toute la collection.
export async function lireModifsEnLigne(
  copie: ModifCarte[] | null,
  dates: DatesCartes,
): Promise<{ modifs: ModifCarte[]; dates: DatesCartes }> {
  const depuis = plusRecenteDate(dates);
  if (copieDatee(copie, dates) && depuis !== null) {
    const [nouvelles, nombre] = await Promise.all([
      getDocs(query(cartes(), where('modifie', '>', new Timestamp(depuis.secondes, depuis.nanos)))),
      getCountFromServer(cartes()),
    ]);
    const resultat = fusionnerModifs(copie, dates, nouvelles.docs.flatMap(lireModifDatee), false);
    if (resultat.modifs.length === nombre.data().count) return resultat;
  }
  const toutes = await getDocs(cartes());
  return fusionnerModifs([], {}, toutes.docs.flatMap(lireModifDatee), true);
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

// Version datée, pour la copie de l'appareil (cacheIllustrations.ts) : seulement les documents
// modifiés après `depuis` (tous si null), suivis en direct.
function lireDatee(d: QueryDocumentSnapshot): [string, IllustrationDatee][] {
  const illustration = lireIllustration(d.data());
  const modifie = d.data().modifie;
  if (!illustration || !(modifie instanceof Timestamp)) return [];
  return [[d.id, { illustration, modifie: { secondes: modifie.seconds, nanos: modifie.nanoseconds } }]];
}

export function ecouterIllustrationsDepuis(
  depuis: Horodatage | null,
  recu: (illustrations: [string, IllustrationDatee][]) => void,
  erreur: () => void,
): Unsubscribe {
  const toutes = collection(base(), 'illustrations');
  const requete =
    depuis === null ? toutes : query(toutes, where('modifie', '>', new Timestamp(depuis.secondes, depuis.nanos)));
  return onSnapshot(requete, (instantane) => recu(instantane.docs.flatMap(lireDatee)), erreur);
}

// Nombre de documents (une seule lecture facturée) : s'il diffère de la copie, des images ont été supprimées.
export async function compterIllustrations(): Promise<number> {
  return (await getCountFromServer(collection(base(), 'illustrations'))).data().count;
}

export async function lireToutesIllustrations(): Promise<[string, IllustrationDatee][]> {
  return (await getDocs(collection(base(), 'illustrations'))).docs.flatMap(lireDatee);
}

export function enregistrerIllustration(id: string, illustration: IllustrationEnLigne, uid: string): Promise<void> {
  return setDoc(doc(base(), 'illustrations', id), { ...versDocument(illustration), modifie: serverTimestamp(), par: uid });
}

export function supprimerIllustration(id: string): Promise<void> {
  return deleteDoc(doc(base(), 'illustrations', id));
}
