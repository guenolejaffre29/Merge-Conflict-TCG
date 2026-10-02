// Rapport lisible de l'outil d'équilibrage (Markdown), tiré du bilan de simuler().

import { Bilan, CompteCarte, tauxDeck, tauxJouee } from './simulation';

const pourcent = (x: number) => `${(100 * x).toFixed(1)} %`;

// Écart à 50 % au-delà duquel une carte est signalée : environ deux fois l'incertitude du chiffre.
export function seuilSignificatif(c: CompteCarte): number {
  return c.decks ? Math.max(0.02, 2 * Math.sqrt(0.25 / c.decks)) : 1;
}

export function avis(c: CompteCarte): string {
  const ecart = tauxDeck(c) - 0.5;
  if (Math.abs(ecart) < seuilSignificatif(c)) return 'équilibrée';
  return ecart > 0 ? 'trop forte' : 'trop faible';
}

function ligne(c: CompteCarte, parties: number): string {
  const stats = c.genre === 'personnage' ? `${c.vie} / ${c.attaque}` : 'sort';
  const effet = c.jouee ? pourcent(c.effetUtilise / c.jouee) : '–';
  return `| ${c.nom} | ${stats} | ${pourcent(tauxDeck(c))} | ${pourcent(tauxJouee(c))} | ${pourcent(c.jouee / Math.max(1, c.decks))} | ${effet} | ${avis(c)} |`;
}

export function rapport(bilan: Bilan, infos: { graine: number; secondes: number }): string {
  const jouees = bilan.parties - bilan.nulles;
  const tri = (liste: CompteCarte[]) => [...liste].sort((a, b) => tauxDeck(b) - tauxDeck(a));
  const tableau = (liste: CompteCarte[]) => [
    '| Carte | Vie / attaque | Victoires du deck | Victoires quand jouée | Jouée | Effet utilisé | Avis |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...tri(liste).map((c) => ligne(c, bilan.parties)),
  ];
  const personnages = bilan.cartes.filter((c) => c.genre === 'personnage');
  const sorts = bilan.cartes.filter((c) => c.genre === 'sort');
  const horsNorme = bilan.cartes.filter((c) => avis(c) !== 'équilibrée');
  return [
    "# Rapport d'équilibrage",
    '',
    `Produit par \`npm run equilibrage\` (outil de l'étape 16) : ${bilan.parties} parties ordinateur contre ordinateur, decks tirés au hasard, graine ${infos.graine}, ${infos.secondes} s. Se relance après chaque changement de \`data/\`.`,
    '',
    `- Parties terminées : ${jouees} (${bilan.nulles} arrêtées faute de fin).`,
    `- Victoires du joueur qui commence : ${pourcent(bilan.victoiresPremier / Math.max(1, jouees))}.`,
    `- Durée moyenne : ${bilan.toursMoyens.toFixed(1)} tours (les tours des deux joueurs comptent).`,
    `- Cartes hors de la zone d'équilibre : ${horsNorme.length} sur ${bilan.cartes.length}.`,
    '',
    'Comment lire : « Victoires du deck » est le taux de victoire des decks qui contiennent la carte ; une carte équilibrée est autour de 50 %. Une carte est signalée quand l\'écart dépasse deux fois l\'incertitude (2 points au moins). « Victoires quand jouée » est plus haut pour toutes les cartes (le joueur qui mène pose plus de cartes) : il sert à comparer les cartes entre elles. « Jouée » : parties où la carte a été posée ou lancée, parmi celles où elle était dans le deck. « Effet utilisé » : parmi les parties où elle a été jouée.',
    '',
    '## Personnages',
    '',
    ...tableau(personnages),
    '',
    '## Sorts',
    '',
    ...tableau(sorts),
    '',
  ].join('\n');
}
