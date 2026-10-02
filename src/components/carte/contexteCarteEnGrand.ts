import { createContext, useContext } from 'react';

import { InfosCarte } from './infosCarte';

// Ce qu'il faut pour montrer une carte en grand : la carte telle qu'elle est dessinée (en combat,
// avec sa vie et son attaque du moment), sa rareté et une ligne sous la carte si on veut.
export type CarteMontree = { carte: InfosCarte; rarete: string; legende?: string };

export type CarteEnGrand = { montrer: (c: CarteMontree) => void };

export const ContexteCarteEnGrand = createContext<CarteEnGrand | null>(null);

// `null` hors de CarteEnGrandProvider (tests, écrans isolés) : la carte ne s'agrandit pas.
export function useCarteEnGrand(): CarteEnGrand | null {
  return useContext(ContexteCarteEnGrand);
}
