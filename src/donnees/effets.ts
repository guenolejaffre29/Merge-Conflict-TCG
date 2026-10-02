// Effets programmés des cartes : le champ "regle" d'un effet de personnage ou d'un sort
// décrit ce que fait la carte, avec des valeurs modifiables dans data/cartes/.
// Une carte sans "regle" a un effet pas encore programmé : il ne peut pas être joué.

// Cibles qui demandent au joueur de choisir une carte.
export const CIBLES_CARTE = [
  'soi',
  'carte_adverse',
  'carte_adverse_classe',
  'carte_adverse_profs',
  'carte_alliee',
  'carte_alliee_classe',
  'carte_alliee_profs',
] as const;
export type CibleCarte = (typeof CIBLES_CARTE)[number];

// Cibles qui touchent un groupe de cartes, sans choix.
export const ZONES = [
  'salle_de_classe_adverse',
  'salle_de_classe_alliee',
  'salle_des_profs_alliee',
  'voisines',
  'toutes_les_salles',
  // Ses cartes de la salle de classe sans voisine à gauche ni à droite.
  'isolees_alliees',
  // Une carte du plateau adverse tirée au hasard.
  'carte_adverse_au_hasard',
] as const;
export type Zone = (typeof ZONES)[number];

export type Cible = CibleCarte | Zone;
export type Camp = 'soi' | 'adverse';

type Commun = {
  // Actions consommées (1 par défaut).
  cout?: number;
  // La carte part au licenciement après son effet.
  puis_meurt?: boolean;
  // L'effet n'est jouable que si la condition est vraie.
  condition?: 'salle_de_classe_adverse_pleine';
  // Effet de personnage réutilisable à chaque tour (au lieu d'une fois par partie).
  chaque_tour?: boolean;
};

export type RegleEffet = Commun &
  (
    | { type: 'moyenne'; valeur: number; joueur: Camp }
    | { type: 'fixer_moyenne'; valeur: number; joueur: Camp }
    | { type: 'rapprocher_moyenne'; valeur: number; joueur: Camp }
    | { type: 'actions'; valeur: number; joueur: Camp; quand: 'maintenant' | 'prochain_tour' }
    | { type: 'degats'; valeur: number; cible: Cible }
    | { type: 'degats_de'; faces: number; cible: Cible }
    | { type: 'tuer'; cible: Cible }
    | { type: 'stats'; vie: number; attaque: number; cible: Cible }
    | { type: 'fixer_stats'; vie: number; attaque: number; cible: Cible }
    | { type: 'piocher'; nombre: number }
    | { type: 'defausser_main'; nombre: number }
    | { type: 'bloquer_attaque'; tours: number; cible: Cible }
    | { type: 'endormir'; tours: number; cible: Cible }
    | { type: 'immuniser'; tours: number; cible: Cible }
    | { type: 'sans_effet'; tours: number; cible: Cible }
    | { type: 'retirer_malus'; cible: CibleCarte }
    | { type: 'retour_main'; cible: CibleCarte }
    | { type: 'echanger'; cible: CibleCarte }
    | { type: 'copier'; cible: CibleCarte }
    | { type: 'retirer_doublons' }
    | { type: 'chercher' }
    | { type: 'recuperer' }
    | { type: 'passer_tour' }
    | { type: 'geler_moyenne'; tours: number }
    | { type: 'bloquer_effets_profs'; tours: number }
    | { type: 'effet_du_deck' }
    | { type: 'vol_de_vie'; cible: Cible }
    | { type: 'attaque_couteuse'; actions: number }
    | { type: 'voir_main' }
    | { type: 'seule_attaquante'; tours: number; cible: CibleCarte }
    | { type: 'hasard'; options: RegleEffet[] }
    | { type: 'plusieurs'; effets: RegleEffet[] }
    | { type: 'choix'; options: RegleEffet[] }
    // Réactions : jouées pendant le tour adverse, en réponse à un effet ou un sort adverse.
    | { type: 'annuler_effet' }
    | { type: 'attenuer'; moyenne: number; actions: number; cartes: number }
    | { type: 'condamner_lanceur'; tours: number }
    // Effets permanents : ils agissent tout seuls tant que la carte est posée, sans se jouer.
    | { type: 'attaque_de'; faces: number }
  );

export type TypeEffet = RegleEffet['type'];

// Effets qui se jouent en réaction à un effet adverse, jamais pendant son propre tour.
export const TYPES_REACTION = ['annuler_effet', 'attenuer', 'condamner_lanceur'] as const;
export type RegleReaction = Extract<RegleEffet, { type: (typeof TYPES_REACTION)[number] }>;

