// Réglage de la vie et de l'attaque des personnages par la simulation (outil d'équilibrage).
//
// Pour mesurer une carte, on joue des parties entre deux decks jumeaux : le même deck tiré au
// hasard, sauf que l'un a 2 exemplaires de la carte à la place de 2 autres personnages. Chaque
// paire est jouée deux fois, places échangées. Le taux de victoire du deck qui a la carte dit si
// elle vaut plus (au-dessus de 50 %) ou moins qu'un personnage moyen du jeu. C'est beaucoup plus
// précis que de comparer des decks tirés au hasard, où une carte ne pèse presque rien.

import { aleatoireAvecGraine } from '../boosters/tirage';
import { Aleatoire, CatalogueCartes } from '../combat/partie';
import { catalogueDePartie, deckAuHasard } from '../combat/preparation';
import type { Regles } from '../donnees';
import { jouerPartie } from './simulation';

export type Stats = { vie: number; attaque: number };

// Échelle de force, de la plus faible à la plus forte : régler une carte, c'est la faire monter
// ou descendre d'un ou plusieurs crans. L'attaque monte moins vite que la vie : elle compte plus.
// Passer sous 3 de vie coûte cher (la carte meurt d'un seul coup de 2) : 2 / 2 est sous 3 / 1.
export const ECHELLE: Stats[] = [
  { vie: 1, attaque: 1 },
  { vie: 2, attaque: 1 },
  { vie: 2, attaque: 2 },
  { vie: 3, attaque: 1 },
  { vie: 3, attaque: 2 },
  { vie: 4, attaque: 2 },
  { vie: 5, attaque: 2 },
  { vie: 4, attaque: 3 },
  { vie: 5, attaque: 3 },
  { vie: 6, attaque: 3 },
  { vie: 7, attaque: 3 },
  { vie: 6, attaque: 4 },
  { vie: 7, attaque: 4 },
  { vie: 8, attaque: 4 },
];

// Cran de l'échelle le plus proche de ces stats.
export function cran(stats: Stats): number {
  let meilleur = 0;
  let distance = Infinity;
  ECHELLE.forEach((s, i) => {
    const d = Math.abs(s.vie - stats.vie) + 2 * Math.abs(s.attaque - stats.attaque);
    if (d < distance) [meilleur, distance] = [i, d];
  });
  return meilleur;
}

// Catalogue où les personnages listés prennent ces stats.
export function avecStats(catalogue: CatalogueCartes, stats: Record<string, Stats>): CatalogueCartes {
  return {
    ...catalogue,
    personnages: catalogue.personnages.map((p) => (stats[p.id] ? { ...p, ...stats[p.id] } : p)),
  };
}

export type Mesure = { id: string; victoires: number; parties: number };

export function taux(m: Mesure): number {
  return m.parties ? m.victoires / m.parties : 0.5;
}

// Taux de victoire d'un deck avec 2 exemplaires de la carte contre son jumeau sans elle.
export function mesurerCarte(options: {
  catalogue: CatalogueCartes;
  regles: Regles;
  id: string;
  paires: number;
  graine: number;
}): Mesure {
  const { regles, id, paires } = options;
  const catalogue = catalogueDePartie(options.catalogue, regles);
  const sans: CatalogueCartes = {
    personnages: catalogue.personnages.filter((p) => p.id !== id),
    sorts: catalogue.sorts,
  };
  const aleatoire: Aleatoire = aleatoireAvecGraine(options.graine);
  let victoires = 0;
  let parties = 0;
  for (let k = 0; k < paires; k++) {
    const jumeau = deckAuHasard(sans, regles, aleatoire);
    const avec = [...jumeau];
    // La carte remplace des personnages : on la compare à un personnage moyen, pas à un sort.
    const candidates = avec.flatMap((c, i) => (sans.personnages.some((p) => p.id === c) ? [i] : []));
    const places = new Set<number>();
    while (places.size < Math.min(2, regles.exemplaires_max_par_carte, candidates.length)) {
      places.add(candidates[Math.floor(aleatoire() * candidates.length)]);
    }
    for (const place of places) avec[place] = id;
    const graine = Math.floor(aleatoire() * 4294967296);
    for (const place of [0, 1] as const) {
      const decks: [string[], string[]] = place === 0 ? [avec, jumeau] : [jumeau, avec];
      const r = jouerPartie({ decks, catalogue, regles, aleatoire: aleatoireAvecGraine(graine) });
      if (r.vainqueur === null) continue;
      parties++;
      if (r.vainqueur === place) victoires++;
    }
  }
  return { id, victoires, parties };
}

// Nouveau cran d'une carte d'après sa mesure : au-delà de `tolerance` d'écart à 50 %, elle
// descend (trop forte) ou monte (trop faible) d'un cran, de deux si l'écart est très grand.
export function nouveauCran(actuel: number, mesure: Mesure, tolerance: number): number {
  const ecart = taux(mesure) - 0.5;
  if (Math.abs(ecart) <= tolerance) return actuel;
  const pas = Math.abs(ecart) > 3 * tolerance ? 2 : 1;
  const suivant = actuel - Math.sign(ecart) * pas;
  return Math.max(0, Math.min(ECHELLE.length - 1, suivant));
}
