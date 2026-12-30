// Illustrations envoyées par les admins, suivies en direct une fois le jeu lancé : une nouvelle
// image apparaît sur les cartes sans relancer le jeu. Sans réseau ou sans compte invité (ce sont
// les photos des profs, la base les cache aux autres), les cartes gardent leur place réservée
// (silhouette et initiales), ou l'image gardée sur l'appareil.
//
// Les joueurs gardent une copie des images sur l'appareil (cacheIllustrations.ts) et ne demandent
// à Firestore que les images modifiées depuis ; une image supprimée se voit au lancement suivant.
// Les admins suivent toute la collection, pour que l'éditeur montre tout de suite une suppression.

import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { useCompte } from '../enLigne/CompteProvider';
import {
  CacheIllustrations,
  chargerCache,
  fusionner,
  illustrationsSeules,
  plusRecente,
  sauvegarderCache,
} from './cacheIllustrations';
import { useCartesEnLigne } from './CartesEnLigneProvider';
import { compterIllustrations, ecouterIllustrations, ecouterIllustrationsDepuis, lireToutesIllustrations } from './enLigne';
import { IllustrationEnLigne } from './illustrations';

const AUCUNE = new Map<string, IllustrationEnLigne>();
const Contexte = createContext<Map<string, IllustrationEnLigne>>(AUCUNE);

// Suivi d'un joueur : copie de l'appareil, puis seulement ce qui a changé depuis.
function suivreAvecCopie(copie: CacheIllustrations, recu: (cache: CacheIllustrations) => void): () => void {
  let actif = true;
  let courant = copie;
  let verifie = false;
  const garder = (cache: CacheIllustrations) => {
    courant = cache;
    recu(cache);
    sauvegarderCache(cache);
  };
  const arreter = ecouterIllustrationsDepuis(
    plusRecente(copie),
    (recues) => {
      if (!actif) return;
      if (recues.length > 0) garder(fusionner(courant, recues));
      // Une fois les nouveautés prises : moins de documents en ligne que dans la copie veut dire
      // que des images ont été supprimées (ou remises à l'image du jeu) ; on relit alors tout.
      if (verifie || copie.size === 0) return;
      verifie = true;
      compterIllustrations()
        .then((nombre) => (nombre === courant.size ? null : lireToutesIllustrations()))
        .then((toutes) => {
          if (actif && toutes) garder(new Map(toutes));
        })
        .catch(() => {});
    },
    () => {},
  );
  return () => {
    actif = false;
    arreter();
  };
}

export function IllustrationsProvider({ children }: { children: ReactNode }) {
  const { pret, admin } = useCartesEnLigne();
  const uid = useCompte().utilisateur?.uid ?? null;
  const [recues, setRecues] = useState<{ uid: string; illustrations: Map<string, IllustrationEnLigne> } | null>(null);
  // Copie de l'appareil, lue dès le lancement : les images s'affichent sans attendre le réseau.
  const [copie, setCopie] = useState<CacheIllustrations | null>(null);
  useEffect(() => {
    let actif = true;
    chargerCache().then((cache) => {
      if (actif) setCopie(cache);
    });
    return () => {
      actif = false;
    };
  }, []);
  // Après les cartes, pour ne pas ralentir le lancement ; reprises à chaque changement de compte.
  useEffect(() => {
    if (!pret || uid === null) return;
    if (admin) return ecouterIllustrations((illustrations) => setRecues({ uid, illustrations }), () => {});
    // La copie n'est lue qu'une fois (setCopie n'est appelé qu'au lancement).
    if (copie === null) return;
    return suivreAvecCopie(copie, (cache) => setRecues({ uid, illustrations: illustrationsSeules(cache) }));
  }, [pret, uid, admin, copie]);
  const depuisLaCopie = useMemo(() => (copie === null ? AUCUNE : illustrationsSeules(copie)), [copie]);
  const illustrations =
    recues !== null && recues.uid === uid ? recues.illustrations : uid !== null ? depuisLaCopie : AUCUNE;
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
