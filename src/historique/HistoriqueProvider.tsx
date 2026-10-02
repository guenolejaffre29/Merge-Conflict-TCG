import { createContext, ReactNode, useCallback, useContext } from 'react';

import type { Partie } from '../combat/partie';
import { useEtatSauvegarde } from '../enLigne/useEtatSauvegarde';
import { enregistrerPartie, Historique, HISTORIQUE_VIDE, lireHistorique, ModePartie } from './historique';

type ContexteHistorique = {
  historique: Historique;
  charge: boolean;
  // À appeler une fois par partie finie ; `moi` : indice du joueur (en ligne) ; `surLePlateau` : faux
  // pour une partie en ligne gagnée par abandon, temps écoulé ou coup refusé.
  enregistrer: (partie: Partie, mode: ModePartie, moi?: 0 | 1, surLePlateau?: boolean) => void;
};

const Contexte = createContext<ContexteHistorique | null>(null);

// Historique des combats du joueur, partagé entre les onglets et sauvegardé.
export function HistoriqueProvider({ children }: { children: ReactNode }) {
  const { etat, charge, changer } = useEtatSauvegarde({
    cle: 'merge-conflict/historique/v1',
    nom: 'historique',
    vide: HISTORIQUE_VIDE,
    lire: lireHistorique,
  });

  const enregistrer = useCallback(
    (partie: Partie, mode: ModePartie, moi: 0 | 1 = 0, surLePlateau = true) =>
      changer((actuel) => enregistrerPartie(actuel, partie, mode, new Date(), moi, surLePlateau)),
    [changer],
  );

  return <Contexte.Provider value={{ historique: etat, charge, enregistrer }}>{children}</Contexte.Provider>;
}

export function useHistorique(): ContexteHistorique {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useHistorique doit être utilisé sous <HistoriqueProvider>.');
  }
  return contexte;
}
