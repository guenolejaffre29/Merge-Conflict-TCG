import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { useBoosters } from '../boosters/BoostersProvider';
import { nombreExemplaires } from '../collection/collection';
import { useCollection } from '../collection/CollectionProvider';
import { donnees } from '../donnees';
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
  suivi: Suivi;
  charge: boolean;
  // À appeler quand le joueur fait quelque chose qui compte pour les quêtes.
  // Le moteur de combat pourra signaler { type: 'jouer_combats' } et { type: 'gagner_combats' }.
  signaler: (evenement: Evenement) => void;
  // Donne la récompense d'une quête terminée (une fois par période).
  reclamer: (idQuete: string) => void;
  // Donne d'un coup les récompenses de toutes les quêtes terminées.
  reclamerTout: () => void;
};

const Contexte = createContext<ContexteQuetes | null>(null);

// À placer sous <CollectionProvider> et <BoostersProvider>.
export function QuetesProvider({ children }: { children: ReactNode }) {
  const { quetes, personnages, sorts } = donnees();
  const { collection, chargee } = useCollection();
  const { gagnerBonus } = useBoosters();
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

  const signaler = (evenement: Evenement) =>
    setSuivi((actuel) => signalerQuetes(actuel, quetes, evenement, new Date()));

  // Les quêtes de collection suivent le nombre de cartes différentes possédées :
  // cette progression se déduit de la collection à chaque affichage.
  const differentes = chargee
    ? [...personnages, ...sorts].filter((c) => nombreExemplaires(collection, c.id) > 0).length
    : 0;
  const suiviComplet = signalerQuetes(suivi, quetes, { type: 'cartes_differentes', valeur: differentes }, new Date());

  const reclamer = (idQuete: string) => {
    const quete = quetes.find((q) => q.id === idQuete);
    const resultat = quete ? reclamerQuete(suiviComplet, quete, new Date()) : null;
    if (resultat === null) return;
    setSuivi(resultat.suivi);
    gagnerBonus(resultat.boosters);
  };

  const reclamerTout = () => {
    const resultat = reclamerToutes(suiviComplet, quetes, new Date());
    if (resultat.boosters === 0) return;
    setSuivi(resultat.suivi);
    gagnerBonus(resultat.boosters);
  };

  return (
    <Contexte.Provider value={{ suivi: suiviComplet, charge, signaler, reclamer, reclamerTout }}>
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
