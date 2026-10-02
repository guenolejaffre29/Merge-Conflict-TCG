// Outil d'équilibrage (étape 16 du livre) : l'ordinateur joue contre lui-même des milliers de
// parties avec des decks tirés au hasard, et on compte ce que chaque carte change au résultat.
// Logique pure : la commande `npm run equilibrage` (outils/equilibrage.ts) l'appelle.

import { aleatoireAvecGraine } from '../boosters/tirage';
import { Action, Aleatoire, CatalogueCartes, creerPartie, jouer, joueurQuiJoue, Partie } from '../combat/partie';
import { catalogueDePartie, deckAuHasard } from '../combat/preparation';
import type { Regles } from '../donnees';
import { choisirActionReflechie } from './joueur';

export type Choisir = (partie: Partie) => Action | null;

export type ResultatPartie = {
  vainqueur: 0 | 1 | null;
  // Joueur qui a joué en premier.
  premier: 0 | 1;
  // Nombre de tours joués (les deux joueurs comptent chacun leurs tours).
  tours: number;
  decks: [string[], string[]];
  // Cartes posées ou lancées par chaque joueur (identifiants de carte, sans doublon).
  jouees: [string[], string[]];
  // Cartes dont chaque joueur a utilisé l'effet (sorts compris).
  effets: [string[], string[]];
};

// Carte (identifiant du catalogue) visée par une action du joueur qui la joue.
function carteDeLAction(partie: Partie, action: Action): string | null {
  if (!('carte' in action)) return null;
  for (const joueur of partie.joueurs) {
    for (const carte of [...joueur.main, ...joueur.salleDesProfs, ...joueur.salleDeClasse]) {
      if (carte?.uid === action.carte) return carte.idCarte;
    }
  }
  return null;
}

// Joue une partie entière, l'ordinateur tenant les deux camps. Une partie qui dépasse
// `actionsMax` actions est déclarée nulle.
export function jouerPartie(options: {
  decks: [string[], string[]];
  catalogue: CatalogueCartes;
  regles: Regles;
  aleatoire: Aleatoire;
  choisir?: Choisir;
  actionsMax?: number;
}): ResultatPartie {
  const { decks, catalogue, regles, aleatoire, choisir = choisirActionReflechie, actionsMax = 600 } = options;
  let partie = creerPartie({ decks, catalogue, regles, aleatoire });
  const premier = partie.actif;
  const jouees: [Set<string>, Set<string>] = [new Set(), new Set()];
  const effets: [Set<string>, Set<string>] = [new Set(), new Set()];
  let actionsDuTour = 0;
  for (let n = 0; n < actionsMax && partie.vainqueur === null; n++) {
    const joueur = joueurQuiJoue(partie);
    // Garde-fou, comme jouerTourOrdinateur : un tour ne s'éternise pas.
    const action =
      actionsDuTour >= regles.actions_par_tour + 4 && !partie.reaction ? ({ type: 'finir_tour' } as Action) : choisir(partie);
    if (action === null) break;
    const idCarte = carteDeLAction(partie, action);
    const resultat = jouer(partie, action);
    if (!resultat.ok) throw new Error(`Action refusée pendant la simulation : ${resultat.erreur}`);
    if (idCarte && (action.type === 'poser' || action.type === 'sort')) jouees[joueur].add(idCarte);
    if (idCarte && (action.type === 'effet' || action.type === 'sort' || action.type === 'reagir')) effets[joueur].add(idCarte);
    actionsDuTour = action.type === 'finir_tour' ? 0 : partie.reaction ? actionsDuTour : actionsDuTour + 1;
    // Le journal n'est pas lu ici, et chaque action le recopie : on le vide pour aller plus vite.
    partie = { ...resultat.partie, journal: [] };
  }
  return {
    vainqueur: partie.vainqueur,
    premier,
    tours: partie.tour,
    decks,
    jouees: [[...jouees[0]], [...jouees[1]]],
    effets: [[...effets[0]], [...effets[1]]],
  };
}

