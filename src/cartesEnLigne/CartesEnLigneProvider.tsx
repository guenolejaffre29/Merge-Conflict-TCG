// Au lancement, le jeu prend les cartes ajoutées ou modifiées en ligne par les admins (éditeur
// de cartes), avant d'afficher les onglets. Sans réseau, ou sans compte invité (la base est
// fermée aux autres), il prend la copie gardée sur l'appareil. Une modification faite pendant que
// le jeu est ouvert, ou une connexion après le lancement, compte au lancement suivant.
// Les cartes réservées aux admins ne sont prises que si le compte connecté est admin (vérifié en
// même temps, avec le même délai ; sans réponse, le joueur est traité comme les autres).

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { BilanModifs, ModifCarte, utiliserModifs } from '../donnees';
import { useCompte } from '../enLigne/CompteProvider';
import { estAdmin } from '../retours/enLigne';
import { lireModifsEnLigne } from './enLigne';
import { chargerDates, chargerModifs, sauvegarderDates, sauvegarderModifs } from './stockage';

// Temps laissé à Firestore pendant l'écran d'accueil ; au-delà, on joue avec la copie de l'appareil.
// Avec une copie déjà sur l'appareil, on attend moins : la réponse arrivée après sert au lancement suivant.
const DELAI_EN_LIGNE = 2500;
const DELAI_AVEC_COPIE = 1000;

// admin : le compte connecté au lancement est admin (documents admins/{uid}).
type Etat = { pret: boolean; bilan: BilanModifs | null; admin: boolean };

const Contexte = createContext<Etat>({ pret: true, bilan: null, admin: false });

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
  const [etat, setEtat] = useState<Etat>({ pret: false, bilan: null, admin: false });
  // Connexion au lancement (déjà connue : <PorteInvitation> attend le compte).
  const { utilisateur } = useCompte();
  const [uidAuLancement] = useState(utilisateur?.uid ?? null);

  useEffect(() => {
    let actif = true;
    if (uidAuLancement === null) {
      chargerModifs().then((copie) => {
        const bilan = utiliserModifs(copie ?? []);
        if (actif) setEtat({ pret: true, bilan, admin: false });
      });
      return () => {
        actif = false;
      };
    }
    const copie = Promise.all([chargerModifs(), chargerDates()]);
    const lecture = copie.then(([modifs, dates]) => lireModifsEnLigne(modifs, dates));
    const enLigne: Promise<ModifCarte[]> = lecture.then((r) => r.modifs);
    const admin = estAdmin(uidAuLancement);
    // Gardée pour le prochain lancement, même si elle arrive après l'écran d'accueil.
    lecture
      .then(async (r) => {
        await sauvegarderModifs(r.modifs);
        await sauvegarderDates(r.dates);
      })
      .catch(() => {});
    copie
      .then(([modifs]) => {
        const delai = modifs ? DELAI_AVEC_COPIE : DELAI_EN_LIGNE;
        return Promise.all([avant(enLigne, delai).then((recues) => recues ?? modifs), avant(admin, delai)] as const);
      })
      .then(([modifs, estUnAdmin]) => {
        const bilan = utiliserModifs(modifs ?? [], estUnAdmin === true);
        if (actif) setEtat({ pret: true, bilan, admin: estUnAdmin === true });
      });
    return () => {
      actif = false;
    };
  }, [uidAuLancement]);

  return <Contexte.Provider value={etat}>{children}</Contexte.Provider>;
}

// pret : les cartes du jeu sont choisies, les onglets peuvent s'afficher.
export function useCartesEnLigne(): Etat {
  return useContext(Contexte);
}
