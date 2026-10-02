// Historique des combats, en logique pure : les dernières parties finies et les totaux
// (victoires, défaites, séries, cartes les plus jouées), sauvegardés sur l'appareil et en ligne.

import { cartesDuPlateau, Partie } from '../combat/partie';

// « ordinateur » : partie libre contre l'ordinateur ; « deux » : à deux sur le même appareil ;
// « en_ligne » : contre un autre joueur, en ligne.
export type ModePartie = 'ordinateur' | 'defi' | 'deux' | 'en_ligne';

export type PartieJouee = {
  // Date et heure de fin (ISO).
  date: string;
  mode: ModePartie;
  // Contre l'ordinateur ou en ligne : victoire ou défaite du joueur. À deux : joueur 1 ou 2 gagnant.
  resultat: 'victoire' | 'defaite' | 'joueur1' | 'joueur2';
  tours: number;
  // Sa moyenne puis celle de l'adversaire (à deux : joueur 1 puis joueur 2).
  moyennes: [number, number];
};

export type Historique = {
  // Les plus récentes d'abord.
  dernieres: PartieJouee[];
  victoires: number;
  defaites: number;
  aDeux: number;
  // Victoires d'affilée contre l'ordinateur (défi compris) ou en ligne.
  serie: number;
  meilleureSerie: number;
  // Victoires sans avoir perdu de moyenne (moyenne finale au moins égale à la moyenne de départ).
  victoiresParfaites: number;
  // Moins de tours pour gagner une partie (null : aucune victoire).
  victoireLaPlusRapide: number | null;
  // Nombre de parties contre l'ordinateur ou en ligne où chaque carte a été jouée, par identifiant.
  cartesJouees: Record<string, number>;
};

export const HISTORIQUE_VIDE: Historique = {
  dernieres: [],
  victoires: 0,
  defaites: 0,
  aDeux: 0,
  serie: 0,
  meilleureSerie: 0,
  victoiresParfaites: 0,
  victoireLaPlusRapide: null,
  cartesJouees: {},
};

export const PARTIES_GARDEES = 20;

// Cartes que le joueur a posées ou lancées pendant la partie (une fois chacune) : celles de son
// deck qui ne sont plus dans sa pioche ni dans sa main.
export function cartesJoueesDans(partie: Partie, indice: 0 | 1): string[] {
  const enJeu = partie.joueurs.flatMap((joueur) => [...cartesDuPlateau(joueur), ...joueur.licenciement]);
  return [...new Set(enJeu.filter((c) => c.uid.startsWith(`j${indice}-`)).map((c) => c.idCarte))];
}

// Enregistre une partie finie ; l'historique ne change pas si elle n'a pas de vainqueur.
// `moi` : indice du joueur dans la partie (toujours 0 sauf en ligne). `surLePlateau` : faux pour une
// partie en ligne gagnée par abandon, temps écoulé ou coup refusé ; elle compte comme une victoire,
// mais pas comme une victoire parfaite ni pour la victoire la plus rapide.
export function enregistrerPartie(
  historique: Historique,
  partie: Partie,
  mode: ModePartie,
  fin: Date,
  moi: 0 | 1 = 0,
  surLePlateau = true,
): Historique {
  if (partie.vainqueur === null) return historique;
  const contreOrdinateur = mode !== 'deux';
  const gagne = partie.vainqueur === moi;
  const autre = moi === 0 ? 1 : 0;
  const resultat: PartieJouee['resultat'] = contreOrdinateur
    ? gagne
      ? 'victoire'
      : 'defaite'
    : gagne
      ? 'joueur1'
      : 'joueur2';
  const jouee: PartieJouee = {
    date: fin.toISOString(),
    mode,
    resultat,
    tours: partie.tour,
    moyennes: [partie.joueurs[moi].moyenne, partie.joueurs[autre].moyenne],
  };
  const dernieres = [jouee, ...historique.dernieres].slice(0, PARTIES_GARDEES);
  if (!contreOrdinateur) return { ...historique, dernieres, aDeux: historique.aDeux + 1 };

  const serie = gagne ? historique.serie + 1 : 0;
  const gagneSurLePlateau = gagne && surLePlateau;
  const cartesJouees = { ...historique.cartesJouees };
  for (const idCarte of cartesJoueesDans(partie, moi)) cartesJouees[idCarte] = (cartesJouees[idCarte] ?? 0) + 1;
  return {
    ...historique,
    dernieres,
    victoires: historique.victoires + (gagne ? 1 : 0),
    defaites: historique.defaites + (gagne ? 0 : 1),
    serie,
    meilleureSerie: Math.max(historique.meilleureSerie, serie),
    victoiresParfaites:
      historique.victoiresParfaites +
      (gagneSurLePlateau && partie.joueurs[moi].moyenne >= partie.regles.moyenne_depart ? 1 : 0),
    victoireLaPlusRapide: gagneSurLePlateau
      ? Math.min(historique.victoireLaPlusRapide ?? partie.tour, partie.tour)
      : historique.victoireLaPlusRapide,
    cartesJouees,
  };
}

