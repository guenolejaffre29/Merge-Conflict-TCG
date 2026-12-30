import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { donnees } from '../donnees';
import { useEtatSauvegarde } from '../enLigne/useEtatSauvegarde';
import { clePeriode, estActive, estTerminee } from '../quetes/progression';
import { useQuetes } from '../quetes/QuetesProvider';
import {
  AUCUN_SUCCES,
  compterBooster,
  compterEchange,
  compterQuetes,
  debloquer,
  EtatSucces,
  lireEtatSucces,
} from './succes';
import { useMaintenant } from '../boosters/useJourLocal';

type ContexteSucces = {
  etat: EtatSucces;
  // Vrai quand l'état sauvegardé est relu (et comparé à la copie en ligne pour un joueur connecté).
  aJour: boolean;
  debloquer: (ids: string[]) => void;
  // Succès débloqués depuis l'ouverture de l'appli, à annoncer au joueur.
  nouveaux: string[];
  oublierNouveaux: () => void;
  // Un booster vient d'être ouvert (raretés de ses cartes).
  noterBooster: (raretes: string[], godPack: boolean) => void;
  // Un échange avec un ami vient d'aboutir (de son côté ou du nôtre).
  noterEchange: () => void;
};

const Contexte = createContext<ContexteSucces | null>(null);

// Succès débloqués par le joueur et compteurs des succès, sauvegardés. À placer sous <QuetesProvider>. Le déblocage automatique est fait par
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

  const ordre = donnees().boosters.raretes.map((r) => r.nom);
  const cleOrdre = ordre.join('|');
  const noterBooster = useCallback(
    (raretes: string[], godPack: boolean) =>
      changer((actuel) => ({
        ...actuel,
        compteurs: compterBooster(actuel.compteurs, raretes, godPack, cleOrdre.split('|')),
      })),
    [changer, cleOrdre],
  );
  const noterEchange = useCallback(
    () => changer((actuel) => ({ ...actuel, compteurs: compterEchange(actuel.compteurs) })),
    [changer],
  );

  // Quêtes terminées : chacune compte une fois par période pour « finir des quêtes ».
  const { quetes, suivi, charge: quetesChargees } = useQuetes();
  const maintenant = useMaintenant();
  const terminees = quetes
    .filter((q) => estActive(q, maintenant) && estTerminee(suivi, q, maintenant))
    .map((q) => `${q.id}@${clePeriode(q, maintenant)}`)
    .join(',');
  useEffect(() => {
    if (!aJour || !quetesChargees) return;
    const cles = terminees === '' ? [] : terminees.split(',');
    changer((actuel) => {
      const compteurs = compterQuetes(actuel.compteurs, cles);
      return compteurs === actuel.compteurs ? actuel : { ...actuel, compteurs };
    });
  }, [terminees, aJour, quetesChargees, changer]);

  return (
    <Contexte.Provider
      value={{ etat, aJour, debloquer: debloquerIds, nouveaux, oublierNouveaux, noterBooster, noterEchange }}
    >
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
