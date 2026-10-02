// Au lancement, le jeu prend les cartes ajoutées ou modifiées en ligne par les admins (éditeur
// de cartes), avant d'afficher les onglets. Sans réseau, il prend la copie gardée sur l'appareil.
// Une modification faite pendant que le jeu est ouvert compte au lancement suivant.

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { BilanModifs, ModifCarte, utiliserModifs } from '../donnees';
import { lireModifsEnLigne } from './enLigne';
import { chargerModifs, sauvegarderModifs } from './stockage';

// Temps laissé à Firestore pendant l'écran d'accueil ; au-delà, on joue avec la copie de l'appareil.
const DELAI_EN_LIGNE = 2500;

type Etat = { pret: boolean; bilan: BilanModifs | null };

const Contexte = createContext<Etat>({ pret: true, bilan: null });

function avant<T>(promesse: Promise<T>, delai: number): Promise<T | null> {
  return new Promise((resoudre) => {
    const minuteur = setTimeout(() => resoudre(null), delai);
    promesse.then(
      (valeur) => {
        clearTimeout(minuteur);
        resoudre(valeur);
      },
      () => {
        clearTimeout(minuteur);
        resoudre(null);
      },
    );
  });
}

export function CartesEnLigneProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<Etat>({ pret: false, bilan: null });

  useEffect(() => {
    let actif = true;
    const enLigne: Promise<ModifCarte[]> = lireModifsEnLigne();
    // Gardée pour le prochain lancement, même si elle arrive après l'écran d'accueil.
    enLigne.then(sauvegarderModifs).catch(() => {});
    Promise.all([chargerModifs(), avant(enLigne, DELAI_EN_LIGNE)]).then(([copie, recues]) => {
      const bilan = utiliserModifs(recues ?? copie ?? []);
      if (actif) setEtat({ pret: true, bilan });
    });
    return () => {
      actif = false;
    };
  }, []);

  return <Contexte.Provider value={etat}>{children}</Contexte.Provider>;
}

// pret : les cartes du jeu sont choisies, les onglets peuvent s'afficher.
export function useCartesEnLigne(): Etat {
  return useContext(Contexte);
}
