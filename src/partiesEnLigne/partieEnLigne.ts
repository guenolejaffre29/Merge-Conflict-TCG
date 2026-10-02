// Parties en ligne, en logique pure. Une partie est un document Firestore `parties/{id}` qui garde
// les decks, la graine du hasard et la liste des coups joués : chaque appareil rejoue la partie avec
// le moteur (src/combat/partie.ts) et refuse un coup que le moteur refuse. Il n'y a pas de serveur
// pour arbitrer (le forfait gratuit de Firebase n'en a pas) : ce sont les deux appareils qui
// vérifient, et les règles Firestore qui empêchent de jouer à la place de l'autre.

import { aleatoireAvecGraine } from '../boosters/tirage';
import { Action, CatalogueCartes, creerPartie, jouer, joueurQuiJoue, Partie } from '../combat/partie';
import type { Regles } from '../donnees';

// Mêmes valeurs dans firestore.rules (classement et parties) : changer les deux ensemble, puis
// republier les règles.
export const POINTS_VICTOIRE = 30;
export const POINTS_DEFAITE = 20;
export const MINUTES_SANS_JOUER = 5;

// À augmenter quand le moteur change d'une façon qui fait jouer une même partie autrement :
// deux appareils de versions différentes ne se rencontrent pas.
export const VERSION_MOTEUR = 1;

// Au-delà, une partie n'accepte plus de coups (même limite dans firestore.rules).
export const COUPS_MAX = 2000;

export type Coup = { par: 0 | 1; action: Action };
// Coup lu dans Firestore : son action est null si elle n'a pas la bonne forme (il sera refusé).
export type CoupLu = { par: 0 | 1; action: Action | null };

export type StatutPartie = 'en_cours' | 'terminee' | 'annulee';
// fin : le perdant a constaté sa défaite ; temps : l'autre ne jouait plus ; refus : un coup a été refusé.
export type RaisonFin = 'fin' | 'abandon' | 'temps' | 'refus';

export type PartieEnLigne = {
  id: string;
  // Le joueur 0 est celui qui a trouvé l'adversaire (et créé la partie).
  joueurs: [string, string];
  pseudos: [string, string];
  // Dans Firestore, deux champs deck0 et deck1 (pas de liste de listes).
  decks: [string[], string[]];
  graine: number;
  // Empreinte des cartes et des règles : la même pour les deux appareils.
  version: string;
  coups: CoupLu[];
  // Les mêmes coups tels qu'enregistrés : un nouveau coup s'ajoute à cette liste, sans rien y
  // changer (les règles Firestore le vérifient).
  coupsBruts: unknown[];
  // Joueur qui doit jouer (ou, une fois la partie gagnée, constater sa défaite).
  aQui: 0 | 1;
  // Heure du dernier coup (en millisecondes), pour réclamer la victoire quand l'autre ne joue plus.
  dernierCoup: number;
  statut: StatutPartie;
  vainqueur: 0 | 1 | null;
  raison: RaisonFin | null;
  // Joueurs dont le classement n'a pas encore compté la partie.
  aCompter: string[];
};

type Horodatage = { toMillis: () => number };

const entier = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const texte = (v: unknown): v is string => typeof v === 'string';
const indice = (v: unknown): v is 0 | 1 => v === 0 || v === 1;
const millis = (v: unknown): number =>
  entier(v) ? v : typeof v === 'object' && v !== null && 'toMillis' in v ? (v as Horodatage).toMillis() : 0;
const listeDeTextes = (v: unknown): v is string[] => Array.isArray(v) && v.every(texte);

// Action envoyée par l'autre appareil : rien d'autre que les champs connus, avec le bon type.
export function lireAction(brut: unknown): Action | null {
  if (typeof brut !== 'object' || brut === null) return null;
  const a = brut as Record<string, unknown>;
  const optionnels = {
    ...(a.cible !== undefined ? { cible: a.cible } : {}),
    ...(a.option !== undefined ? { option: a.option } : {}),
  };
  if (a.cible !== undefined && !texte(a.cible)) return null;
  if (a.option !== undefined && !entier(a.option)) return null;
  switch (a.type) {
    case 'piocher':
    case 'finir_tour':
    case 'laisser_passer':
      return { type: a.type };
    case 'poser':
    case 'reagir':
      return texte(a.carte) ? { type: a.type, carte: a.carte } : null;
    case 'avancer':
      return texte(a.carte) && entier(a.place) ? { type: 'avancer', carte: a.carte, place: a.place } : null;
    case 'attaquer':
      return texte(a.carte) && texte(a.cible) ? { type: 'attaquer', carte: a.carte, cible: a.cible } : null;
    case 'effet':
    case 'sort':
      return texte(a.carte) ? ({ type: a.type, carte: a.carte, ...optionnels } as Action) : null;
    default:
      return null;
  }
}

