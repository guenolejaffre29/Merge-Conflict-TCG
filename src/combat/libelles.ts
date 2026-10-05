// Textes des actions pour l'interface, du point de vue du joueur actif.

import type { RegleEffet } from '../donnees';
import { Action, CarteEnJeu, cartesDuPlateau, Partie, payeAuCafe } from './partie';

const signe = (valeur: number) => `${valeur > 0 ? '+' : ''}${valeur}`;

// Description courte d'un effet, pour les options d'un effet « choix » (Barème révisé).
export function decrireEffet(regle: RegleEffet): string {
  switch (regle.type) {
    case 'moyenne':
      return `${signe(regle.valeur)} de moyenne${regle.joueur === 'adverse' ? ' adverse' : ''}`;
    case 'actions': {
      const pluriel = Math.abs(regle.valeur) > 1 ? 's' : '';
      if (regle.joueur === 'soi') {
        return `${signe(regle.valeur)} action${pluriel} ${regle.quand === 'maintenant' ? 'ce tour-ci' : 'au prochain tour'}`;
      }
      return `${signe(regle.valeur)} action${pluriel} à l'adversaire au prochain tour`;
    }
    case 'rapprocher_moyenne':
      return `Rapprocher de ${regle.valeur} ${regle.joueur === 'adverse' ? 'la moyenne adverse' : 'ta moyenne'}`;
    case 'piocher':
      return `Piocher ${regle.nombre} carte${regle.nombre > 1 ? 's' : ''}`;
    default:
      return regle.type;
  }
}

// Retrouve une carte de la partie (main, plateau ou licenciement) par son uid.
export function carteParUid(partie: Partie, uid: string): CarteEnJeu | undefined {
  for (const joueur of partie.joueurs) {
    const carte = [...joueur.main, ...cartesDuPlateau(joueur), ...joueur.licenciement].find((c) => c.uid === uid);
    if (carte) return carte;
  }
  return undefined;
}

// Carte que l'action met en jeu (celle qu'on touche pour la choisir), ou null.
export function carteDeLAction(action: Action): string | null {
  return 'carte' in action ? action.carte : null;
}

export function libelleAction(partie: Partie, action: Action): string {
  const nom = (uid: string | undefined) => (uid ? (carteParUid(partie, uid)?.nom ?? 'carte inconnue') : 'carte inconnue');
  const joueur = partie.joueurs[partie.actif];
  switch (action.type) {
    case 'poser':
      return joueur.premierePoseGratuite ? 'Poser en salle des profs (gratuit)' : 'Poser en salle des profs';
    case 'avancer':
      return `Envoyer en salle de classe, place ${action.place + 1}`;
    case 'attaquer':
      return action.cible === 'moyenne' ? 'Attaquer la moyenne adverse' : `Attaquer ${nom(action.cible)}`;
    case 'effet':
    case 'sort': {
      const carte = carteParUid(partie, action.carte);
      const quoi = action.type === 'sort' ? 'Jouer le sort' : `Effet « ${carte?.nomEffet ?? 'effet inconnu'} »`;
      const regle = carte?.regle;
      const cout = regle?.cout ?? 1;
      const auCafe = action.type === 'effet' && payeAuCafe(partie, joueur, carte);
      // Le coût est toujours affiché : un café paie l'effet d'un prof à la place d'une action.
      const suite = auCafe
        ? ' (☕ 1 café au lieu d’1 action)'
        : cout === 0
          ? ' (gratuit)'
          : ` (${cout} action${cout > 1 ? 's' : ''})`;
      if (regle?.type === 'choix' && action.option !== undefined) {
        return `${quoi} : ${decrireEffet(regle.options[action.option])}${suite}`;
      }
      return action.cible ? `${quoi} sur ${nom(action.cible)}${suite}` : `${quoi}${suite}`;
    }
    case 'reagir': {
      const carte = carteParUid(partie, action.carte);
      return carte?.genre === 'sort' ? `Réagir avec le sort ${carte.nom}` : `Réagir avec ${nom(action.carte)} : « ${carte?.nomEffet ?? ''} »`;
    }
    case 'laisser_passer':
      return 'Laisser passer';
    case 'piocher':
      return 'Piocher une carte';
    case 'finir_tour':
      return 'Finir le tour';
  }
}