export function estReaction(regle: RegleEffet): regle is RegleReaction {
  return (TYPES_REACTION as readonly string[]).includes(regle.type);
}

// Effets permanents d'un personnage : ils ne se jouent pas, ils agissent tant que la carte est posée.
export const TYPES_PERMANENTS = ['attaque_de'] as const;

export function estPermanent(regle: RegleEffet): boolean {
  return (TYPES_PERMANENTS as readonly string[]).includes(regle.type);
}

// Pour chaque type : ses champs propres et la forme de chacun.
export type Forme = 'entier_non_nul' | 'entier_positif' | 'entier' | 'camp' | 'quand' | 'cible' | 'cible_carte' | 'liste';

export const FORMES: Record<TypeEffet, Record<string, Forme>> = {
  moyenne: { valeur: 'entier_non_nul', joueur: 'camp' },
  fixer_moyenne: { valeur: 'entier_positif', joueur: 'camp' },
  rapprocher_moyenne: { valeur: 'entier_positif', joueur: 'camp' },
  actions: { valeur: 'entier_non_nul', joueur: 'camp', quand: 'quand' },
  degats: { valeur: 'entier_positif', cible: 'cible' },
  degats_de: { faces: 'entier_positif', cible: 'cible' },
  tuer: { cible: 'cible' },
  stats: { vie: 'entier', attaque: 'entier', cible: 'cible' },
  fixer_stats: { vie: 'entier_positif', attaque: 'entier', cible: 'cible' },
  piocher: { nombre: 'entier_positif' },
  defausser_main: { nombre: 'entier_positif' },
  bloquer_attaque: { tours: 'entier_positif', cible: 'cible' },
  endormir: { tours: 'entier_positif', cible: 'cible' },
  immuniser: { tours: 'entier_positif', cible: 'cible' },
  sans_effet: { tours: 'entier_positif', cible: 'cible' },
  retirer_malus: { cible: 'cible_carte' },
  retour_main: { cible: 'cible_carte' },
  echanger: { cible: 'cible_carte' },
  copier: { cible: 'cible_carte' },
  retirer_doublons: {},
  chercher: {},
  recuperer: {},
  passer_tour: {},
  geler_moyenne: { tours: 'entier_positif' },
  bloquer_effets_profs: { tours: 'entier_positif' },
  effet_du_deck: {},
  vol_de_vie: { cible: 'cible' },
  attaque_couteuse: { actions: 'entier_positif' },
  voir_main: {},
  seule_attaquante: { tours: 'entier_positif', cible: 'cible_carte' },
  hasard: { options: 'liste' },
  plusieurs: { effets: 'liste' },
  choix: { options: 'liste' },
  annuler_effet: {},
  attenuer: { moyenne: 'entier_positif', actions: 'entier_positif', cartes: 'entier_positif' },
  condamner_lanceur: { tours: 'entier_positif' },
  attaque_de: { faces: 'entier_positif' },
};

const CHAMPS_COMMUNS = ['type', 'cout', 'puis_meurt', 'condition', 'chaque_tour'];

// La cible à choisir par le joueur pour cet effet, s'il y en a une ("soi" n'en demande pas).
export function cibleAChoisir(regle: RegleEffet): CibleCarte | null {
  if (regle.type === 'plusieurs') {
    for (const effet of regle.effets) {
      const cible = cibleAChoisir(effet);
      if (cible) return cible;
    }
    return null;
  }
  if ('cible' in regle && (CIBLES_CARTE as readonly string[]).includes(regle.cible) && regle.cible !== 'soi') {
    return regle.cible as CibleCarte;
  }
  return null;
}

type Objet = Record<string, unknown>;
const estObjet = (v: unknown): v is Objet => typeof v === 'object' && v !== null && !Array.isArray(v);
const recu = (v: unknown) => (v === undefined ? 'champ absent' : `reçu : ${JSON.stringify(v)}`);
const liste = (valeurs: readonly string[]) => valeurs.map((v) => `"${v}"`).join(', ');

