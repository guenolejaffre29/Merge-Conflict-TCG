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

// Nombre de crans franchis par la découpe (un petit retour au doigt à chaque cran).
export const CRANS_DE_DECOUPE = 5;

export function cranDeDecoupe(decoupe: Decoupe | null): number {
  if (decoupe === null) return 0;
  return Math.floor((decoupe.fin - decoupe.debut) * CRANS_DE_DECOUPE + 1e-9);
}

// Durée du vol d'une carte lancée, en ms : plus le doigt va vite, plus elle part vite,
// mais jamais au point de disparaître d'un coup, ni de traîner.
export const LANCER_MIN = 320;
export const LANCER_MAX = 480;

export function dureeDeLancer(distance: number, vitesse: number): number {
  return Math.round(Math.min(LANCER_MAX, Math.max(LANCER_MIN, distance / Math.max(vitesse, 1.8))));
}

// Ce que fait le bouton sous la pile : retourner la carte cachée, passer à la suivante,
// ou, sur la dernière, aller au récapitulatif.
export type ActionDePile = 'retourner' | 'suivante' | 'voir';

export function actionDePile(indice: number, total: number, cachee: boolean): ActionDePile {
  if (cachee) return 'retourner';
  return indice >= total - 1 ? 'voir' : 'suivante';
}

// Suspense des cartes secrètes : à partir de Secrète, la carte tremble de plus en plus fort
// avant de se retourner. Durée du tremblement en ms (0 : la carte se retourne tout de suite).
// Chaque rareté au-dessus de Secrète (Créateur) tremble un peu plus longtemps.
export const RARETE_SUSPENSE = 'Secrète';
export const TREMBLEMENT = 1100;
export const TREMBLEMENT_EN_PLUS = 400;

export function dureeDeTremblement(rarete: string, raretes: string[]): number {
  const seuil = raretes.indexOf(RARETE_SUSPENSE);
  const rang = raretes.indexOf(rarete);
  if (seuil < 0 || rang < seuil) return 0;
  return TREMBLEMENT + (rang - seuil) * TREMBLEMENT_EN_PLUS;
}

// Secousses du tremblement, pour une valeur animée qui va de 0 à 1 : à gauche, à droite, de plus
// en plus loin (jusqu'à `amplitude`), puis retour au centre pile au moment du retournement.
// `allers` : nombre de changements de côté.
export function secousses(allers: number, amplitude: number): { entree: number[]; sortie: number[] } {
  const entree: number[] = [];
  const sortie: number[] = [];
  for (let k = 0; k <= allers; k++) {
    const t = k / allers;
    entree.push(t);
    sortie.push(k === 0 || k === allers ? 0 : (k % 2 ? 1 : -1) * amplitude * Math.pow(t, 1.4));
  }
  return { entree, sortie };
}

// La rareté la plus haute (Créateur) a sa propre révélation, la plus grandiose du jeu :
// écran qui s'assombrit, anneaux aspirés, explosion de lumière, onde de choc, couronne de rayons
// et titre (src/components/booster/GloireCreateur.tsx).
export function revelationGrandiose(rarete: string, raretes: string[]): boolean {
  return raretes.length > 1 && rarete === raretes[raretes.length - 1] && dureeDeTremblement(rarete, raretes) > 0;
}
