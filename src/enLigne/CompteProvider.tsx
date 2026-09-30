import { GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signInWithPopup, signOut } from 'firebase/auth';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { authentification, EMULATEURS } from './firebase';

export type Utilisateur = { uid: string; nom: string | null; email: string | null; photo: string | null };

type ContexteCompte = {
  // null : pas connecté.
  utilisateur: Utilisateur | null;
  // Faux tant qu'on ne sait pas encore si le joueur est connecté.
  pret: boolean;
  // Vrai si la connexion Google marche sur cet appareil (le web pour l'instant).
  connexionPossible: boolean;
  // Dernier problème de connexion ou de sauvegarde en ligne, à afficher.
  erreur: string | null;
  connecter: () => void;
  deconnecter: () => void;
  signalerErreur: (message: string) => void;
};

const Contexte = createContext<ContexteCompte | null>(null);

// Sur téléphone, la connexion Google demande une application compilée (étape 14).
const CONNEXION_POSSIBLE = Platform.OS === 'web';

// Suit la connexion Google du joueur. À placer au-dessus des autres fournisseurs.
export function CompteProvider({ children }: { children: ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);
  const [pret, setPret] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(
    () =>
      onAuthStateChanged(authentification(), (u) => {
        setUtilisateur(u ? { uid: u.uid, nom: u.displayName, email: u.email, photo: u.photoURL } : null);
        setPret(true);
      }),
    [],
  );

  const connecter = () => {
    if (!CONNEXION_POSSIBLE) {
      setErreur('La connexion Google arrivera sur téléphone avec la publication de l’application.');
      return;
    }
    setErreur(null);
    const connexion = EMULATEURS ? connexionEssai() : signInWithPopup(authentification(), new GoogleAuthProvider());
    connexion.catch((e: { code?: string }) => {
      if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return;
      setErreur(`Connexion impossible (${e.code ?? 'erreur inconnue'}).`);
    });
  };

  const deconnecter = () => {
    signOut(authentification()).catch(() => setErreur('Déconnexion impossible.'));
  };

  const signalerErreur = useCallback((message: string) => setErreur(message), []);

  return (
    <Contexte.Provider
      value={{ utilisateur, pret, connexionPossible: CONNEXION_POSSIBLE, erreur, connecter, deconnecter, signalerErreur }}
    >
      {children}
    </Contexte.Provider>
  );
}

export function useCompte(): ContexteCompte {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useCompte doit être utilisé sous <CompteProvider>.');
  }
  return contexte;
}

// Avec les émulateurs, la fenêtre Google n'existe pas : on demande un nom de compte d'essai.
async function connexionEssai() {
  const nom = window.prompt('Compte d’essai (émulateurs Firebase) :', 'lea')?.trim();
  if (!nom) return;
  const jeton = JSON.stringify({ sub: nom, email: `${nom}@essai.local`, email_verified: true, name: nom });
  await signInWithCredential(authentification(), GoogleAuthProvider.credential(jeton));
}
