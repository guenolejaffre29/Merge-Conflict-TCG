// Textes des actions pour l'interface, du point de vue du joueur actif.

import { Action, CarteEnJeu, cartesDuPlateau, Partie } from './partie';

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
      const cout = carte?.regle?.cout ?? 1;
      const suite = cout === 1 ? '' : ` (${cout} action${cout > 1 ? 's' : ''})`;
      return action.cible ? `${quoi} sur ${nom(action.cible)}${suite}` : `${quoi}${suite}`;
    }
    case 'piocher':
      return 'Piocher une carte';
    case 'finir_tour':
      return 'Finir le tour';
  }
}
