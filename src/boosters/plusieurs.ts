// Ouverture de plusieurs boosters d'un coup (bouton « Ouvrir 10 » de l'accueil), en logique pure :
// cartes nouvelles sur tout le lot et récapitulatif regroupé, de la plus rare à la plus commune.

import type { Collection } from '../collection/collection';
import { cartesNouvelles } from './ouverture';

// Nombre de boosters ouverts par le bouton de l'accueil.
export const BOOSTERS_PAR_LOT = 10;

type Tiree = { carte: { id: string }; rarete: string };

// Pour chaque carte de chaque booster, vrai si le joueur ne l'avait pas encore dans cette rareté
// avant le lot. Une carte obtenue deux fois dans le lot n'est nouvelle que la première fois.
export function nouvellesDuLot(boosters: Tiree[][], avant: Collection): boolean[][] {
  const toutes = cartesNouvelles(boosters.flat(), avant);
  let debut = 0;
  return boosters.map((b) => {
    const morceau = toutes.slice(debut, debut + b.length);
    debut += b.length;
    return morceau;
  });
}

export type CarteRegroupee = { carte: { id: string }; rarete: string; nombre: number; nouvelle: boolean };

// Une entrée par carte et rareté, avec le nombre d'exemplaires ; de la plus rare à la plus commune,
// puis dans l'ordre où les cartes sont sorties.
export function regrouperCartes(
  cartes: (Tiree & { nouvelle: boolean })[],
  raretes: string[],
): CarteRegroupee[] {
  const parCle = new Map<string, CarteRegroupee & { i: number }>();
  cartes.forEach(({ carte, rarete, nouvelle }, i) => {
    const cle = `${carte.id}|${rarete}`;
    const deja = parCle.get(cle);
    if (deja) {
      deja.nombre += 1;
      deja.nouvelle = deja.nouvelle || nouvelle;
    } else {
      parCle.set(cle, { carte: { id: carte.id }, rarete, nombre: 1, nouvelle, i });
    }
  });
  return [...parCle.values()]
    .sort((a, b) => raretes.indexOf(b.rarete) - raretes.indexOf(a.rarete) || a.i - b.i)
    .map(({ carte, rarete, nombre, nouvelle }) => ({ carte, rarete, nombre, nouvelle }));
}

// Nombre de cartes obtenues par rareté, de la plus rare à la plus commune (raretés absentes omises).
export function compterParRarete(cartes: Tiree[], raretes: string[]): { rarete: string; nombre: number }[] {
  return [...raretes]
    .reverse()
    .map((rarete) => ({ rarete, nombre: cartes.filter((c) => c.rarete === rarete).length }))
    .filter((r) => r.nombre > 0);
}