function verifierForme(forme: Forme, valeur: unknown): string | null {
  const entier = typeof valeur === 'number' && Number.isInteger(valeur);
  switch (forme) {
    case 'entier':
      return entier ? null : 'doit être un nombre entier';
    case 'entier_non_nul':
      return entier && valeur !== 0 ? null : 'doit être un nombre entier différent de 0 (négatif pour un malus)';
    case 'entier_positif':
      return entier && (valeur as number) >= 1 ? null : "doit être un nombre entier d'au moins 1";
    case 'camp':
      return valeur === 'soi' || valeur === 'adverse' ? null : 'doit valoir "soi" ou "adverse"';
    case 'quand':
      return valeur === 'maintenant' || valeur === 'prochain_tour' ? null : 'doit valoir "maintenant" ou "prochain_tour"';
    case 'cible_carte':
      return (CIBLES_CARTE as readonly unknown[]).includes(valeur) ? null : `doit valoir ${liste(CIBLES_CARTE)}`;
    case 'cible':
      return (CIBLES_CARTE as readonly unknown[]).includes(valeur) || (ZONES as readonly unknown[]).includes(valeur)
        ? null
        : `doit valoir ${liste([...CIBLES_CARTE, ...ZONES])}`;
    case 'liste':
      return Array.isArray(valeur) && valeur.length >= 2 ? null : 'doit être une liste d’au moins 2 effets';
  }
}

// Valide la "regle" d'un effet ; les messages commencent par `prefixe` (fichier et carte).
export function validerRegle(regle: unknown, prefixe: string, erreurs: string[]): void {
  if (!estObjet(regle)) {
    erreurs.push(`${prefixe} : "regle" doit être un objet { "type": ... } (${recu(regle)}).`);
    return;
  }
  const type = regle.type as TypeEffet;
  const formes = FORMES[type];
  if (!formes) {
    erreurs.push(`${prefixe} : "type" doit valoir ${liste(Object.keys(FORMES))} (${recu(regle.type)}).`);
    return;
  }
  for (const [champ, forme] of Object.entries(formes)) {
    const probleme = verifierForme(forme, regle[champ]);
    if (probleme) erreurs.push(`${prefixe} : "${champ}" ${probleme} (${recu(regle[champ])}).`);
  }
  if (type === 'stats' && regle.vie === 0 && regle.attaque === 0) {
    erreurs.push(`${prefixe} : "vie" et "attaque" ne peuvent pas valoir 0 toutes les deux.`);
  }
  if (regle.cout !== undefined && !(typeof regle.cout === 'number' && Number.isInteger(regle.cout) && regle.cout >= 0)) {
    erreurs.push(`${prefixe} : "cout" doit être un nombre entier d'au moins 0 (${recu(regle.cout)}).`);
  }
  if (regle.puis_meurt !== undefined && typeof regle.puis_meurt !== 'boolean') {
    erreurs.push(`${prefixe} : "puis_meurt" doit valoir true ou false (${recu(regle.puis_meurt)}).`);
  }
  if (regle.chaque_tour !== undefined && typeof regle.chaque_tour !== 'boolean') {
    erreurs.push(`${prefixe} : "chaque_tour" doit valoir true ou false (${recu(regle.chaque_tour)}).`);
  }
  if (regle.condition !== undefined && regle.condition !== 'salle_de_classe_adverse_pleine') {
    erreurs.push(`${prefixe} : "condition" doit valoir "salle_de_classe_adverse_pleine" (${recu(regle.condition)}).`);
  }
  const connus = [...CHAMPS_COMMUNS, ...Object.keys(formes)];
  for (const champ of Object.keys(regle)) {
    if (!connus.includes(champ)) {
      erreurs.push(`${prefixe} : champ "${champ}" inconnu pour un effet "${type}" (champs possibles : ${connus.join(', ')}).`);
    }
  }
  const champListe = type === 'plusieurs' ? 'effets' : 'options';
  if ((type === 'hasard' || type === 'plusieurs' || type === 'choix') && Array.isArray(regle[champListe])) {
    const sous = regle[champListe] as unknown[];
    const avant = erreurs.length;
    sous.forEach((effet, index) => validerRegle(effet, `${prefixe}, effet n°${index + 1}`, erreurs));
    if (erreurs.length > avant) return;
    if ((sous as RegleEffet[]).some(estReaction)) {
      erreurs.push(`${prefixe} : une réaction (${liste(TYPES_REACTION)}) ne peut pas être dans un "${type}".`);
    }
    if ((sous as RegleEffet[]).some(estPermanent)) {
      erreurs.push(`${prefixe} : un effet permanent (${liste(TYPES_PERMANENTS)}) ne peut pas être dans un "${type}".`);
    }
    const aCible = (sous as RegleEffet[]).filter((effet) => cibleAChoisir(effet) !== null).length;
    if ((type === 'hasard' || type === 'choix') && aCible > 0) {
      erreurs.push(`${prefixe} : les effets d'un "${type}" ne peuvent pas demander de choisir une carte.`);
    }
    if (type === 'plusieurs' && aCible > 1) {
      erreurs.push(`${prefixe} : un "plusieurs" ne peut demander de choisir qu'une seule carte.`);
    }
  }
}
