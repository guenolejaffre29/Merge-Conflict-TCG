import { createContext, ReactNode, useCallback, useContext, useState } from 'react';

import { useEtatSauvegarde } from '../enLigne/useEtatSauvegarde';
import { AUCUN_SUCCES, debloquer, EtatSucces, lireEtatSucces } from './succes';

type ContexteSucces = {
  etat: EtatSucces;
  // Vrai quand l'état sauvegardé est relu (et comparé à la copie en ligne pour un joueur connecté).
  aJour: boolean;
  debloquer: (ids: string[]) => void;
  // Succès débloqués depuis l'ouverture de l'appli, à annoncer au joueur.
  nouveaux: string[];
  oublierNouveaux: () => void;
};

const Contexte = createContext<ContexteSucces | null>(null);

// Succès débloqués par le joueur, sauvegardés. Le déblocage automatique est fait par
// <SuccesAutomatiques>, qui a besoin des autres fournisseurs (collection, combats, amis).
export function SuccesProvider({ children }: { children: ReactNode }) {
  const { etat, aJour, changer } = useEtatSauvegarde({
    cle: 'merge-conflict/succes/v1',
    nom: 'succes',
    vide: AUCUN_SUCCES,
    lire: lireEtatSucces,
  });
  const [nouveaux, setNouveaux] = useState<string[]>([]);

  const debloquerIds = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      changer((actuel) => debloquer(actuel, ids, new Date()));
      setNouveaux((actuels) => [...actuels, ...ids.filter((id) => !actuels.includes(id))]);
    },
    [changer],
  );

  const oublierNouveaux = useCallback(() => setNouveaux([]), []);

  return (
    <Contexte.Provider value={{ etat, aJour, debloquer: debloquerIds, nouveaux, oublierNouveaux }}>
      {children}
    </Contexte.Provider>
  );
}

export function useSucces(): ContexteSucces {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useSucces doit être utilisé sous <SuccesProvider>.');
  }
  return contexte;
}
