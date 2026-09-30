// Construit directement une partie dans un état donné, pour les tests du moteur et des effets.
// Le joueur 1 (indice 0) est le joueur actif ; chaque carte reçoit l'uid « idCarte-n ».

import type { Regles } from '../donnees';
import { CarteEnJeu, CatalogueCartes, creerCarte, Joueur, Partie } from './partie';

export type CotePlateau = {
  main?: string[];
  profs?: string[];
  classe?: (string | null)[];
  pioche?: string[];
  licenciement?: string[];
  moyenne?: number;
};

export function construirePlateau(
  catalogue: CatalogueCartes,
  regles: Regles,
  soi: CotePlateau,
  adverse: CotePlateau = {},
): Partie {
  let compteur = 0;
  const carte = (idCarte: string): CarteEnJeu => creerCarte(idCarte, catalogue, `${idCarte}-${compteur++}`);
  const joueur = (cote: CotePlateau): Joueur => ({
    moyenne: cote.moyenne ?? regles.moyenne_depart,
    main: (cote.main ?? []).map(carte),
    salleDesProfs: (cote.profs ?? []).map(carte),
    salleDeClasse: Array.from({ length: regles.places_salle_de_classe }, (_, i) =>
      cote.classe?.[i] ? carte(cote.classe[i]!) : null,
    ),
    pioche: (cote.pioche ?? []).map(carte),
    licenciement: (cote.licenciement ?? []).map(carte),
    premierePoseGratuite: false,
    actionsProchainTour: 0,
    passeProchainTour: false,
    etats: [],
  });
  return {
    regles,
    joueurs: [joueur(soi), joueur(adverse)],
    actif: 0,
    tour: 1,
    actionsRestantes: regles.actions_par_tour,
    vainqueur: null,
    reaction: null,
    hasard: 1,
    copies: 0,
    journal: [],
  };
}
