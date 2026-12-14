import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { useCollection } from '../collection/CollectionProvider';
import { Collection } from '../collection/collection';
import { estRetiree } from '../donnees/cartesRetirees';
import { useCompte } from '../enLigne/CompteProvider';
import {
  accepterDansCollection,
  CarteEchangee,
  Echange,
  mettreDeCote,
  raisonRefusProposition,
  rangerEchanges,
  terminerDansCollection,
} from './echanges';
import { useSucces } from '../succes/SuccesProvider';
import { changerStatut, ecouterEchanges, proposerEchange } from './enLigne';

type ContexteEchanges = {
  // Faux hors ligne, ou tant que la collection n'est pas à jour avec sa copie en ligne.
  pret: boolean;
  recus: Echange[];
  envoyes: Echange[];
  // Échanges terminés pendant cette session (réponse de l'ami reçue), à annoncer au joueur.
  termines: Echange[];
  oublierTermine: (id: string) => void;
  // Ces fonctions renvoient un message à afficher (null : tout s'est bien passé).
  proposer: (ami: string, collectionAmi: Collection, donne: CarteEchangee, demande: CarteEchangee) => Promise<string | null>;
  accepter: (echange: Echange) => Promise<string | null>;
  refuser: (echange: Echange) => Promise<string | null>;
  annuler: (echange: Echange) => Promise<string | null>;
};

const Contexte = createContext<ContexteEchanges | null>(null);

const INDISPONIBLE = 'Échange impossible pour l’instant.';

// Échanges du joueur connecté. À placer sous <CollectionProvider>.
export function EchangesProvider({ children }: { children: ReactNode }) {
  const { utilisateur, signalerErreur } = useCompte();
  const { collection, aJour, modifier } = useCollection();
  const { noterEchange } = useSucces();
  const uid = utilisateur?.uid ?? null;
  const [lus, setLus] = useState<{ uid: string; echanges: Echange[] } | null>(null);
  const [termines, setTermines] = useState<Echange[]>([]);
  // Échanges que cet appareil est en train de terminer.
  const enCours = useRef(new Set<string>());
  const echanges = lus && lus.uid === uid ? lus.echanges : [];
  const { recus, envoyes, aTerminer } = rangerEchanges(echanges, uid ?? '');
  const pret = uid !== null && aJour;

  useEffect(() => {
    if (!uid) return;
    return ecouterEchanges(
      uid,
      (liste) => setLus({ uid, echanges: liste }),
      () => signalerErreur('Lecture des échanges impossible pour l’instant.'),
    );
  }, [uid, signalerErreur]);

  // L'ami a répondu : on reçoit sa carte, ou la nôtre revient. Un seul appareil le fait.
  const cleATerminer = aTerminer.map((e) => e.id).join(',');
  useEffect(() => {
    if (!pret) return;
    for (const echange of aTerminer) {
      if (enCours.current.has(echange.id)) continue;
      enCours.current.add(echange.id);
      changerStatut(echange.id, echange.statut, null)
        .then((fait) => {
          if (!fait) return;
          modifier((actuelle) => terminerDansCollection(actuelle, echange));
          if (echange.statut === 'acceptee') noterEchange();
          setTermines((actuels) => [...actuels, echange]);
        })
        .catch(() => enCours.current.delete(echange.id));
    }
    // aTerminer change à chaque rendu ; sa clé suffit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, cleATerminer, modifier, noterEchange]);

  const proposer = useCallback(
    async (ami: string, collectionAmi: Collection, donne: CarteEchangee, demande: CarteEchangee) => {
      if (!uid || !aJour) return 'Patiente, ta collection se met à jour.';
      const raison = raisonRefusProposition(collection, collectionAmi, donne, demande);
      if (raison) return raison;
      try {
        await proposerEchange(uid, ami, donne, demande);
      } catch {
        return INDISPONIBLE;
      }
      modifier((actuelle) => mettreDeCote(actuelle, donne));
      return null;
    },
    [uid, aJour, collection, modifier],
  );

  const accepter = useCallback(
    async (echange: Echange) => {
      if (!aJour) return 'Patiente, ta collection se met à jour.';
      if (estRetiree(echange.donne.idCarte) || estRetiree(echange.demande.idCarte))
        return 'Une carte de cet échange a été retirée du jeu : refuse-le.';
      if (!accepterDansCollection(collection, echange)) return 'Tu n’as plus la carte demandée : tu ne peux pas accepter.';
      try {
        if (!(await changerStatut(echange.id, 'proposee', 'acceptee'))) return 'Cet échange a été annulé entre-temps.';
      } catch {
        return INDISPONIBLE;
      }
      modifier((actuelle) => accepterDansCollection(actuelle, echange));
      noterEchange();
      return null;
    },
    [aJour, collection, modifier, noterEchange],
  );

  const refuser = useCallback(async (echange: Echange) => {
    try {
      await changerStatut(echange.id, 'proposee', 'refusee');
      return null;
    } catch {
      return INDISPONIBLE;
    }
  }, []);

  const annuler = useCallback(
    async (echange: Echange) => {
      if (!aJour) return 'Patiente, ta collection se met à jour.';
      try {
        // Si l'ami a répondu entre-temps, l'échange se termine tout seul.
        if (await changerStatut(echange.id, 'proposee', null)) {
          modifier((actuelle) => terminerDansCollection(actuelle, echange));
        }
        return null;
      } catch {
        return INDISPONIBLE;
      }
    },
    [aJour, modifier],
  );

  const oublierTermine = useCallback((id: string) => {
    setTermines((actuels) => actuels.filter((e) => e.id !== id));
  }, []);

  return (
    <Contexte.Provider
      value={{ pret, recus, envoyes, termines, oublierTermine, proposer, accepter, refuser, annuler }}
    >
      {children}
    </Contexte.Provider>
  );
}

export function useEchanges(): ContexteEchanges {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useEchanges doit être utilisé sous <EchangesProvider>.');
  }
  return contexte;
}
