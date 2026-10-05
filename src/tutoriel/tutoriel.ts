// Première partie guidée, en logique pure : partie préparée d'après data/tutoriel.json (decks
// dans l'ordre, vie et attaque propres à la partie guidée) et actions attendues à chaque étape.

import { aleatoireAvecGraine } from '../boosters/tirage';
import { carteParUid } from '../combat/libelles';
import { Action, actionsPossibles, CatalogueCartes, creerPartie, jouer, joueurQuiJoue, Partie, reglesDeBase } from '../combat/partie';
import type { ActionTutoriel, Regles, Tutoriel } from '../donnees';

// Catalogue de la partie guidée : ses propres vie et attaque, pour que son déroulé ne change pas
// quand on équilibre les cartes. `catalogue` : cartes de partie (catalogueDePartie).
export function catalogueDuTutoriel(tutoriel: Tutoriel, catalogue: CatalogueCartes): CatalogueCartes {
  return {
    ...catalogue,
    personnages: catalogue.personnages.map((p) => (tutoriel.stats[p.id] ? { ...p, ...tutoriel.stats[p.id] } : p)),
  };
}

// Numéro d'une carte dans son deck (uid « j0-3 » : 4e carte du deck du joueur 1).
const rangDansLeDeck = (uid: string) => Number(uid.split('-')[1]);

// Partie guidée : le joueur commence, chaque deck se pioche dans l'ordre du fichier.
export function partieDuTutoriel(tutoriel: Tutoriel, catalogue: CatalogueCartes, reglesDuJeu: Regles): Partie {
  // Sans partiels, calendrier, café… : le déroulé écrit ne doit pas changer.
  const regles = reglesDeBase(reglesDuJeu);
  const partie = creerPartie({
    decks: [tutoriel.deck_joueur, tutoriel.deck_ordinateur],
    catalogue: catalogueDuTutoriel(tutoriel, catalogue),
    regles,
    aleatoire: aleatoireAvecGraine(1),
  });
  const joueurs = partie.joueurs.map((joueur, indice) => {
    const cartes = [...joueur.main, ...joueur.pioche].sort((a, b) => rangDansLeDeck(a.uid) - rangDansLeDeck(b.uid));
    return {
      ...joueur,
      moyenne: indice === 1 && tutoriel.moyenne_ordinateur !== null ? tutoriel.moyenne_ordinateur : joueur.moyenne,
      main: cartes.slice(0, regles.main_depart),
      pioche: cartes.slice(regles.main_depart),
    };
  }) as Partie['joueurs'];
  return { ...partie, joueurs, actif: 0, journal: ['Partie guidée : tu commences.'] };
}

// Vrai si `action` est celle qu'attend l'étape (cartes comparées par leur identifiant).
export function correspond(partie: Partie, action: Action, attendue: ActionTutoriel): boolean {
  if (action.type !== attendue.type) return false;
  if (attendue.carte !== undefined) {
    if (!('carte' in action) || carteParUid(partie, action.carte)?.idCarte !== attendue.carte) return false;
  }
  if (attendue.cible !== undefined) {
    const cible = 'cible' in action ? action.cible : undefined;
    const idCible = cible === 'moyenne' ? 'moyenne' : cible ? carteParUid(partie, cible)?.idCarte : undefined;
    if (idCible !== attendue.cible) return false;
  }
  if (attendue.place !== undefined && (!('place' in action) || action.place !== attendue.place)) return false;
  if (attendue.option !== undefined && (!('option' in action) || action.option !== attendue.option)) return false;
  return true;
}

// Actions permises qui conviennent à l'étape (le joueur ne peut faire que celles-là).
export function actionsDeLEtape(partie: Partie, attendue: ActionTutoriel): Action[] {
  return actionsPossibles(partie).filter((action) => correspond(partie, action, attendue));
}

// Première action permise qui convient (celle que joue l'ordinateur), ou null.
export function actionAttendue(partie: Partie, attendue: ActionTutoriel): Action | null {
  return actionsDeLEtape(partie, attendue)[0] ?? null;
}

// Joue toute la partie guidée et dit ce qui coince, ou null si elle va jusqu'à la victoire du
// joueur. Sert au test et à l'écran : des cartes modifiées en ligne peuvent casser le déroulé.
export function erreurDuTutoriel(tutoriel: Tutoriel, catalogue: CatalogueCartes, regles: Regles): string | null {
  if (tutoriel.etapes.length === 0) return 'Pas de partie guidée.';
  let partie: Partie;
  try {
    partie = partieDuTutoriel(tutoriel, catalogue, regles);
  } catch (e) {
    return (e as Error).message;
  }
  for (const [index, etape] of tutoriel.etapes.entries()) {
    if (etape.genre === 'explication') continue;
    const joueur = etape.genre === 'joueur' ? 0 : 1;
    const attendues = etape.genre === 'joueur' ? [etape.action] : etape.actions;
    for (const attendue of attendues) {
      const ou = `Étape n°${index + 1} (${attendue.type}${attendue.carte ? ` ${attendue.carte}` : ''})`;
      if (partie.vainqueur !== null) return `${ou} : la partie est déjà finie.`;
      if (joueurQuiJoue(partie) !== joueur) return `${ou} : ce n'est pas à ${joueur === 0 ? 'toi' : "l'ordinateur"} de jouer.`;
      const action = actionAttendue(partie, attendue);
      const resultat = action ? jouer(partie, action) : null;
      if (!resultat?.ok) return `${ou} : cette action n'est pas permise à ce moment.`;
      partie = resultat.partie;
    }
  }
  return partie.vainqueur === 0 ? null : 'La partie guidée ne finit pas par ta victoire.';
}
