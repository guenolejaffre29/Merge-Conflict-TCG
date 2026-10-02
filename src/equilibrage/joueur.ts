// Joueur ordinateur de l'outil d'équilibrage : celui de src/ordinateur/, qui regarde en plus
// ce que change un effet ou un sort avant de le jouer (un coup d'avance). Sans ça, les effets
// sont joués au hasard de l'ordre des cartes, et leur force ne se voit pas dans les chiffres.

import { Action, actionsPossibles, CarteEnJeu, jouer, joueurQuiJoue, Partie } from '../combat/partie';
import { score } from '../ordinateur/ordinateur';

// Valeur d'une carte posée : sa vie, son attaque, et un peu pour son effet pas encore utilisé.
function valeurCarte(carte: CarteEnJeu): number {
  return carte.vie + 1.5 * carte.attaque + (carte.regle && !carte.effetUtilise ? 1 : 0);
}

// Poids de l'estimation d'une position : un point de moyenne, une action, et le gain qu'un effet
// doit apporter (en plus de l'action qu'il coûte) pour être joué.
export type Poids = { moyenne: number; action: number; seuil: number };
// Réglés en faisant jouer des ordinateurs aux poids différents les uns contre les autres : la moyenne
// compte peu tant que le plateau tient (avec 4, l’ordinateur perd 64 % de ses parties contre 1).
export const POIDS: Poids = { moyenne: 1, action: 1.5, seuil: 1.5 };

// Estimation de la position du joueur `indice` : plus c'est haut, mieux il est placé.
export function evaluer(partie: Partie, indice: 0 | 1, poids: Poids = POIDS): number {
  if (partie.vainqueur !== null) return partie.vainqueur === indice ? 10000 : -10000;
  const autre = indice === 0 ? 1 : 0;
  const camp = (i: 0 | 1) => {
    const joueur = partie.joueurs[i];
    const classe = joueur.salleDeClasse.reduce((total, c) => total + (c ? 1.2 * valeurCarte(c) : 0), 0);
    const profs = joueur.salleDesProfs.reduce((total, c) => total + valeurCarte(c), 0);
    return (
      poids.moyenne * joueur.moyenne +
      classe +
      profs +
      0.8 * joueur.main.length +
      poids.action * joueur.actionsProchainTour -
      (joueur.passeProchainTour ? 5 : 0) +
      (partie.actif === i ? poids.action * partie.actionsRestantes : 0)
    );
  };
  return camp(indice) - camp(autre);
}

// Partie après l'action, en laissant passer une éventuelle réaction de l'adversaire.
function apres(partie: Partie, action: Action): Partie | null {
  const resultat = jouer(partie, action);
  if (!resultat.ok) return null;
  let suite = resultat.partie;
  if (suite.reaction && action.type !== 'reagir' && action.type !== 'laisser_passer') {
    const passe = jouer(suite, { type: 'laisser_passer' });
    if (passe.ok) suite = passe.partie;
  }
  return suite;
}

const REFLECHIES = new Set<Action['type']>(['effet', 'sort', 'reagir', 'laisser_passer']);

// Ce que vaut une action pour celui qui la joue, d'après la position qu'elle laisse.
function gain(partie: Partie, action: Action, poids: Poids): number {
  const indice = joueurQuiJoue(partie);
  const suite = apres(partie, action);
  return suite ? evaluer(suite, indice, poids) - evaluer(partie, indice, poids) : -Infinity;
}

// Comme choisirAction, mais un effet, un sort ou une réaction n'est joué que s'il rapporte
// plus qu'une action ordinaire ; il passe alors avant les poses et après les attaques. Sinon,
// il ne se joue qu'à la place de « finir le tour ».
export function choisirActionReflechie(partie: Partie, poids: Poids = POIDS): Action | null {
  const actions = actionsPossibles(partie);
  if (actions.length === 0) return null;
  let meilleure = actions[0];
  let meilleurScore = -Infinity;
  for (const action of actions) {
    let s: number;
    if (partie.reaction) s = gain(partie, action, poids);
    else if (REFLECHIES.has(action.type)) {
      const g = gain(partie, action, poids);
      // Un effet qui ne vaut pas une action se joue quand même s'il ne reste rien de mieux à faire.
      s = g > poids.seuil ? 300 + 10 * g : g + poids.action > 0 ? 0.5 : -Infinity;
    } else s = score(partie, action);
    if (s > meilleurScore) [meilleure, meilleurScore] = [action, s];
  }
  return meilleure;
}
