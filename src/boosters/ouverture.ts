// Déroulé de l'ouverture d'un booster, en logique pure : ordre des cartes dans la pile,
// cartes qui arrivent face cachée, cartes nouvelles et progression de la découpe du sachet.

import type { Collection } from '../collection/collection';

type Tiree = { carte: { id: string }; rarete: string };

// Rareté à partir de laquelle une carte arrive face cachée et se retourne au toucher.
export const RARETE_CACHEE = 'Full Art';

// Ordre de la pile : de la plus commune à la plus rare, pour finir sur la meilleure carte.
// À rareté égale, l'ordre du tirage est gardé.
export function ordreDeRevelation<T extends Tiree>(cartes: T[], raretes: string[]): T[] {
  return cartes
    .map((tiree, i) => ({ tiree, i, rang: raretes.indexOf(tiree.rarete) }))
    .sort((a, b) => a.rang - b.rang || a.i - b.i)
    .map(({ tiree }) => tiree);
}

// Vrai si la carte arrive face cachée (Full Art et plus rare).
export function arriveCachee(rarete: string, raretes: string[]): boolean {
  const seuil = raretes.indexOf(RARETE_CACHEE);
  return seuil >= 0 && raretes.indexOf(rarete) >= seuil;
}

// Pour chaque carte, vrai si le joueur n'avait pas encore cette carte dans cette rareté
// avant le booster. Deux fois la même dans un booster : seule la première est nouvelle.
export function cartesNouvelles(cartes: Tiree[], avant: Collection): boolean[] {
  const vues = new Set<string>();
  return cartes.map(({ carte, rarete }) => {
    const cle = `${carte.id}|${rarete}`;
    const nouvelle = !vues.has(cle) && !(avant[carte.id]?.[rarete] > 0);
    vues.add(cle);
    return nouvelle;
  });
}

// Découpe du sachet au doigt : part de la largeur déjà parcourue, de 0 à 1.
export type Decoupe = { debut: number; fin: number };

export function avancerDecoupe(decoupe: Decoupe | null, x: number, largeur: number): Decoupe {
  const p = Math.min(1, Math.max(0, x / largeur));
  if (decoupe === null) return { debut: p, fin: p };
  return { debut: Math.min(decoupe.debut, p), fin: Math.max(decoupe.fin, p) };
}

// La découpe est faite quand le doigt a parcouru presque toute la largeur.
export const DECOUPE_SUFFISANTE = 0.8;

export function decoupeFinie(decoupe: Decoupe | null): boolean {
  return decoupe !== null && decoupe.fin - decoupe.debut >= DECOUPE_SUFFISANTE;
}
