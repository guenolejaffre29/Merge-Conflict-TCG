// Ce qu'on fait avec la carte choisie, en logique pure : le petit menu à côté d'une carte du
// plateau propose « Se déplacer », « Attaquer » et « Jouer l'effet » ; une carte de la main se
// pose (personnage) ou se joue (sort). Chaque geste a ses cibles à toucher sur le plateau.

import { Action } from '../../combat/partie';
import { ActionsRangees, rangerActions } from './cibles';

export type Geste = 'deplacer' | 'attaquer' | 'effet' | 'sort' | 'poser';

export const LIBELLES_GESTES: Record<Geste, string> = {
  deplacer: 'Se déplacer',
  attaquer: 'Attaquer',
  effet: 'Jouer l’effet',
  sort: 'Jouer le sort',
  poser: 'Poser',
};

export function gesteDe(action: Action): Geste | null {
  switch (action.type) {
    case 'avancer':
      return 'deplacer';
    case 'attaquer':
    case 'effet':
    case 'sort':
    case 'poser':
      return action.type;
    default:
      return null;
  }
}

const ORDRE: Geste[] = ['deplacer', 'attaquer', 'effet', 'sort', 'poser'];

// Gestes permis à la carte, dans l'ordre du menu.
export function gestesPossibles(actionsCarte: Action[]): Geste[] {
  const gestes = new Set(actionsCarte.map(gesteDe));
  return ORDRE.filter((g) => gestes.has(g));
}

// Actions du geste choisi, rangées par cible. Sans geste choisi, on peut directement toucher
// une place pour se déplacer ou une cible pour attaquer (leurs cibles ne se mélangent pas).
export function actionsDuGeste(actionsCarte: Action[], geste: Geste | null, visibles: Set<string>): ActionsRangees {
  const retenues = actionsCarte.filter((action) => {
    const g = gesteDe(action);
    return geste === null ? g === 'deplacer' || g === 'attaquer' : g === geste;
  });
  return rangerActions(retenues, visibles);
}