// Coup à écrire dans Firestore : sans champ `undefined`, que Firestore refuse.
export function coupAEnvoyer(par: 0 | 1, action: Action): Coup {
  return { par, action: JSON.parse(JSON.stringify(action)) as Action };
}

// Relit un document `parties/{id}` ; null s'il n'a pas la bonne forme.
export function lirePartieEnLigne(id: string, brut: unknown): PartieEnLigne | null {
  if (typeof brut !== 'object' || brut === null) return null;
  const b = brut as Record<string, unknown>;
  const { joueurs, pseudos, deck0, deck1, coups } = b;
  if (!listeDeTextes(joueurs) || joueurs.length !== 2) return null;
  if (!listeDeTextes(pseudos) || pseudos.length !== 2) return null;
  if (!listeDeTextes(deck0) || !listeDeTextes(deck1)) return null;
  if (!Array.isArray(coups) || !entier(b.graine) || !texte(b.version) || !indice(b.aQui)) return null;
  if (b.statut !== 'en_cours' && b.statut !== 'terminee' && b.statut !== 'annulee') return null;
  // Un coup illisible reste dans la liste : la vérification le refusera.
  const lus = coups.map((coup): CoupLu => {
    const c = (typeof coup === 'object' && coup !== null ? coup : {}) as Record<string, unknown>;
    return { par: indice(c.par) ? c.par : 0, action: lireAction(c.action) };
  });
  return {
    id,
    joueurs: [joueurs[0], joueurs[1]],
    pseudos: [pseudos[0], pseudos[1]],
    decks: [deck0, deck1],
    graine: b.graine,
    version: b.version,
    coups: lus,
    coupsBruts: coups,
    aQui: b.aQui,
    dernierCoup: millis(b.dernierCoup),
    statut: b.statut,
    vainqueur: indice(b.vainqueur) ? b.vainqueur : null,
    raison: ['fin', 'abandon', 'temps', 'refus'].includes(b.raison as string) ? (b.raison as RaisonFin) : null,
    aCompter: listeDeTextes(b.aCompter) ? b.aCompter : [],
  };
}

