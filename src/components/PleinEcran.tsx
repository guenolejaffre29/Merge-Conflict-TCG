// Pendant un combat, la barre d'onglets se cache pour laisser toute la place au plateau.
// L'écran Combat dit quand une partie est en cours ; la barre d'onglets le lit.

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

type Valeur = { pleinEcran: boolean; choisir: (actif: boolean) => void };

const Contexte = createContext<Valeur>({ pleinEcran: false, choisir: () => {} });

export function PleinEcranProvider({ children }: { children: ReactNode }) {
  const [pleinEcran, choisir] = useState(false);
  return <Contexte.Provider value={{ pleinEcran, choisir }}>{children}</Contexte.Provider>;
}

export function usePleinEcran(): boolean {
  return useContext(Contexte).pleinEcran;
}

// Cache la barre d'onglets tant que `actif` est vrai et que l'écran est affiché.
export function useDemanderPleinEcran(actif: boolean) {
  const { choisir } = useContext(Contexte);
  useEffect(() => {
    choisir(actif);
    return () => choisir(false);
  }, [actif, choisir]);
}
