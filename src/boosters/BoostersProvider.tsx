import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { marquer } from '../collection/remiseAZero';
import { donnees } from '../donnees';
import { useSauvegardeEnLigne } from '../enLigne/useSauvegardeEnLigne';
import { useEstAdmin } from '../retours/useEstAdmin';
import { useReglages } from '../sons/ReglagesProvider';
import {
  acheterBoosters,
  ajouterBonus,
  ajouterPieces,
  AUCUN_BOOSTER_OUVERT,
  boostersDisponibles,
  BoostersDuJour,
  gratuitsRestants,
  lireBoostersSauvegardes,
  noterOuverture,
  noterRarete,
} from './boostersDuJour';
import { BOOSTERS_ILLIMITES } from './modeTest';
import { chargerBoostersDuJour, sauvegarderBoostersDuJour } from './stockage';
import { prochainEstGodPack } from './godPack';
import { contientRareteGarantie, prochainBoosterGaranti } from './tirage';
import { useJourLocal } from './useJourLocal';

type ContexteBoosters = {
  // Faux tant que l'état sauvegardé n'est pas relu.
  charge: boolean;
  gratuits: number;
  bonus: number;
  disponibles: number;
  // Mode test : les boosters ne se décomptent pas.
  illimite: boolean;
  // Décompte `nombre` boosters (1 par défaut) ; renvoie faux s'il n'en restait pas assez.
  consommer: (nombre?: number) => boolean;
  gagnerBonus: (nombre: number) => void;
  // Pièces gagnées avec les quêtes, et prix d'un booster (data/boosters.json, prix_booster_en_pieces).
  pieces: number;
  prixBooster: number;
  gagnerPieces: (nombre: number) => void;
  // Achète `nombre` boosters bonus avec des pièces ; renvoie faux si elles ne suffisent pas.
  acheter: (nombre: number) => boolean;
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
      // Bonus et pièces gagnés pendant le chargement : on les ajoute à la sauvegarde.
      .then((sauvegarde) =>
        setEtat((actuel) => ajouterPieces(ajouterBonus(sauvegarde, actuel.bonus), actuel.pieces)),
      )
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

  const aujourdhui = useJourLocal();
  const disponibles = boostersDisponibles(etat, aujourdhui, parJour);

  const consommer = (nombre = 1) => {
    if (!charge) return false;
    if (illimite) return true;
    if (disponibles < nombre) return false;
    setEtat((actuel) => {
      let suivant = actuel;
      for (let i = 0; i < nombre; i++) suivant = noterOuverture(suivant, aujourdhui, parJour);
      return suivant;
    });
    return true;
  };

  const gagnerBonus = (nombre: number) => {
    setEtat((actuel) => ajouterBonus(actuel, nombre));
  };

  const gagnerPieces = (nombre: number) => {
    setEtat((actuel) => ajouterPieces(actuel, nombre));
  };

  const prixBooster = config.prix_booster_en_pieces;
  const acheter = (nombre: number) => {
    if (!charge || acheterBoosters(etat, nombre, prixBooster) === null) return false;
    setEtat((actuel) => acheterBoosters(actuel, nombre, prixBooster) ?? actuel);
    return true;
  };

  const noterBooster = (booster: { rarete: string }[], etaitGodPack: boolean) => {
    setEtat((actuel) => ({
      ...noterRarete(actuel, contientRareteGarantie(booster, config)),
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
        pieces: etat.pieces,
        prixBooster,
        gagnerPieces,
        acheter,
        garanti: prochainBoosterGaranti(etat.sansRare, config),
        avantGarantie: config.garantie ? Math.max(1, config.garantie.tous_les - etat.sansRare) : null,
        noterBooster,
        estGodPack: () => prochainEstGodPack(etat, config),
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
