import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { marquer } from '../collection/remiseAZero';
import { donnees } from '../donnees';
import { useSauvegardeEnLigne } from '../enLigne/useSauvegardeEnLigne';
import { useEstAdmin } from '../retours/useEstAdmin';
import { useReglages } from '../sons/ReglagesProvider';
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
import { noterPourGodPack, prochainEstGodPack } from './godPack';
import { contientRareteGarantie, prochainBoosterGaranti } from './tirage';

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
  // Après une ouverture : compte le booster pour la garantie et pour les god packs.
  noterBooster: (booster: { rarete: string }[], etaitGodPack: boolean) => void;
  // Le prochain booster est-il un god pack (src/boosters/godPack.ts) ? À demander au moment d'ouvrir.
  estGodPack: () => boolean;
  // Admins : un god pack demandé attend le prochain booster ; demanderGodPack en demande un.
  godPackDemande: boolean;
  demanderGodPack: () => void;
};

const Contexte = createContext<ContexteBoosters | null>(null);

// Partage entre les onglets les boosters que le joueur peut ouvrir, et les sauvegarde.
export function BoostersProvider({ children }: { children: ReactNode }) {
  const config = donnees().boosters;
  const parJour = config.boosters_gratuits_par_jour;
  const [etat, setEtat] = useState<BoostersDuJour>(AUCUN_BOOSTER_OUVERT);
  const [charge, setCharge] = useState(false);
  // Boosters illimités : en développement avec EXPO_PUBLIC_BOOSTERS_ILLIMITES=1, ou pour un admin
  // qui a allumé « Boosters illimités (test) » dans le Compte (aussi sur le site publié).
  const admin = useEstAdmin();
  const { reglages } = useReglages();
  const illimite = BOOSTERS_ILLIMITES || (admin && reglages.boostersIllimites);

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
    if (illimite) return true;
    if (disponibles === 0) return false;
    setEtat(noterOuverture(etat, aujourdhui, parJour));
    return true;
  };

  const gagnerBonus = (nombre: number) => {
    setEtat((actuel) => ajouterBonus(actuel, nombre));
  };

  const noterBooster = (booster: { rarete: string }[], etaitGodPack: boolean) => {
    const maintenant = new Date().getTime();
    setEtat((actuel) => ({
      ...noterRarete(actuel, contientRareteGarantie(booster, config)),
      sansAlternative: noterPourGodPack(actuel.sansAlternative, booster, maintenant, config),
      godPackDemande: etaitGodPack ? false : actuel.godPackDemande,
    }));
  };

  const demanderGodPack = () => {
    if (admin) setEtat((actuel) => ({ ...actuel, godPackDemande: true }));
  };

  return (
    <Contexte.Provider
      value={{
        charge,
        gratuits: gratuitsRestants(etat, aujourdhui, parJour),
        bonus: etat.bonus,
        disponibles: illimite ? Number.POSITIVE_INFINITY : disponibles,
        illimite,
        consommer,
        gagnerBonus,
        garanti: prochainBoosterGaranti(etat.sansRare, config),
        avantGarantie: config.garantie ? Math.max(1, config.garantie.tous_les - etat.sansRare) : null,
        noterBooster,
        estGodPack: () => prochainEstGodPack(etat, new Date().getTime(), config),
        godPackDemande: etat.godPackDemande,
        demanderGodPack,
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
