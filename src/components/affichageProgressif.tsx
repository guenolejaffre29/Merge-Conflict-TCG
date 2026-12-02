// Affichage progressif d'une longue grille de cartes (Collection, éditeur de deck) : les premières
// cartes tout de suite, les suivantes par paquets, une image après l'autre. Chaque carte est lourde
// à dessiner (dégradés, reflets, SVG) : les 60 d'un coup bloquaient l'onglet plus d'une seconde sur
// PC, bien plus sur téléphone. L'écran s'affiche maintenant dès le premier paquet.

import { ReactNode, useEffect, useState } from 'react';

export const PREMIER_PAQUET = 12;
export const PAQUET_SUIVANT = 9;

// Nombre de cartes à dessiner à l'image suivante.
export function paquetSuivant(affichees: number, total: number, paquet = PAQUET_SUIVANT): number {
  return Math.min(total, affichees + paquet);
}

// Nombre de cartes à dessiner maintenant. `cle` change avec le filtre ou la recherche : on repart
// alors du premier paquet, pour que le nouveau choix s'affiche aussi vite. `actif` à false (onglet
// préchargé mais pas encore ouvert) : on reste au premier paquet, la suite vient à l'ouverture.
export function useAffichageProgressif(total: number, cle: string, actif = true): number {
  const [etat, setEtat] = useState({ cle, affichees: PREMIER_PAQUET });
  const affichees = Math.min(total, etat.cle === cle ? etat.affichees : PREMIER_PAQUET);
  useEffect(() => {
    if (affichees >= total || !actif) return;
    const image = requestAnimationFrame(() => setEtat({ cle, affichees: paquetSuivant(affichees, total) }));
    return () => cancelAnimationFrame(image);
  }, [affichees, total, cle, actif]);
  return affichees;
}

// Même chose pour un écran où le crochet ne peut pas se placer en tête (retour anticipé) :
// dessine `rendu` pour les éléments, par paquets.
export function ParPaquets<T>({ elements, cle, rendu }: { elements: T[]; cle: string; rendu: (e: T) => ReactNode }) {
  const affichees = useAffichageProgressif(elements.length, cle);
  return <>{elements.slice(0, affichees).map(rendu)}</>;
}
