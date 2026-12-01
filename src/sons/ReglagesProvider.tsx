import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { lireReglages, PAR_DEFAUT, Reglages } from './reglages';
import { appliquerReglages } from './sons';

const CLE_REGLAGES = 'merge-conflict/reglages/v1';

type ContexteReglages = {
  reglages: Reglages;
  changer: (reglages: Partial<Reglages>) => void;
};

const Contexte = createContext<ContexteReglages | null>(null);

// Réglages de l'appareil (pas du compte) : un téléphone peut être en silencieux et pas l'ordinateur.
export function ReglagesProvider({ children }: { children: ReactNode }) {
  const [reglages, setReglages] = useState<Reglages>(PAR_DEFAUT);
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CLE_REGLAGES)
      .then((texte) => {
        if (texte !== null) setReglages(lireReglages(JSON.parse(texte)));
      })
      .catch(() => {})
      .finally(() => setCharge(true));
  }, []);

  useEffect(() => {
    appliquerReglages(reglages);
    if (charge) AsyncStorage.setItem(CLE_REGLAGES, JSON.stringify(reglages)).catch(() => {});
  }, [reglages, charge]);

  const changer = useCallback((modif: Partial<Reglages>) => setReglages((actuels) => ({ ...actuels, ...modif })), []);

  return <Contexte.Provider value={{ reglages, changer }}>{children}</Contexte.Provider>;
}

export function useReglages(): ContexteReglages {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useReglages doit être utilisé sous <ReglagesProvider>.');
  }
  return contexte;
}

// Pour les cartes, qui peuvent être dessinées hors de <ReglagesProvider> (tests) : réglages par défaut.
export function useReglagesOuDefaut(): Reglages {
  return useContext(Contexte)?.reglages ?? PAR_DEFAUT;
}