// Carte jouée dans le plus de parties (la première dans l'ordre des données en cas d'égalité).
export function carteLaPlusJouee(historique: Historique, ordre: string[]): { idCarte: string; parties: number } | null {
  let meilleure: { idCarte: string; parties: number } | null = null;
  for (const idCarte of ordre) {
    const parties = historique.cartesJouees[idCarte] ?? 0;
    if (parties > 0 && (!meilleure || parties > meilleure.parties)) meilleure = { idCarte, parties };
  }
  return meilleure;
}

const entier = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);
const MODES: ModePartie[] = ['ordinateur', 'defi', 'deux', 'en_ligne'];
const RESULTATS: PartieJouee['resultat'][] = ['victoire', 'defaite', 'joueur1', 'joueur2'];

function lirePartieJouee(brut: unknown): PartieJouee | null {
  if (typeof brut !== 'object' || brut === null) return null;
  const b = brut as Record<string, unknown>;
  if (typeof b.date !== 'string' || !MODES.includes(b.mode as ModePartie)) return null;
  if (!RESULTATS.includes(b.resultat as PartieJouee['resultat'])) return null;
  const moyennes = Array.isArray(b.moyennes) ? b.moyennes : [];
  return {
    date: b.date,
    mode: b.mode as ModePartie,
    resultat: b.resultat as PartieJouee['resultat'],
    tours: entier(b.tours),
    moyennes: [Number(moyennes[0]) || 0, Number(moyennes[1]) || 0],
  };
}

// Relit un historique sauvegardé en ignorant ce qui est abîmé.
export function lireHistorique(brut: unknown): Historique {
  if (typeof brut !== 'object' || brut === null || Array.isArray(brut)) return HISTORIQUE_VIDE;
  const b = brut as Record<string, unknown>;
  const cartesJouees: Record<string, number> = {};
  if (typeof b.cartesJouees === 'object' && b.cartesJouees !== null) {
    for (const [idCarte, n] of Object.entries(b.cartesJouees)) if (entier(n) > 0) cartesJouees[idCarte] = entier(n);
  }
  return {
    dernieres: (Array.isArray(b.dernieres) ? b.dernieres : [])
      .flatMap((p) => lirePartieJouee(p) ?? [])
      .slice(0, PARTIES_GARDEES),
    victoires: entier(b.victoires),
    defaites: entier(b.defaites),
    aDeux: entier(b.aDeux),
    serie: entier(b.serie),
    meilleureSerie: entier(b.meilleureSerie),
    victoiresParfaites: entier(b.victoiresParfaites),
    victoireLaPlusRapide: entier(b.victoireLaPlusRapide) > 0 ? entier(b.victoireLaPlusRapide) : null,
    cartesJouees,
  };
}