// Empreinte d'un texte (FNV-1a sur 32 bits), en hexadécimal.
function empreinteTexte(valeur: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < valeur.length; i++) {
    h ^= valeur.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

// Version du jeu pour les parties en ligne : deux appareils qui n'ont pas les mêmes cartes (une
// carte modifiée en ligne pendant que l'un des deux jouait déjà) ou pas les mêmes règles ne
// joueraient pas la même partie.
export function versionDuJeu(catalogue: CatalogueCartes, regles: Regles): string {
  return `${VERSION_MOTEUR}-${empreinteTexte(JSON.stringify({ catalogue, regles }))}`;
}

// Raison pour laquelle un deck reçu ne peut pas servir, ou null. On ne vérifie pas que le joueur
// possède ses cartes : sa collection n'est lisible que par ses amis.
export function erreurDeckRecu(deck: string[], catalogue: CatalogueCartes, regles: Regles): string | null {
  if (deck.length !== regles.taille_deck) return `Le deck adverse a ${deck.length} cartes au lieu de ${regles.taille_deck}.`;
  const ids = new Set([...catalogue.personnages.map((p) => p.id), ...catalogue.sorts.map((s) => s.id)]);
  const nombres = new Map<string, number>();
  for (const idCarte of deck) {
    if (!ids.has(idCarte)) return `Le deck adverse contient une carte inconnue (« ${idCarte} »).`;
    nombres.set(idCarte, (nombres.get(idCarte) ?? 0) + 1);
  }
  for (const [idCarte, nombre] of nombres) {
    if (nombre > regles.exemplaires_max_par_carte) return `Le deck adverse a ${nombre} exemplaires de « ${idCarte} ».`;
  }
  return null;
}

// Partie telle qu'elle commence : les deux appareils tirent les mêmes mains avec la même graine.
export function partieDeDepart(
  p: Pick<PartieEnLigne, 'decks' | 'graine'>,
  catalogue: CatalogueCartes,
  regles: Regles,
): Partie {
  return creerPartie({ decks: p.decks, catalogue, regles, aleatoire: aleatoireAvecGraine(p.graine) });
}

// Joueur attendu après un coup : celui qui doit jouer, ou le perdant une fois la partie gagnée
// (c'est à lui de constater sa défaite).
export function aQuiApres(partie: Partie): 0 | 1 {
  if (partie.vainqueur !== null) return partie.vainqueur === 0 ? 1 : 0;
  return joueurQuiJoue(partie);
}

export type ResultatCoup = { ok: true; partie: Partie } | { ok: false; raison: string };

// Vérifie un coup comme le ferait un arbitre, puis le joue.
export function verifierCoup(partie: Partie, coup: CoupLu): ResultatCoup {
  if (coup.action === null) return { ok: false, raison: 'coup illisible' };
  if (partie.vainqueur !== null) return { ok: false, raison: 'la partie était déjà gagnée' };
  if (coup.par !== joueurQuiJoue(partie)) return { ok: false, raison: `ce n’était pas au joueur ${coup.par + 1} de jouer` };
  try {
    const resultat = jouer(partie, coup.action);
    return resultat.ok ? { ok: true, partie: resultat.partie } : { ok: false, raison: resultat.erreur };
  } catch {
    return { ok: false, raison: 'coup illisible' };
  }
}

export type Refus = { coup: number; raison: string };

// Rejoue toute la partie depuis le début. `refus` : premier coup refusé (la partie s'arrête juste
// avant), ou le joueur attendu mal indiqué par le dernier coup.
export function rejouer(
  p: PartieEnLigne,
  catalogue: CatalogueCartes,
  regles: Regles,
): { partie: Partie; refus: Refus | null } {
  let partie: Partie;
  try {
    partie = partieDeDepart(p, catalogue, regles);
  } catch (e) {
    throw new Error(`Partie impossible à préparer : ${(e as Error).message}`);
  }
  for (let i = 0; i < p.coups.length; i++) {
    const resultat = verifierCoup(partie, p.coups[i]);
    if (!resultat.ok) return { partie, refus: { coup: i, raison: resultat.raison } };
    partie = resultat.partie;
  }
  const refus = aQuiIncorrect(p, partie);
  return { partie, refus: refus === null ? null : { coup: p.coups.length - 1, raison: refus } };
}

// Le dernier coup dit qui doit jouer ensuite ; les règles Firestore s'en servent pour savoir qui
// peut écrire, l'appareil vérifie qu'il dit vrai.
export function aQuiIncorrect(p: PartieEnLigne, partie: Partie): string | null {
  if (p.statut !== 'en_cours' || p.aQui === aQuiApres(partie)) return null;
  return `le coup indique que c’est au joueur ${p.aQui + 1} de jouer`;
}

// Le joueur `moi` peut réclamer la victoire quand l'autre devait jouer et ne l'a pas fait depuis
// MINUTES_SANS_JOUER (un peu de marge pour l'écart entre les horloges).
export function attenteDeLAutre(p: PartieEnLigne, moi: 0 | 1, maintenant: number): number {
  if (p.statut !== 'en_cours' || p.aQui === moi) return 0;
  return Math.max(0, maintenant - p.dernierCoup);
}

export function peutReclamerLaVictoire(p: PartieEnLigne, moi: 0 | 1, maintenant: number): boolean {
  return attenteDeLAutre(p, moi, maintenant) > MINUTES_SANS_JOUER * 60000 + 10000;
}

// Points de classement après une partie (jamais sous zéro).
export function pointsApres(points: number, gagne: boolean): number {
  return gagne ? points + POINTS_VICTOIRE : Math.max(0, points - POINTS_DEFAITE);
}

// Journal de la partie avec les pseudos à la place de « joueur 1 » et « joueur 2 ».
export function avecPseudos(texte: string, pseudos: [string, string]): string {
  const nom = (n: string) => pseudos[Number(n) - 1];
  const elide = (mot: 'de' | 'à', n: string) =>
    mot === 'de' && /^[aeiouyéèêàâîôûh]/i.test(nom(n)) ? `d’${nom(n)}` : `${mot} ${nom(n)}`;
  return texte
    .replace(/\b[Ll]e joueur ([12])\b/g, (_, n: string) => nom(n))
    .replace(/\bau joueur ([12])\b/g, (_, n: string) => elide('à', n))
    .replace(/\bdu joueur ([12])\b/g, (_, n: string) => elide('de', n));
}

export function indiceDe(p: PartieEnLigne, uid: string): 0 | 1 | null {
  return p.joueurs[0] === uid ? 0 : p.joueurs[1] === uid ? 1 : null;
}
