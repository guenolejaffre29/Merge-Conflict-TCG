// Retours des joueurs (bug, idée, autre), en logique pure : ce qu'on envoie, ce qu'on relit.
// Les règles de firestore.rules reprennent les mêmes limites.

export const TYPES_RETOUR = ['bug', 'idee', 'autre'] as const;
export type TypeRetour = (typeof TYPES_RETOUR)[number];

export const LIBELLES_RETOUR: Record<TypeRetour, { icone: string; nom: string }> = {
  bug: { icone: '🐞', nom: 'Bug' },
  idee: { icone: '💡', nom: 'Idée' },
  autre: { icone: '💬', nom: 'Autre' },
};

export const LONGUEUR_MAX_TEXTE = 2000;
const LONGUEUR_MAX_CONTEXTE = 200;

// Ce que le joueur envoie, avec ce qui aide à comprendre un bug.
export type NouveauRetour = {
  type: TypeRetour;
  texte: string;
  // Onglet ouvert au moment du retour (chemin Expo Router, ex. « /combat »).
  onglet: string;
  version: string;
  appareil: string;
  // Joueur connecté (null sinon) et son pseudo, pour pouvoir lui répondre.
  uid: string | null;
  pseudo: string | null;
};

// Retour relu en ligne, pour la page des retours.
export type Retour = Omit<NouveauRetour, 'type'> & {
  id: string;
  type: TypeRetour;
  // Date d'envoi en millisecondes (null tant que le serveur ne l'a pas fixée).
  date: number | null;
  lu: boolean;
};

// Raison pour laquelle le retour ne peut pas partir, ou null.
export function raisonRefusRetour(texte: string): string | null {
  const propre = texte.trim();
  if (propre.length === 0) return 'Écris ton message avant de l’envoyer.';
  if (propre.length > LONGUEUR_MAX_TEXTE) return `Ton message dépasse ${LONGUEUR_MAX_TEXTE} caractères.`;
  return null;
}

const couper = (texte: string, longueur: number) => texte.slice(0, longueur);

// Retour prêt à envoyer : texte nettoyé, contexte raccourci aux limites des règles.
export function preparerRetour(retour: NouveauRetour): NouveauRetour {
  return {
    type: retour.type,
    texte: retour.texte.trim(),
    onglet: couper(retour.onglet, LONGUEUR_MAX_CONTEXTE),
    version: couper(retour.version, 40),
    appareil: couper(retour.appareil, LONGUEUR_MAX_CONTEXTE),
    uid: retour.uid,
    pseudo: retour.pseudo === null ? null : couper(retour.pseudo, 40),
  };
}

// Description courte de l'appareil, d'après Platform et la taille de l'écran.
export function decrireAppareil(infos: {
  os: string;
  version: string | number;
  modele?: string | null;
  navigateur?: string | null;
  largeur: number;
  hauteur: number;
}): string {
  const systeme =
    infos.os === 'ios' ? 'iOS' : infos.os === 'android' ? 'Android' : infos.os === 'web' ? 'Web' : infos.os;
  const parties = [
    infos.os === 'web' ? systeme : `${systeme} ${infos.version}`,
    infos.modele || null,
    infos.navigateur || null,
    `${Math.round(infos.largeur)} × ${Math.round(infos.hauteur)}`,
  ];
  return parties.filter((p): p is string => p !== null).join(' · ');
}

// Nom court du navigateur, tiré de son « user agent ».
export function nomNavigateur(agent: string): string | null {
  const trouve = [
    ['Edge', /Edg\/(\d+)/],
    ['Opera', /OPR\/(\d+)/],
    ['Firefox', /Firefox\/(\d+)/],
    ['Chrome', /Chrome\/(\d+)/],
    ['Safari', /Version\/(\d+).*Safari/],
  ] as const;
  for (const [nom, motif] of trouve) {
    const resultat = agent.match(motif);
    if (resultat) return `${nom} ${resultat[1]}`;
  }
  return null;
}

// Relit un document retours/{id} ; null s'il est abîmé.
export function lireRetour(id: string, brut: unknown): Retour | null {
  if (typeof brut !== 'object' || brut === null) return null;
  const d = brut as Record<string, unknown>;
  const texteOuNull = (v: unknown) => (typeof v === 'string' ? v : null);
  if (!TYPES_RETOUR.includes(d.type as TypeRetour) || typeof d.texte !== 'string') return null;
  const cree = d.cree as { toMillis?: () => number } | null | undefined;
  return {
    id,
    type: d.type as TypeRetour,
    texte: d.texte,
    onglet: texteOuNull(d.onglet) ?? '',
    version: texteOuNull(d.version) ?? '',
    appareil: texteOuNull(d.appareil) ?? '',
    uid: texteOuNull(d.uid),
    pseudo: texteOuNull(d.pseudo),
    date: typeof cree?.toMillis === 'function' ? cree.toMillis() : null,
    lu: d.lu === true,
  };
}

// Les plus récents d'abord ; un retour pas encore daté par le serveur vient de partir.
export function trierRetours(retours: Retour[]): Retour[] {
  const date = (r: Retour) => r.date ?? Number.MAX_SAFE_INTEGER;
  return [...retours].sort((a, b) => date(b) - date(a));
}
