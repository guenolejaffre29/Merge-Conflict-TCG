import { createContext, ReactNode, useCallback, useContext, useMemo } from 'react';

import { jourLocal } from '../boosters/boostersDuJour';
import { useBoosters } from '../boosters/BoostersProvider';
import { catalogueDePartie } from '../combat/preparation';
import { donnees } from '../donnees';
import { useEtatSauvegarde } from '../enLigne/useEtatSauvegarde';
import {
  aGagne,
  AUCUN_DEFI,
  DefiDuJour,
  defiDuJour,
  lireEtatDefi,
  meilleureSerieDefi,
  noterVictoire,
  serieDefi,
} from './defi';

type ContexteDefi = {
  charge: boolean;
  defi: DefiDuJour;
  gagneAujourdhui: boolean;
  serie: number;
  meilleureSerie: number;
  // Nombre de jours où le défi a été gagné (sur la dernière année).
  gagnes: number;
  recompense: number;
  // À appeler quand le joueur gagne le défi ; renvoie le nombre de boosters gagnés (0 si déjà gagné).
  victoire: (jour: string) => number;
};

const Contexte = createContext<ContexteDefi | null>(null);

// Défi du jour et victoires du joueur. À placer sous <BoostersProvider>.
export function DefiProvider({ children }: { children: ReactNode }) {
  const { personnages, sorts, regles, defi: reglages } = donnees();
  const { gagnerBonus } = useBoosters();
  const { etat, charge, changer } = useEtatSauvegarde({
    cle: 'merge-conflict/defi/v1',
    nom: 'defi',
    vide: AUCUN_DEFI,
    lire: lireEtatDefi,
  });
  // Le jour est relu à chaque rendu : le défi change à minuit, même appli ouverte.
  const aujourdhui = jourLocal(new Date());
  const defi = useMemo(
    () => defiDuJour(aujourdhui, reglages, catalogueDePartie({ personnages, sorts }, regles), regles),
    [aujourdhui, reglages, personnages, sorts, regles],
  );

  const victoire = useCallback(
    (jour: string) => {
      if (aGagne(etat, jour)) return 0;
      changer((actuel) => noterVictoire(actuel, jour));
      if (reglages.recompense_boosters > 0) gagnerBonus(reglages.recompense_boosters);
      return reglages.recompense_boosters;
    },
    [etat, changer, gagnerBonus, reglages],
  );

  return (
    <Contexte.Provider
      value={{
        charge,
        defi,
        gagneAujourdhui: aGagne(etat, aujourdhui),
        serie: serieDefi(etat, aujourdhui),
        meilleureSerie: meilleureSerieDefi(etat),
        gagnes: etat.gagnes.length,
        recompense: reglages.recompense_boosters,
        victoire,
      }}
    >
      {children}
    </Contexte.Provider>
  );
}

export function useDefi(): ContexteDefi {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useDefi doit être utilisé sous <DefiProvider>.');
  }
  return contexte;
}
