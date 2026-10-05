// Illustrations envoyées par les admins, suivies en direct une fois le jeu lancé : une nouvelle
// image apparaît sur les cartes sans relancer le jeu. Sans réseau ou sans compte invité (ce sont
// les photos des profs, la base les cache aux autres), les cartes gardent leur place réservée
// (silhouette et initiales).

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { useCompte } from '../enLigne/CompteProvider';
import { useCartesEnLigne } from './CartesEnLigneProvider';
import { ecouterIllustrations } from './enLigne';
import { IllustrationEnLigne } from './illustrations';

const AUCUNE = new Map<string, IllustrationEnLigne>();
const Contexte = createContext<Map<string, IllustrationEnLigne>>(AUCUNE);

export function IllustrationsProvider({ children }: { children: ReactNode }) {
  const { pret } = useCartesEnLigne();
  const uid = useCompte().utilisateur?.uid ?? null;
  const [recues, setRecues] = useState<{ uid: string; illustrations: Map<string, IllustrationEnLigne> } | null>(null);
  // Après les cartes, pour ne pas ralentir le lancement ; reprises à chaque changement de compte.
  useEffect(
    () =>
      pret && uid !== null
        ? ecouterIllustrations((illustrations) => setRecues({ uid, illustrations }), () => {})
        : undefined,
    [pret, uid],
  );
  const illustrations = recues !== null && recues.uid === uid ? recues.illustrations : AUCUNE;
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
