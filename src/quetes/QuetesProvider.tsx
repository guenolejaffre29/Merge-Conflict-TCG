import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { useBoosters } from '../boosters/BoostersProvider';
import { useJourLocal, useMaintenant } from '../boosters/useJourLocal';
import { useCollection } from '../collection/CollectionProvider';
import { donnees, idsDesCartesComptees, Quete, raretesDeCarte } from '../donnees';
import { mesurerCollection, quetesDuJoueur } from './objectifs';
import { chargerSuivi, sauvegarderSuivi } from './stockage';
import { useSauvegardeEnLigne } from '../enLigne/useSauvegardeEnLigne';
import {
  Evenement,
  lireSuivi,
  reclamer as reclamerQuete,
  reclamerTout as reclamerToutes,
  signaler as signalerQuetes,
  Suivi,
  SUIVI_VIDE,
} from './progression';

type ContexteQuetes = {
  // Quêtes du jeu, avec le nombre à atteindre propre au joueur (objectifs « toutes »).
  quetes: Quete[];
  suivi: Suivi;
  charge: boolean;
  // À appeler quand le joueur fait quelque chose qui compte pour les quêtes.
  // Le combat signale { type: 'jouer_combats' } et { type: 'gagner_combats' } ; l'ouverture d'un
  // booster, { type: 'ouvrir_boosters' } et { type: 'cartes_obtenues', … }.
  signaler: (evenement: Evenement) => void;
  // Donne la récompense d'une quête terminée (des pièces, une fois par période).
  reclamer: (idQuete: string) => void;
  // Donne d'un coup les récompenses de toutes les quêtes terminées.
  reclamerTout: () => void;
};

const Contexte = createContext<ContexteQuetes | null>(null);

// À placer sous <CollectionProvider> et <BoostersProvider>.
export function QuetesProvider({ children }: { children: ReactNode }) {
  const d = donnees();
  const { personnages, boosters } = d;
  const { collection, chargee } = useCollection();
  const { gagnerPieces } = useBoosters();
  const [suivi, setSuivi] = useState<Suivi>(SUIVI_VIDE);
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    chargerSuivi()
      .then(setSuivi)
      .catch(() => {})
      .finally(() => setCharge(true));
  }, []);

  useEffect(() => {
    if (charge) sauvegarderSuivi(suivi).catch(() => {});
  }, [suivi, charge]);

  useSauvegardeEnLigne({ nom: 'quetes', valeur: suivi, charge, lire: lireSuivi, remplacer: setSuivi });

  // Relu à minuit et au retour au premier plan : les quêtes du jour se renouvellent même appli ouverte.
  useJourLocal();

  const signaler = (evenement: Evenement) =>
    setSuivi((actuel) => signalerQuetes(actuel, quetes, evenement, new Date()));

  // Les quêtes de collection se déduisent de la collection à chaque affichage
  // (cartes comptées dans les totaux seulement, comme la Collection).
  const idsPersonnages = new Set(personnages.map((p) => p.id));
  const cartesDuJeu = idsDesCartesComptees(d).map((id) => ({
    id,
    genre: idsPersonnages.has(id) ? ('personnage' as const) : ('sort' as const),
  }));
  const ordre = boosters.raretes.map((r) => r.nom);
  const raretesDe = (id: string) => raretesDeCarte(id, d);
  const quetes = quetesDuJoueur(d.quetes, cartesDuJeu, raretesDe, ordre);
  const maintenant = useMaintenant();
  const suiviComplet = chargee
    ? signalerQuetes(
        suivi,
        quetes,
        {
          type: 'collection',
          mesurer: (objectif) => mesurerCollection(objectif, collection, cartesDuJeu, raretesDe, ordre),
        },
        maintenant,
      )
    : suivi;

  const reclamer = (idQuete: string) => {
    const quete = quetes.find((q) => q.id === idQuete);
    const resultat = quete ? reclamerQuete(suiviComplet, quete, new Date()) : null;
    if (resultat === null) return;
    setSuivi(resultat.suivi);
    gagnerPieces(resultat.pieces);
  };

  const reclamerTout = () => {
    const resultat = reclamerToutes(suiviComplet, quetes, new Date());
    if (resultat.pieces === 0) return;
    setSuivi(resultat.suivi);
    gagnerPieces(resultat.pieces);
  };

  return (
    <Contexte.Provider value={{ quetes, suivi: suiviComplet, charge, signaler, reclamer, reclamerTout }}>
      {children}
    </Contexte.Provider>
  );
}

export function useQuetes(): ContexteQuetes {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useQuetes doit être utilisé sous <QuetesProvider>.');
  }
  return contexte;
}
