// Illustrations envoyées par les admins, suivies en direct une fois le jeu lancé : une nouvelle
// image apparaît sur les cartes sans relancer le jeu. Sans réseau, les cartes gardent leur place
// réservée (silhouette et initiales).

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { useCartesEnLigne } from './CartesEnLigneProvider';
import { ecouterIllustrations } from './enLigne';
import { IllustrationEnLigne } from './illustrations';

const AUCUNE = new Map<string, IllustrationEnLigne>();
const Contexte = createContext<Map<string, IllustrationEnLigne>>(AUCUNE);

export function IllustrationsProvider({ children }: { children: ReactNode }) {
  const { pret } = useCartesEnLigne();
  const [illustrations, setIllustrations] = useState(AUCUNE);
  // Après les cartes, pour ne pas ralentir le lancement.
  useEffect(() => (pret ? ecouterIllustrations(setIllustrations, () => {}) : undefined), [pret]);
  return <Contexte.Provider value={illustrations}>{children}</Contexte.Provider>;
}

export function useIllustrationEnLigne(idCarte: string): IllustrationEnLigne | null {
  return useContext(Contexte).get(idCarte) ?? null;
}

// Pour l'aperçu de l'éditeur : la carte montre l'image choisie, pas encore enregistrée
// (null : sans illustration).
export function ApercuIllustration({
  idCarte,
  illustration,
  children,
}: {
  idCarte: string;
  illustration: IllustrationEnLigne | null;
  children: ReactNode;
}) {
  const autres = useContext(Contexte);
  const toutes = new Map(autres);
  if (illustration) toutes.set(idCarte, illustration);
  else toutes.delete(idCarte);
  return <Contexte.Provider value={toutes}>{children}</Contexte.Provider>;
}
