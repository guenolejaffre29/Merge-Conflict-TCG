import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { useCollection } from '../collection/CollectionProvider';
import { donnees, idsDesCartesComptees } from '../donnees';
import { useCompte } from '../enLigne/CompteProvider';
import { useHistorique } from '../historique/HistoriqueProvider';
import { useSucces } from '../succes/SuccesProvider';
import { statistiques } from '../profil/profil';
import { useProfil } from '../profil/ProfilProvider';
import { construireProfilPublic, normaliserCode, ProfilPublic } from './amis';
import {
  accepterAmi,
  demanderAmi,
  ecouterListe,
  ecouterProfil,
  obtenirCode,
  publierProfil,
  refuserAmi,
  retirerAmi,
} from './enLigne';

// Un autre joueur et son profil public (null tant qu'il n'est pas lu).
export type Joueur = { uid: string; profil: ProfilPublic | null };

type ContexteAmis = {
  // Code ami du joueur connecté (null hors ligne ou pendant sa création).
  code: string | null;
  amis: Joueur[];
  demandes: Joueur[];
  // Renvoie un message à afficher.
  ajouter: (saisie: string) => Promise<string>;
  accepter: (uid: string) => void;
  refuser: (uid: string) => void;
  retirer: (uid: string) => void;
};

const Contexte = createContext<ContexteAmis | null>(null);

// Suit les profils publics d'une liste de joueurs.
function useProfils(uids: string[]): Joueur[] {
  const [profils, setProfils] = useState<Record<string, ProfilPublic | null>>({});
  const cle = uids.join(',');
  useEffect(() => {
    if (!cle) return;
    const arrets = cle.split(',').map((uid) =>
      ecouterProfil(uid, (profil) => setProfils((actuels) => ({ ...actuels, [uid]: profil }))),
    );
    return () => arrets.forEach((arreter) => arreter());
  }, [cle]);
  return uids.map((uid) => ({ uid, profil: profils[uid] ?? null }));
}

// Code ami, profil public et amis du joueur connecté. À placer sous <ProfilProvider>, <HistoriqueProvider>
// et <SuccesProvider>.
export function AmisProvider({ children }: { children: ReactNode }) {
  const { personnages, sorts } = donnees();
  const { utilisateur, signalerErreur } = useCompte();
  const { profil, charge } = useProfil();
  const { collection, chargee } = useCollection();
  const { historique } = useHistorique();
  const { victoires, meilleureSerie } = historique;
  const { etat: etatSucces } = useSucces();
  const succes = etatSucces.debloques.map((d) => d.id).join(',');
  const uid = utilisateur?.uid ?? null;
  const [codeDe, setCodeDe] = useState<{ uid: string; code: string } | null>(null);
  const code = codeDe && codeDe.uid === uid ? codeDe.code : null;
  const [uidsAmis, setUidsAmis] = useState<string[]>([]);
  const [uidsDemandes, setUidsDemandes] = useState<string[]>([]);
  const publie = useRef<string | null>(null);

  useEffect(() => {
    publie.current = null;
    if (!uid) return;
    let actif = true;
    obtenirCode(uid)
      .then(({ code: c, publie: dejaPublie }) => {
        if (!actif) return;
        // Le profil déjà en ligne n'est pas republié à l'identique (une écriture de moins par lancement).
        publie.current = dejaPublie;
        setCodeDe({ uid, code: c });
      })
      .catch(() => signalerErreur('Impossible de créer ton code ami pour l’instant.'));
    const arreterAmis = ecouterListe(uid, 'amis', setUidsAmis);
    const arreterDemandes = ecouterListe(uid, 'demandes', setUidsDemandes);
    return () => {
      actif = false;
      arreterAmis();
      arreterDemandes();
      setUidsAmis([]);
      setUidsDemandes([]);
    };
  }, [uid, signalerErreur]);

  // Publie le profil public à chaque changement (pseudo, avatar, vitrine, collection).
  const photo = utilisateur?.photo ?? null;
  useEffect(() => {
    if (!uid || !code || !charge || !chargee) return;
    const stats = statistiques(collection, [], idsDesCartesComptees());
    const nouveau = construireProfilPublic({
      profil,
      collection,
      code,
      photoGoogle: photo,
      cartesDifferentes: stats.cartesDifferentes,
      exemplaires: stats.exemplaires,
      victoires,
      meilleureSerie,
      succes: succes ? succes.split(',') : [],
    });
    const texte = JSON.stringify(nouveau);
    if (texte === publie.current) return;
    publie.current = texte;
    publierProfil(uid, nouveau).catch(() => signalerErreur('Publication du profil impossible pour l’instant.'));
  }, [uid, code, charge, chargee, profil, collection, photo, personnages, sorts, victoires, meilleureSerie, succes, signalerErreur]);

  const amis = useProfils(uidsAmis);
  const demandes = useProfils(uidsDemandes);

  const ajouter = useCallback(
    async (saisie: string) => {
      if (!uid) return 'Connecte-toi pour ajouter des amis.';
      const normalise = normaliserCode(saisie);
      if (!normalise) return 'Un code ami a 6 lettres ou chiffres.';
      try {
        return await demanderAmi(uid, normalise);
      } catch {
        return 'Demande impossible pour l’instant.';
      }
    },
    [uid],
  );

  const agir = (action: (moi: string, autre: string) => Promise<void>) => (autre: string) => {
    if (uid) action(uid, autre).catch(() => signalerErreur('Action impossible pour l’instant.'));
  };

  return (
    <Contexte.Provider
      value={{
        code,
        amis,
        demandes,
        ajouter,
        accepter: agir(accepterAmi),
        refuser: agir(refuserAmi),
        retirer: agir(retirerAmi),
      }}
    >
      {children}
    </Contexte.Provider>
  );
}

export function useAmis(): ContexteAmis {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useAmis doit être utilisé sous <AmisProvider>.');
  }
  return contexte;
}
