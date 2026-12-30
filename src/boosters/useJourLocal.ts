import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { jourLocal } from './boostersDuJour';

// Jour local (AAAA-MM-JJ), qui change tout seul à minuit et quand le jeu revient au premier plan.
// Avant, le jour n'était relu qu'au rendu suivant : un onglet laissé ouvert la nuit (téléphone)
// gardait « 0 booster » et le défi de la veille jusqu'au prochain geste.
export function useJourLocal(): string {
  const [jour, setJour] = useState(() => jourLocal(new Date()));
  useEffect(() => {
    const relire = () => setJour(jourLocal(new Date()));
    const maintenant = new Date();
    const demain = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + 1, 0, 0, 1);
    const minuteur = setTimeout(relire, demain.getTime() - maintenant.getTime());
    const abonnement = AppState.addEventListener('change', (etat) => {
      if (etat === 'active') relire();
    });
    return () => {
      clearTimeout(minuteur);
      abonnement.remove();
    };
  }, [jour]);
  return jour;
}
