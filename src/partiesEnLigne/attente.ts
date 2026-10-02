// Recherche d'adversaire, en logique pure. Un joueur qui cherche une partie a un document
// `attente/{uid}` (son deck, sa version du jeu) qu'il signe toutes les SECONDES_ENTRE_SIGNES.
// Le plus récent des deux prend le plus ancien : il crée la partie et l'inscrit dans l'attente de
// l'autre, qui la rejoint. Un défi à un ami est une attente réservée à cet ami.

export const SECONDES_ENTRE_SIGNES = 20;
// Une attente sans signe depuis plus longtemps est celle d'un joueur parti : on l'ignore.
export const SECONDES_DE_PRESENCE = 60;

export type Attente = {
  uid: string;
  pseudo: string;
  deck: string[];
  version: string;
  // Points de classement, pour l'affichage.
  points: number;
  // Heures en millisecondes (heure du serveur Firestore).
  depuis: number;
  vu: number;
  // Partie créée par l'adversaire qui l'a prise, ou null.
  partie: string | null;
  // Défi réservé à cet ami, ou null pour n'importe quel adversaire.
  ami: string | null;
};

type Horodatage = { toMillis: () => number };
const millis = (v: unknown, defaut: number): number =>
  typeof v === 'object' && v !== null && 'toMillis' in v ? (v as Horodatage).toMillis() : defaut;

// Relit un document `attente/{uid}`. `maintenant` remplace une heure pas encore donnée par le serveur.
export function lireAttente(uid: string, brut: unknown, maintenant: number): Attente | null {
  if (typeof brut !== 'object' || brut === null) return null;
  const b = brut as Record<string, unknown>;
  if (typeof b.pseudo !== 'string' || typeof b.version !== 'string') return null;
  if (!Array.isArray(b.deck) || !b.deck.every((c) => typeof c === 'string')) return null;
  return {
    uid,
    pseudo: b.pseudo,
    deck: b.deck,
    version: b.version,
    points: typeof b.points === 'number' ? b.points : 0,
    depuis: millis(b.depuis, maintenant),
    vu: millis(b.vu, maintenant),
    partie: typeof b.partie === 'string' ? b.partie : null,
    ami: typeof b.ami === 'string' ? b.ami : null,
  };
}

// L'attente a-t-elle signé récemment ? `reference` : une heure du serveur (le dernier signe du
// joueur qui regarde, pour ne pas dépendre de l'horloge de l'appareil).
export function presente(attente: Attente, reference: number): boolean {
  return reference - attente.vu <= SECONDES_DE_PRESENCE * 1000;
}

// Adversaires que `moi` peut prendre, du plus ancien au plus récent : ceux qui cherchent n'importe
// quel adversaire, avec la même version du jeu, et arrivés avant lui (entre deux joueurs qui se
// voient, seul le plus récent agit).
export function adversairesPossibles(attentes: Attente[], moi: Attente): Attente[] {
  return attentes
    .filter(
      (a) =>
        a.uid !== moi.uid &&
        a.partie === null &&
        a.ami === null &&
        a.version === moi.version &&
        presente(a, moi.vu) &&
        (a.depuis < moi.depuis || (a.depuis === moi.depuis && a.uid < moi.uid)),
    )
    .sort((a, b) => a.depuis - b.depuis || (a.uid < b.uid ? -1 : 1));
}

// Défis d'amis encore valables, du plus récent au plus ancien.
export function defisValables(defis: Attente[], moi: string, maintenant: number): Attente[] {
  return defis
    .filter((d) => d.ami === moi && d.partie === null && presente(d, maintenant))
    .sort((a, b) => b.depuis - a.depuis);
}
