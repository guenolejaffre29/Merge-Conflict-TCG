// Préparation d'une partie, en logique pure : catalogue de cartes jouables et decks.

import type { Personnage, Regles } from '../donnees';
import type { Deck } from '../decks/decks';
import { Aleatoire, CatalogueCartes, melanger } from './partie';

// Catalogue où les personnages sans vie ni attaque prennent les valeurs d'essai de
// data/regles.json ("partie_essai"). Les valeurs saisies par le propriétaire sont gardées.
export function catalogueDePartie(catalogue: CatalogueCartes, regles: Regles): CatalogueCartes {
  const { vie, attaque } = regles.partie_essai;
  return {
    ...catalogue,
    personnages: catalogue.personnages.map(
      (p): Personnage => ({ ...p, vie: p.vie ?? vie, attaque: p.attaque ?? attaque }),
    ),
  };
}

// Personnages qui jouent avec les valeurs d'essai.
export function personnagesEnEssai(catalogue: CatalogueCartes): Personnage[] {
  return catalogue.personnages.filter((p) => p.vie === null || p.attaque === null);
}

// Liste des cartes d'un deck, un identifiant par exemplaire.
export function cartesDuDeck(deck: Deck): string[] {
  return Object.entries(deck.cartes).flatMap(([idCarte, nombre]) => Array.from({ length: nombre }, () => idCarte));
}

// Deck de test tiré au hasard : tous les personnages ayant une vie et une attaque et tous
// les sorts programmés, au plus `exemplaires_max_par_carte` exemplaires de chacun.
export function deckAuHasard(catalogue: CatalogueCartes, regles: Regles, aleatoire: Aleatoire): string[] {
  const cartes = [
    ...catalogue.personnages.filter((p) => p.vie !== null && p.attaque !== null).map((p) => p.id),
    ...catalogue.sorts.filter((s) => s.regle).map((s) => s.id),
  ];
  const exemplaires = cartes.flatMap((id) => Array.from({ length: regles.exemplaires_max_par_carte }, () => id));
  if (exemplaires.length < regles.taille_deck) {
    throw new Error(`Pas assez de cartes jouables pour un deck de ${regles.taille_deck} cartes.`);
  }
  return melanger(exemplaires, aleatoire).slice(0, regles.taille_deck);
}
