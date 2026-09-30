// Défi du jour, en logique pure : chaque jour, une partie contre l'ordinateur avec des decks
// imposés, la même pour tous les joueurs (tout est tiré d'une graine calculée depuis la date).
// La première victoire du jour rapporte des boosters bonus (data/defi.json).

import { aleatoireAvecGraine } from '../boosters/tirage';
import { CatalogueCartes, creerPartie, Partie } from '../combat/partie';
import { deckAuHasard } from '../combat/preparation';
import type { Defi, Regles, VarianteDefi } from '../donnees';

// Graine tirée d'un jour AAAA-MM-JJ (hachage FNV-1a) : la même partout, différente chaque jour.
export function graineDuJour(jour: string): number {
  let hache = 0x811c9dc5;
  for (const caractere of `merge-conflict/defi/${jour}`) {
    hache ^= caractere.charCodeAt(0);
    hache = Math.imul(hache, 0x01000193) >>> 0;
  }
  return hache;
}

export type DefiDuJour = {
  jour: string;
  variante: VarianteDefi;
  // Deck du joueur (indice 0) et de l'ordinateur (indice 1).
  decks: [string[], string[]];
};

// `catalogue` : cartes de partie (catalogueDePartie), pour que les personnages en essai jouent aussi.
export function defiDuJour(jour: string, defi: Defi, catalogue: CatalogueCartes, regles: Regles): DefiDuJour {
  const aleatoire = aleatoireAvecGraine(graineDuJour(jour));
  const variante = defi.variantes[Math.floor(aleatoire() * defi.variantes.length)];
  const reglesDeck = { ...regles, taille_deck: defi.taille_deck };
  return {
    jour,
    variante,
    decks: [deckAuHasard(catalogue, reglesDeck, aleatoire), deckAuHasard(catalogue, reglesDeck, aleatoire)],
  };
}

// Partie du défi : toujours la même pour un jour donné, même après une défaite.
export function partieDuDefi(defiJour: DefiDuJour, catalogue: CatalogueCartes, regles: Regles): Partie {
  const aleatoire = aleatoireAvecGraine(graineDuJour(defiJour.jour) ^ 0x5eed);
  const partie = creerPartie({ decks: defiJour.decks, catalogue, regles, aleatoire });
  const { variante } = defiJour;
  const joueurs = partie.joueurs.map((joueur, indice) => {
    const moyenne = indice === 0 ? variante.moyenne_joueur : variante.moyenne_ordinateur;
    const main = indice === 0 ? variante.main_joueur : variante.main_ordinateur;
    const cartes = [...joueur.main, ...joueur.pioche];
    const taille = main ?? joueur.main.length;
    return {
      ...joueur,
      moyenne: moyenne ?? joueur.moyenne,
      main: cartes.slice(0, taille),
      pioche: cartes.slice(taille),
    };
  }) as Partie['joueurs'];
  const actif = variante.premier === undefined ? partie.actif : variante.premier === 'joueur' ? 0 : 1;
  return { ...partie, joueurs, actif, journal: [`Défi du jour : ${variante.nom}.`, `Le joueur ${actif + 1} commence.`] };
}

// Jours où le défi a été gagné (AAAA-MM-JJ), sauvegardés sur l'appareil et en ligne.
export type EtatDefi = { gagnes: string[] };

export const AUCUN_DEFI: EtatDefi = { gagnes: [] };

// On garde un an de victoires : assez pour les séries.
const JOURS_GARDES = 366;

export function aGagne(etat: EtatDefi, jour: string): boolean {
  return etat.gagnes.includes(jour);
}

export function noterVictoire(etat: EtatDefi, jour: string): EtatDefi {
  if (aGagne(etat, jour)) return etat;
  return { gagnes: [...etat.gagnes, jour].sort().slice(-JOURS_GARDES) };
}

function veille(jour: string): string {
  const [annee, mois, date] = jour.split('-').map(Number);
  const d = new Date(Date.UTC(annee, mois - 1, date - 1));
  return d.toISOString().slice(0, 10);
}

// Jours d'affilée où le défi a été gagné, jusqu'à aujourd'hui (ou hier, si celui du jour
// n'est pas encore gagné : la série n'est pas perdue avant la fin de la journée).
export function serieDefi(etat: EtatDefi, aujourdhui: string): number {
  const gagnes = new Set(etat.gagnes);
  let jour = gagnes.has(aujourdhui) ? aujourdhui : veille(aujourdhui);
  let serie = 0;
  while (gagnes.has(jour)) {
    serie++;
    jour = veille(jour);
  }
  return serie;
}

// Plus longue série de jours gagnés d'affilée.
export function meilleureSerieDefi(etat: EtatDefi): number {
  let meilleure = 0;
  let serie = 0;
  let precedent: string | null = null;
  for (const jour of etat.gagnes) {
    serie = precedent !== null && veille(jour) === precedent ? serie + 1 : 1;
    meilleure = Math.max(meilleure, serie);
    precedent = jour;
  }
  return meilleure;
}

export function lireEtatDefi(brut: unknown): EtatDefi {
  if (typeof brut !== 'object' || brut === null || !Array.isArray((brut as EtatDefi).gagnes)) return AUCUN_DEFI;
  const gagnes = (brut as EtatDefi).gagnes.filter((j): j is string => typeof j === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(j));
  return { gagnes: [...new Set(gagnes)].sort().slice(-JOURS_GARDES) };
}
