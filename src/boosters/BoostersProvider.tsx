import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { marquer } from '../collection/remiseAZero';
import { donnees } from '../donnees';
import { useSauvegardeEnLigne } from '../enLigne/useSauvegardeEnLigne';
import {
  ajouterBonus,
  AUCUN_BOOSTER_OUVERT,
  boostersDisponibles,
  BoostersDuJour,
  gratuitsRestants,
  jourLocal,
  lireBoostersSauvegardes,
  noterOuverture,
  noterRarete,
} from './boostersDuJour';
import { BOOSTERS_ILLIMITES } from './modeTest';
import { chargerBoostersDuJour, sauvegarderBoostersDuJour } from './stockage';
import { prochainBoosterGaranti } from './tirage';

type ContexteBoosters = {
  // Faux tant que l'état sauvegardé n'est pas relu.
  charge: boolean;
  gratuits: number;
  bonus: number;
  disponibles: number;
  // Mode test : les boosters ne se décomptent pas.
  illimite: boolean;
  // Décompte un booster ; renvoie faux s'il n'en restait aucun.
  consommer: () => boolean;
  gagnerBonus: (nombre: number) => void;
  // Garantie de rareté : le prochain booster est-il garanti, et combien de boosters au plus avant elle
  // (null sans garantie dans data/boosters.json).
  garanti: boolean;
  avantGarantie: number | null;
  // Après une ouverture : le booster contenait-il la rareté garantie ?
  noterBooster: (contientRare: boolean) => void;
};

const Contexte = createContext<ContexteBoosters | null>(null);

// Partage entre les onglets les boosters que le joueur peut ouvrir, et les sauvegarde.
export function BoostersProvider({ children }: { children: ReactNode }) {
  const config = donnees().boosters;
  const parJour = config.boosters_gratuits_par_jour;
  const [etat, setEtat] = useState<BoostersDuJour>(AUCUN_BOOSTER_OUVERT);
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    chargerBoostersDuJour()
      // Bonus gagnés pendant le chargement : on les ajoute à la sauvegarde.
      .then((sauvegarde) => setEtat((actuel) => ajouterBonus(sauvegarde, actuel.bonus)))
      .catch(() => {})
      .finally(() => setCharge(true));
  }, []);

  useEffect(() => {
    if (charge) sauvegarderBoostersDuJour(etat).catch(() => {});
  }, [etat, charge]);

  // En ligne, la réserve porte la marque de la remise à zéro, comme sur l'appareil.
  const sauvegarde = useMemo(() => marquer(etat), [etat]);
  useSauvegardeEnLigne({
    nom: 'boosters',
    valeur: sauvegarde,
    charge,
    lire: (brut) => marquer(lireBoostersSauvegardes(brut)),
    remplacer: (relue) => setEtat(relue.valeur),
  });

  const aujourdhui = jourLocal(new Date());
  const disponibles = boostersDisponibles(etat, aujourdhui, parJour);

  const consommer = () => {
    if (!charge) return false;
    if (BOOSTERS_ILLIMITES) return true;
    if (disponibles === 0) return false;
    setEtat(noterOuverture(etat, aujourdhui, parJour));
    return true;
  };

  const gagnerBonus = (nombre: number) => {
    setEtat((actuel) => ajouterBonus(actuel, nombre));
  };

  const noterBooster = (contientRare: boolean) => {
    setEtat((actuel) => noterRarete(actuel, contientRare));
  };

  return (
    <Contexte.Provider
      value={{
        charge,
        gratuits: gratuitsRestants(etat, aujourdhui, parJour),
        bonus: etat.bonus,
        disponibles: BOOSTERS_ILLIMITES ? Number.POSITIVE_INFINITY : disponibles,
        illimite: BOOSTERS_ILLIMITES,
        consommer,
        gagnerBonus,
        garanti: prochainBoosterGaranti(etat.sansRare, config),
        avantGarantie: config.garantie ? Math.max(1, config.garantie.tous_les - etat.sansRare) : null,
        noterBooster,
      }}
    >
      {children}
    </Contexte.Provider>
  );
}

export function useBoosters(): ContexteBoosters {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useBoosters doit être utilisé sous <BoostersProvider>.');
  }
  return contexte;
}
