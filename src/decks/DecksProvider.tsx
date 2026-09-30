import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { useSauvegardeEnLigne } from '../enLigne/useSauvegardeEnLigne';
import { Deck } from './decks';
import { chargerDecks, lireSauvegardeDecks, SauvegardeDecks, sauvegarderDecks } from './stockage';

type ContexteDecks = {
  decks: Deck[];
  // Deck choisi pour les prochaines parties (null si aucun).
  choisi: string | null;
  charge: boolean;
  enregistrer: (deck: Deck) => void;
  supprimer: (idDeck: string) => void;
  choisir: (idDeck: string | null) => void;
};

const Contexte = createContext<ContexteDecks | null>(null);

// Partage les decks entre les écrans et les sauvegarde à chaque changement.
export function DecksProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<SauvegardeDecks>({ decks: [], choisi: null });
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    chargerDecks()
      .then(setEtat)
      .catch(() => {})
      .finally(() => setCharge(true));
  }, []);

  useEffect(() => {
    if (charge) sauvegarderDecks(etat).catch(() => {});
  }, [etat, charge]);

  useSauvegardeEnLigne({ nom: 'decks', valeur: etat, charge, lire: lireSauvegardeDecks, remplacer: setEtat });

  const enregistrer = (deck: Deck) =>
    setEtat((actuel) => ({
      ...actuel,
      decks: actuel.decks.some((d) => d.id === deck.id)
        ? actuel.decks.map((d) => (d.id === deck.id ? deck : d))
        : [...actuel.decks, deck],
    }));

  const supprimer = (idDeck: string) =>
    setEtat((actuel) => ({
      decks: actuel.decks.filter((d) => d.id !== idDeck),
      choisi: actuel.choisi === idDeck ? null : actuel.choisi,
    }));

  const choisir = (idDeck: string | null) => setEtat((actuel) => ({ ...actuel, choisi: idDeck }));

  return (
    <Contexte.Provider value={{ ...etat, charge, enregistrer, supprimer, choisir }}>{children}</Contexte.Provider>
  );
}

export function useDecks(): ContexteDecks {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useDecks doit être utilisé sous <DecksProvider>.');
  }
  return contexte;
}
