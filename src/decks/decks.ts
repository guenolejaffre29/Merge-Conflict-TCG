// Decks du joueur, en logique pure : composition et règles de validité
// (lues dans data/regles.json).

import { Collection, nombreExemplaires } from "../collection/collection";
import { estJouable, Personnage, Regles, Sort } from "../donnees";
import { estRetiree } from "../donnees/cartesRetirees";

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

// Exemplaires d'une carte qu'on peut mettre dans un deck : ceux qu'on possède,
// dans la limite de `exemplaires_max_par_carte` (data/regles.json).
export function exemplairesPermis(
  collection: Collection,
  regles: Regles,
  idCarte: string,
): number {
  return Math.min(
    regles.exemplaires_max_par_carte,
    nombreExemplaires(collection, idCarte),
  );
}

// Ajoute un exemplaire ; le deck reste tel quel s'il en a déjà `max`.
export function ajouterCarte(
  deck: Deck,
  idCarte: string,
  max = Number.POSITIVE_INFINITY,
): Deck {
  const actuel = deck.cartes[idCarte] ?? 0;
  if (actuel >= max) return deck;
  return { ...deck, cartes: { ...deck.cartes, [idCarte]: actuel + 1 } };
}

// Sans majuscules ni accents, pour chercher une carte par son nom.
function simplifier(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// Cartes dont le nom contient la recherche (toutes si la recherche est vide).
export function chercherCartes<T extends { nom: string }>(
  cartes: T[],
  recherche: string,
): T[] {
  const cherche = simplifier(recherche);
  if (cherche === "") return cartes;
  return cartes.filter((c) => simplifier(c.nom).includes(cherche));
}

export function retirerCarte(deck: Deck, idCarte: string): Deck {
  const cartes = { ...deck.cartes };
  const restant = (cartes[idCarte] ?? 0) - 1;
  if (restant > 0) cartes[idCarte] = restant;
  else delete cartes[idCarte];
  return { ...deck, cartes };
}

// Ramène chaque carte du deck au nombre d'exemplaires permis par la collection (cartes perdues
// à la remise à zéro du 2026-10-05 ou données dans un échange).
export function garderLesCartesPossedees(
  deck: Deck,
  collection: Collection,
  regles: Regles,
): Deck {
  const cartes: Record<string, number> = {};
  for (const [idCarte, n] of Object.entries(deck.cartes)) {
    const garde = Math.min(n, exemplairesPermis(collection, regles, idCarte));
    if (garde > 0) cartes[idCarte] = garde;
  }
  return { ...deck, cartes };
}

// Raisons pour lesquelles le deck ne peut pas servir en partie ; liste vide si le deck est valide.
export function erreursDeck(
  deck: Deck,
  contexte: ContexteValidation,
): string[] {
  const { regles, personnages, sorts, collection } = contexte;
  const erreurs: string[] = [];
  const taille = tailleDeck(deck);
  if (taille !== regles.taille_deck) {
    erreurs.push(
      `Le deck doit contenir ${regles.taille_deck} cartes (il en a ${taille}).`,
    );
  }
  const parId = new Map<string, Personnage | Sort>(
    [...personnages, ...sorts].map((c) => [c.id, c]),
  );
  for (const [idCarte, nombre] of Object.entries(deck.cartes)) {
    const carte = parId.get(idCarte);
    if (!carte) {
      erreurs.push(
        `La carte « ${idCarte} » n'existe plus : retire-la du deck.`,
      );
      continue;
    }
    if (nombre > regles.exemplaires_max_par_carte) {
      erreurs.push(
        `${carte.nom} : ${nombre} exemplaires, ${regles.exemplaires_max_par_carte} au maximum.`,
      );
    }
    const possedes = nombreExemplaires(collection, idCarte);
    if (nombre > possedes) {
      erreurs.push(
        `${carte.nom} : le deck en demande ${nombre}, tu en possèdes ${possedes}.`,
      );
    }
    if ("vie" in carte && !estJouable(carte)) {
      erreurs.push(
        `${carte.nom} n'a pas encore de vie et d'attaque : elle ne peut pas entrer dans un deck.`,
      );
    }
  }
  return erreurs;
}

// Relit des decks sauvegardés ; ce qui n'a pas la bonne forme est ignoré, ainsi que les cartes
// retirées du jeu (le deck a alors des cartes en moins et doit être complété).
export function lireDecks(brut: unknown): Deck[] {
  if (!Array.isArray(brut)) return [];
  return brut.flatMap((deck): Deck[] => {
    if (typeof deck !== "object" || deck === null) return [];
    const { id, nom, cartes } = deck as Record<string, unknown>;
    if (
      typeof id !== "string" ||
      typeof nom !== "string" ||
      typeof cartes !== "object" ||
      cartes === null
    )
      return [];
    const propres: Record<string, number> = {};
    for (const [idCarte, n] of Object.entries(cartes)) {
      if (typeof n === "number" && Number.isInteger(n) && n > 0 && !estRetiree(idCarte))
        propres[idCarte] = n;
    }
    return [{ id, nom, cartes: propres }];
  });
}
