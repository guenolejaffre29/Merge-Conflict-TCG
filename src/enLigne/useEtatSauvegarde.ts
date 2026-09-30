import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { useSauvegardeEnLigne } from './useSauvegardeEnLigne';

// État sauvegardé sur l'appareil (clé `cle` du stockage local) et en ligne pour un joueur
// connecté (document joueurs/{uid}/sauvegardes/{nom}). `lire` relit une sauvegarde
// en ignorant ce qui est abîmé ; `vide` sert tant qu'il n'y a rien de sauvegardé.
export function useEtatSauvegarde<T>(options: { cle: string; nom: string; vide: T; lire: (brut: unknown) => T }) {
  const { cle, nom, vide, lire } = options;
  const [etat, setEtat] = useState<T>(vide);
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(cle)
      .then((texte) => {
        if (texte !== null) setEtat(lire(JSON.parse(texte)));
      })
      .catch(() => {})
      .finally(() => setCharge(true));
    // Relu une seule fois, au démarrage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);

  useEffect(() => {
    if (charge) AsyncStorage.setItem(cle, JSON.stringify(etat)).catch(() => {});
  }, [cle, etat, charge]);

  const aJour = useSauvegardeEnLigne({ nom, valeur: etat, charge, lire, remplacer: setEtat });

  const changer = useCallback((changement: (actuel: T) => T) => setEtat(changement), []);

  return { etat, charge, aJour, changer };
}
