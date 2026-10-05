import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { useSauvegardeEnLigne } from '../enLigne/useSauvegardeEnLigne';
import { ajouterCartes, CarteObtenue, Collection, COLLECTION_VIDE, lireCollectionSauvegardee } from './collection';
import { marquer } from './remiseAZero';
import { chargerCollection, sauvegarderCollection } from './stockage';

type ContexteCollection = {
  collection: Collection;
  // Faux tant que la collection sauvegardée n'est pas relue.
  chargee: boolean;
  // Vrai quand la collection est aussi à jour avec la copie en ligne (joueur connecté) :
  // les échanges attendent ce moment pour la modifier.
  aJour: boolean;
  ajouter: (cartes: CarteObtenue[]) => void;
  // Change la collection d'après la dernière version ; `changement` renvoie null pour ne rien faire.
  modifier: (changement: (actuelle: Collection) => Collection | null) => void;
};

const Contexte = createContext<ContexteCollection | null>(null);

// Partage la collection entre les onglets et la sauvegarde à chaque changement.
export function CollectionProvider({ children }: { children: ReactNode }) {
  const [collection, setCollection] = useState<Collection>(COLLECTION_VIDE);
  const [chargee, setChargee] = useState(false);

  useEffect(() => {
    chargerCollection()
      .then((sauvegardee) => setCollection((actuelle) => ajouterCollection(sauvegardee, actuelle)))
      .catch(() => {})
      .finally(() => setChargee(true));
  }, []);

  useEffect(() => {
    if (chargee) sauvegarderCollection(collection).catch(() => {});
  }, [collection, chargee]);

  // En ligne, la collection porte la marque de la remise à zéro, comme sur l'appareil.
  const sauvegarde = useMemo(() => marquer(collection), [collection]);
  const aJour = useSauvegardeEnLigne({
    nom: 'collection',
    valeur: sauvegarde,
    charge: chargee,
    lire: (brut) => marquer(lireCollectionSauvegardee(brut)),
    remplacer: (relue) => setCollection(relue.valeur),
  });

  const ajouter = useCallback((cartes: CarteObtenue[]) => {
    setCollection((actuelle) => ajouterCartes(actuelle, cartes));
  }, []);

  const modifier = useCallback((changement: (actuelle: Collection) => Collection | null) => {
    setCollection((actuelle) => changement(actuelle) ?? actuelle);
  }, []);

  return <Contexte.Provider value={{ collection, chargee, aJour, ajouter, modifier }}>{children}</Contexte.Provider>;
}

export function useCollection(): ContexteCollection {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('useCollection doit être utilisé sous <CollectionProvider>.');
  }
  return contexte;
}

// Cartes obtenues avant la fin du chargement : on les ajoute à la sauvegarde
// plutôt que de les perdre.
function ajouterCollection(base: Collection, enPlus: Collection): Collection {
  const cartes: CarteObtenue[] = Object.entries(enPlus).flatMap(([id, exemplaires]) =>
    Object.entries(exemplaires).flatMap(([rarete, n]) => Array(n).fill({ carte: { id }, rarete })),
  );
  return ajouterCartes(base, cartes);
}
