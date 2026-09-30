// Choix des cibles en touchant les cartes : range les actions permises d'une carte
// selon ce qu'il faut toucher pour les jouer (une carte, la moyenne adverse ou une place libre).

import { Action } from '../../combat/partie';

export const CLE_MOYENNE = 'moyenne';

export function clePlace(place: number): string {
  return `place:${place}`;
}

// Ce qu'on touche pour jouer l'action, ou null si elle n'a pas de cible.
export function cleCible(action: Action): string | null {
  switch (action.type) {
    case 'attaquer':
      return action.cible === 'moyenne' ? CLE_MOYENNE : action.cible;
    case 'avancer':
      return clePlace(action.place);
    case 'effet':
    case 'sort':
      return action.cible ?? null;
    default:
      return null;
  }
}

export type ActionsRangees = {
  // Actions à jouer en touchant leur cible, rangées par cible.
  parCible: Map<string, Action[]>;
  // Actions sans cible, ou dont la cible n'est pas affichée : elles restent en boutons.
  enBoutons: Action[];
};

// `visibles` : uid des cartes affichées à l'écran (plateau des deux joueurs et main du joueur).
export function rangerActions(actions: Action[], visibles: Set<string>): ActionsRangees {
  const parCible = new Map<string, Action[]>();
  const enBoutons: Action[] = [];
  for (const action of actions) {
    const cle = cleCible(action);
    const touchable = cle !== null && (cle === CLE_MOYENNE || cle.startsWith('place:') || visibles.has(cle));
    if (cle !== null && touchable) {
      parCible.set(cle, [...(parCible.get(cle) ?? []), action]);
    } else {
      enBoutons.push(action);
    }
  }
  return { parCible, enBoutons };
}
