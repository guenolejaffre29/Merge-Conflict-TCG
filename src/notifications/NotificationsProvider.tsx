import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { useAmis } from '../amis/AmisProvider';
import { useBoosters } from '../boosters/BoostersProvider';
import { useCollection } from '../collection/CollectionProvider';
import { useDefi } from '../defi/DefiProvider';
import { donnees } from '../donnees';
import { useEchanges } from '../echanges/EchangesProvider';
import { usePartiesEnLigne } from '../partiesEnLigne/PartiesEnLigneProvider';
import { recompensesEnAttente } from '../quetes/progression';
import { useQuetes } from '../quetes/QuetesProvider';
import { useSucces } from '../succes/SuccesProvider';
import { clesPossedees, lireVus, nonVus, RIEN_DE_VU, Vus } from './notifications';

const CLE_VUS = 'merge-conflict/vus/v1';

type ContexteNotifications = {
  // Pastille de chaque onglet (undefined : pas de pastille).
  pastilles: Record<'boosters' | 'collection' | 'combat' | 'quetes' | 'compte', number | string | undefined>;
  // Cartes obtenues depuis la dernière visite de la Collection (« id/rareté »).
  cartesNouvelles: string[];
  // Succès débloqués depuis la dernière visite du Compte.
  succesNouveaux: string[];
  quetesARecuperer: number;
  marquerCartesVues: () => void;
  marquerSuccesVus: () => void;
};

const Contexte = createContext<ContexteNotifications | null>(null);

// Rassemble ce qui attend le joueur dans chaque onglet. Ce qui a été vu est gardé sur l'appareil.
// À placer sous tous les autres fournisseurs.
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { quetes } = donnees();
  const { collection, chargee } = useCollection();
  const { etat: succes, aJour: succesAJour } = useSucces();
  const { charge: boostersCharges, disponibles, illimite } = useBoosters();
  const { suivi, charge: quetesChargees } = useQuetes();
  const { charge: defiCharge, gagneAujourdhui } = useDefi();
  const { demandes } = useAmis();
  const { recus } = useEchanges();
  const { defis, partieEnCours } = usePartiesEnLigne();
  const [vus, setVus] = useState<Vus>(RIEN_DE_VU);
  const [vusCharges, setVusCharges] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CLE_VUS)
      .then((texte) => {
        if (texte !== null) setVus(lireVus(JSON.parse(texte)));
      })
      .catch(() => {})
      .finally(() => setVusCharges(true));
  }, []);

  useEffect(() => {
    if (vusCharges) AsyncStorage.setItem(CLE_VUS, JSON.stringify(vus)).catch(() => {});
  }, [vus, vusCharges]);

  const cles = clesPossedees(collection);
  const idsSucces = succes.debloques.map((d) => d.id);

  // Tant que rien n'est sauvegardé (première ouverture avec cette version), pas de pastille :
  // la première visite de la Collection ou du Compte fixe ce qui est déjà vu.
  const cartesNouvelles = vusCharges && chargee ? nonVus(cles, vus.cartes) : [];
  const succesNouveaux = vusCharges ? nonVus(idsSucces, vus.succes) : [];
  const quetesARecuperer = quetesChargees ? recompensesEnAttente(suivi, quetes, new Date()).length : 0;
  const aTraiter = demandes.length + recus.length + succesNouveaux.length;

  // Rien n'est marqué avant la fin du chargement : sinon tout paraîtrait nouveau ensuite.
  const marquerCartesVues = useCallback(() => {
    if (chargee) setVus((v) => ({ ...v, cartes: clesPossedees(collection) }));
  }, [chargee, collection]);
  const marquerSuccesVus = useCallback(() => {
    if (succesAJour) setVus((v) => ({ ...v, succes: succes.debloques.map((d) => d.id) }));
  }, [succesAJour, succes]);

  const nombre = (n: number) => (n > 0 ? n : undefined);
  const pastilles = {
    boosters: !boostersCharges ? undefined : illimite ? '∞' : nombre(disponibles),
    collection: nombre(cartesNouvelles.length),
    // Défi du jour pas encore gagné, défis d'amis reçus et partie en ligne qui attend.
    combat: nombre((defiCharge && !gagneAujourdhui ? 1 : 0) + defis.length + (partieEnCours ? 1 : 0)),
    quetes: nombre(quetesARecuperer),
    compte: nombre(aTraiter),
  };

  return (
    <Contexte.Provider
      value={{ pastilles, cartesNouvelles, succesNouveaux, quetesARecuperer, marquerCartesVues, marquerSuccesVus }}
    >
      {children}
    </Contexte.Provider>
  );
}

export function useNotifications(): ContexteNotifications {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useNotifications doit être utilisé sous <NotificationsProvider>.');
  }
  return contexte;
}
