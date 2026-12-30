import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { jourLocal } from './boostersDuJour';

// Date et jour local (AAAA-MM-JJ), relus tout seuls à minuit et quand le jeu revient au premier plan.
// Avant, le jour n'était relu qu'au rendu suivant : un onglet laissé ouvert la nuit (téléphone)
// gardait « 0 booster » et le défi de la veille jusqu'au prochain geste.
// Les écrans lisent la date par useMaintenant() plutôt que par `new Date()` au rendu : le React
// Compiler garderait sinon la première date lue pour toujours.
function useHorloge(): Date {
  const [maintenant, setMaintenant] = useState(() => new Date());
  const jour = jourLocal(maintenant);
  useEffect(() => {
    const relire = () => setMaintenant(new Date());
    const ici = new Date();
    const demain = new Date(ici.getFullYear(), ici.getMonth(), ici.getDate() + 1, 0, 0, 1);
    const minuteur = setTimeout(relire, demain.getTime() - ici.getTime());
    const abonnement = AppState.addEventListener('change', (etat) => {
      if (etat === 'active') relire();
    });
    return () => {
      clearTimeout(minuteur);
      abonnement.remove();
    };
  }, [jour]);
  return maintenant;
}

export function useJourLocal(): string {
  return jourLocal(useHorloge());
}

export function useMaintenant(): Date {
  return useHorloge();
}
