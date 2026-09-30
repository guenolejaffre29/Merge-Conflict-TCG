// Decks du joueur, en logique pure : composition et règles de validité
// (lues dans data/regles.json).

import { Collection, nombreExemplaires } from '../collection/collection';
import { estJouable, Personnage, Regles, Sort } from '../donnees';

export type Deck = {
  id: string;
  nom: string;
  // Clé : identifiant de la carte ; valeur : nombre d'exemplaires dans le deck.
  cartes: Record<string, number>;
};

export type ContexteValidation = {
  regles: Regles;
  personnages: Personnage[];
  sorts: Sort[];
  collection: Collection;
};

export function tailleDeck(deck: Deck): number {
  return Object.values(deck.cartes).reduce((somme, n) => somme + n, 0);
}

export function ajouterCarte(deck: Deck, idCarte: string): Deck {
  return { ...deck, cartes: { ...deck.cartes, [idCarte]: (deck.cartes[idCarte] ?? 0) + 1 } };
}

export function retirerCarte(deck: Deck, idCarte: string): Deck {
  const cartes = { ...deck.cartes };
  const restant = (cartes[idCarte] ?? 0) - 1;
  if (restant > 0) cartes[idCarte] = restant;
  else delete cartes[idCarte];
  return { ...deck, cartes };
}

// Raisons pour lesquelles le deck ne peut pas servir en partie ; liste vide si le deck est valide.
export function erreursDeck(deck: Deck, contexte: ContexteValidation): string[] {
  const { regles, personnages, sorts, collection } = contexte;
  const erreurs: string[] = [];
  const taille = tailleDeck(deck);
  if (taille !== regles.taille_deck) {
    erreurs.push(`Le deck doit contenir ${regles.taille_deck} cartes (il en a ${taille}).`);
  }
  const parId = new Map<string, Personnage | Sort>([...personnages, ...sorts].map((c) => [c.id, c]));
  for (const [idCarte, nombre] of Object.entries(deck.cartes)) {
    const carte = parId.get(idCarte);
    if (!carte) {
      erreurs.push(`La carte « ${idCarte} » n'existe plus : retire-la du deck.`);
      continue;
    }
    if (nombre > regles.exemplaires_max_par_carte) {
      erreurs.push(`${carte.nom} : ${nombre} exemplaires, ${regles.exemplaires_max_par_carte} au maximum.`);
    }
    const possedes = nombreExemplaires(collection, idCarte);
    if (nombre > possedes) {
      erreurs.push(`${carte.nom} : le deck en demande ${nombre}, tu en possèdes ${possedes}.`);
    }
    if ('vie' in carte && !estJouable(carte)) {
      erreurs.push(`${carte.nom} n'a pas encore de vie et d'attaque : elle ne peut pas entrer dans un deck.`);
    }
  }
  return erreurs;
}

// Relit des decks sauvegardés ; ce qui n'a pas la bonne forme est ignoré.
export function lireDecks(brut: unknown): Deck[] {
  if (!Array.isArray(brut)) return [];
  return brut.flatMap((deck): Deck[] => {
    if (typeof deck !== 'object' || deck === null) return [];
    const { id, nom, cartes } = deck as Record<string, unknown>;
    if (typeof id !== 'string' || typeof nom !== 'string' || typeof cartes !== 'object' || cartes === null) return [];
    const propres: Record<string, number> = {};
    for (const [idCarte, n] of Object.entries(cartes)) {
      if (typeof n === 'number' && Number.isInteger(n) && n > 0) propres[idCarte] = n;
    }
    return [{ id, nom, cartes: propres }];
  });
}