export type CompteCarte = {
  id: string;
  nom: string;
  genre: 'personnage' | 'sort';
  vie: number | null;
  attaque: number | null;
  // Decks qui contiennent la carte, et combien ont gagné.
  decks: number;
  victoiresDeck: number;
  // Parties où la carte a été posée ou lancée, et combien ont été gagnées.
  jouee: number;
  victoiresJouee: number;
  // Parties où son effet a servi.
  effetUtilise: number;
};

export type Bilan = {
  parties: number;
  nulles: number;
  victoiresPremier: number;
  toursMoyens: number;
  cartes: CompteCarte[];
};

// Fait jouer `parties` parties avec des decks tirés au hasard parmi toutes les cartes jouables.
// Les personnages sans vie ni attaque prennent les valeurs d'essai (partie_essai).
export function simuler(options: {
  catalogue: CatalogueCartes;
  regles: Regles;
  parties: number;
  graine?: number;
  choisir?: Choisir;
}): Bilan {
  const { regles, parties, graine = 1, choisir } = options;
  const catalogue = catalogueDePartie(options.catalogue, regles);
  const aleatoire = aleatoireAvecGraine(graine);
  const comptes = new Map<string, CompteCarte>();
  for (const p of catalogue.personnages) {
    comptes.set(p.id, { id: p.id, nom: p.nom, genre: 'personnage', vie: p.vie, attaque: p.attaque, decks: 0, victoiresDeck: 0, jouee: 0, victoiresJouee: 0, effetUtilise: 0 });
  }
  for (const s of catalogue.sorts.filter((s) => s.regle)) {
    comptes.set(s.id, { id: s.id, nom: s.nom, genre: 'sort', vie: null, attaque: null, decks: 0, victoiresDeck: 0, jouee: 0, victoiresJouee: 0, effetUtilise: 0 });
  }
  let nulles = 0;
  let victoiresPremier = 0;
  let tours = 0;
  for (let i = 0; i < parties; i++) {
    const decks: [string[], string[]] = [deckAuHasard(catalogue, regles, aleatoire), deckAuHasard(catalogue, regles, aleatoire)];
    const r = jouerPartie({ decks, catalogue, regles, aleatoire, choisir });
    tours += r.tours;
    if (r.vainqueur === null) {
      nulles++;
      continue;
    }
    if (r.vainqueur === r.premier) victoiresPremier++;
    for (const j of [0, 1] as const) {
      const gagne = r.vainqueur === j ? 1 : 0;
      for (const id of new Set(decks[j])) {
        const c = comptes.get(id)!;
        c.decks++;
        c.victoiresDeck += gagne;
      }
      for (const id of r.jouees[j]) {
        const c = comptes.get(id)!;
        c.jouee++;
        c.victoiresJouee += gagne;
      }
      for (const id of r.effets[j]) comptes.get(id)!.effetUtilise++;
    }
  }
  return { parties, nulles, victoiresPremier, toursMoyens: parties ? tours / parties : 0, cartes: [...comptes.values()] };
}

// Taux de victoire des decks qui contiennent la carte (entre 0 et 1).
export function tauxDeck(c: CompteCarte): number {
  return c.decks ? c.victoiresDeck / c.decks : 0;
}

export function tauxJouee(c: CompteCarte): number {
  return c.jouee ? c.victoiresJouee / c.jouee : 0;
}

// Additionne les bilans de plusieurs simulations faites avec les mêmes cartes (en parallèle).
export function fusionner(bilans: Bilan[]): Bilan {
  const parties = bilans.reduce((t, b) => t + b.parties, 0);
  const cartes = new Map<string, CompteCarte>();
  for (const bilan of bilans) {
    for (const c of bilan.cartes) {
      const total = cartes.get(c.id);
      if (!total) cartes.set(c.id, { ...c });
      else {
        total.decks += c.decks;
        total.victoiresDeck += c.victoiresDeck;
        total.jouee += c.jouee;
        total.victoiresJouee += c.victoiresJouee;
        total.effetUtilise += c.effetUtilise;
      }
    }
  }
  return {
    parties,
    nulles: bilans.reduce((t, b) => t + b.nulles, 0),
    victoiresPremier: bilans.reduce((t, b) => t + b.victoiresPremier, 0),
    toursMoyens: parties ? bilans.reduce((t, b) => t + b.toursMoyens * b.parties, 0) / parties : 0,
    cartes: [...cartes.values()],
  };
}
