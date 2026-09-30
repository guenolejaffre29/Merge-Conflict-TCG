import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { useSauvegardeEnLigne } from '../enLigne/useSauvegardeEnLigne';
import { Avatar, basculerVitrine, CarteExposee, changerPseudo, choisirAvatar, lireProfil, Profil, PROFIL_VIDE } from './profil';
import { chargerProfil, sauvegarderProfil } from './stockage';

type ContexteProfil = {
  profil: Profil;
  charge: boolean;
  renommer: (pseudo: string) => void;
  basculer: (carte: CarteExposee) => void;
  changerAvatar: (avatar: Avatar) => void;
};

const Contexte = createContext<ContexteProfil | null>(null);

// Partage le profil entre les écrans et le sauvegarde à chaque changement.
export function ProfilProvider({ children }: { children: ReactNode }) {
  const [profil, setProfil] = useState<Profil>(PROFIL_VIDE);
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    chargerProfil()
      .then(setProfil)
      .catch(() => {})
      .finally(() => setCharge(true));
  }, []);

  useEffect(() => {
    if (charge) sauvegarderProfil(profil).catch(() => {});
  }, [profil, charge]);

  useSauvegardeEnLigne({ nom: 'profil', valeur: profil, charge, lire: lireProfil, remplacer: setProfil });

  const renommer = (pseudo: string) => setProfil((actuel) => changerPseudo(actuel, pseudo));
  const basculer = (carte: CarteExposee) => setProfil((actuel) => basculerVitrine(actuel, carte));
  const changerAvatar = (avatar: Avatar) => setProfil((actuel) => choisirAvatar(actuel, avatar));

  return (
    <Contexte.Provider value={{ profil, charge, renommer, basculer, changerAvatar }}>{children}</Contexte.Provider>
  );
}

export function useProfil(): ContexteProfil {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useProfil doit être utilisé sous <ProfilProvider>.');
  }
  return contexte;
}
