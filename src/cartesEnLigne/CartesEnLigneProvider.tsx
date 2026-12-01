// Au lancement, le jeu prend les cartes ajoutées ou modifiées en ligne par les admins (éditeur
// de cartes), avant d'afficher les onglets. Sans réseau, ou sans compte invité (la base est
// fermée aux autres), il prend la copie gardée sur l'appareil. Une modification faite pendant que
// le jeu est ouvert, ou une connexion après le lancement, compte au lancement suivant.

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { BilanModifs, ModifCarte, utiliserModifs } from '../donnees';
import { useCompte } from '../enLigne/CompteProvider';
import { lireModifsEnLigne } from './enLigne';
import { chargerModifs, sauvegarderModifs } from './stockage';

// Temps laissé à Firestore pendant l'écran d'accueil ; au-delà, on joue avec la copie de l'appareil.
// Avec une copie déjà sur l'appareil, on attend moins : la réponse arrivée après sert au lancement suivant.
const DELAI_EN_LIGNE = 2500;
const DELAI_AVEC_COPIE = 1000;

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
  // Connexion au lancement (déjà connue : <PorteInvitation> attend le compte).
  const { utilisateur } = useCompte();
  const [connecteAuLancement] = useState(utilisateur !== null);

  useEffect(() => {
    let actif = true;
    if (!connecteAuLancement) {
      chargerModifs().then((copie) => {
        const bilan = utiliserModifs(copie ?? []);
        if (actif) setEtat({ pret: true, bilan });
      });
      return () => {
        actif = false;
      };
    }
    const enLigne: Promise<ModifCarte[]> = lireModifsEnLigne();
    // Gardée pour le prochain lancement, même si elle arrive après l'écran d'accueil.
    enLigne.then(sauvegarderModifs).catch(() => {});
    chargerModifs()
      .then((copie) =>
        avant(enLigne, copie ? DELAI_AVEC_COPIE : DELAI_EN_LIGNE).then((recues) => recues ?? copie),
      )
      .then((modifs) => {
        const bilan = utiliserModifs(modifs ?? []);
        if (actif) setEtat({ pret: true, bilan });
      });
    return () => {
      actif = false;
    };
  }, [connecteAuLancement]);

  return <Contexte.Provider value={etat}>{children}</Contexte.Provider>;
}

// pret : les cartes du jeu sont choisies, les onglets peuvent s'afficher.
export function useCartesEnLigne(): Etat {
  return useContext(Contexte);
}
