import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';

import { useCompte } from './CompteProvider';
import { base } from './firebase';
import { Consigne, Synchro } from './synchro';

// Garde une sauvegarde de l'appareil (collection, decks…) synchronisée avec le compte connecté,
// dans le document Firestore joueurs/{uid}/sauvegardes/{nom}. Règles : voir synchro.ts.
// `charge` : vrai une fois la sauvegarde de l'appareil relue ; `lire` valide ce qui vient d'en ligne.
// Renvoie vrai quand la sauvegarde est à jour : relue sur l'appareil et, pour un joueur connecté,
// comparée une première fois à la copie en ligne. Avant, un changement risque d'être remplacé.
export function useSauvegardeEnLigne<T>(options: {
  nom: string;
  valeur: T;
  charge: boolean;
  lire: (brut: unknown) => T;
  remplacer: (valeur: T) => void;
}): boolean {
  const { nom, valeur, charge } = options;
  const { utilisateur, signalerErreur } = useCompte();
  const uid = utilisateur?.uid ?? null;
  // Compte pour lequel la copie en ligne a été lue.
  const [lueDe, setLueDe] = useState<string | null>(null);
  const synchro = useRef<{ synchro: Synchro; appliquer: (consigne: Consigne) => void } | null>(null);
  // Dernières valeurs, lues par les fonctions qui survivent aux rendus.
  const courant = useRef(options);
  useEffect(() => {
    courant.current = options;
  });

  useEffect(() => {
    if (!uid || !charge) return;
    const reference = doc(base(), 'joueurs', uid, 'sauvegardes', nom);
    const etat = new Synchro(JSON.stringify(courant.current.valeur));
    const appliquer = (consigne: Consigne) => {
      if (consigne.remplacer !== undefined) {
        try {
          courant.current.remplacer(courant.current.lire(JSON.parse(consigne.remplacer)));
        } catch {
          signalerErreur(`La sauvegarde en ligne « ${nom} » est illisible : elle est ignorée.`);
        }
      }
      if (consigne.ecrire !== undefined) {
        setDoc(reference, { donnees: consigne.ecrire, misAJour: serverTimestamp() }).catch(() =>
          signalerErreur('Sauvegarde en ligne impossible pour l’instant ; elle reste sur l’appareil.'),
        );
      }
    };
    synchro.current = { synchro: etat, appliquer };
    // Sans réseau au lancement, Firestore envoie tout de suite un instantané tiré du cache, où le
    // document n'existe pas encore : pris pour une première connexion, il faisait envoyer la
    // sauvegarde de l'appareil, qui remplaçait la vraie copie en ligne au retour du réseau (une
    // collection vide sur un nouveau téléphone, par exemple). On attend donc la réponse du serveur.
    let serveurLu = false;
    const arreter = onSnapshot(
      reference,
      (instantane) => {
        if (!serveurLu && instantane.metadata.fromCache) return;
        serveurLu = true;
        const donnees = instantane.data()?.donnees;
        appliquer(etat.recu(typeof donnees === 'string' ? donnees : null));
        setLueDe(uid);
      },
      () => signalerErreur('Lecture de la sauvegarde en ligne impossible.'),
    );
    return () => {
      arreter();
      synchro.current = null;
    };
  }, [uid, charge, nom, signalerErreur]);

  useEffect(() => {
    const actuelle = synchro.current;
    if (actuelle) actuelle.appliquer(actuelle.synchro.change(JSON.stringify(valeur)));
  }, [valeur]);

  return charge && (uid === null || lueDe === uid);
}
