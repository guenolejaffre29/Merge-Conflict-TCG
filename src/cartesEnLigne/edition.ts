// Éditeur de cartes des admins, en logique pure : le formulaire d'une carte (brouillon), la carte
// qu'il donne (même forme que dans data/cartes/) et les textes des effets programmés.

import type { Cible, Forme, Personnage, Sort, TypeEffet } from '../donnees';
import { CATEGORIES_SORT, FORMES, TYPES_SORT } from '../donnees';
import type { CategorieSort, TypeSort } from '../donnees/types';

// Effet programmé en cours d'écriture : les nombres mal tapés restent en texte, la validation
// des données les signale.
export type BrouillonRegle = { type: TypeEffet } & Record<string, unknown>;

export type BrouillonPersonnage = {
  genre: 'personnage';
  id: string;
  nom: string;
  description: string;
  // Texte du champ : vide tant que la valeur n'est pas décidée.
  vie: string;
  attaque: string;
  raretes: string[];
  // Matière enseignée (combos de la salle de classe) ; vide : aucune.
  matiere: string;
  aEffet: boolean;
  nomEffet: string;
  texteEffet: string;
  regle: BrouillonRegle | null;
};

export type BrouillonSort = {
  genre: 'sort';
  id: string;
  nom: string;
  categorie: CategorieSort;
  type: TypeSort | null;
  effet: string;
  regle: BrouillonRegle | null;
};

export type Brouillon = BrouillonPersonnage | BrouillonSort;

const texteDe = (valeur: number | null) => (valeur === null ? '' : String(valeur));

// Nombre tapé dans un champ : vide → null, entier → nombre, sinon le texte (refusé à la validation).
export function nombreSaisi(texte: string): number | string | null {
  const propre = texte.trim();
  if (propre === '') return null;
  return /^-?\d+$/.test(propre) ? Number(propre) : propre;
}

export function brouillonDePersonnage(p: Personnage): BrouillonPersonnage {
  return {
    genre: 'personnage',
    id: p.id,
    nom: p.nom,
    description: p.description ?? '',
    vie: texteDe(p.vie),
    attaque: texteDe(p.attaque),
    raretes: [...p.raretes],
    matiere: p.matiere ?? '',
    aEffet: p.effet !== null,
    nomEffet: p.effet?.nom ?? '',
    texteEffet: p.effet?.texte ?? '',
    regle: p.effet?.regle ? (JSON.parse(JSON.stringify(p.effet.regle)) as BrouillonRegle) : null,
  };
}

export function brouillonDeSort(s: Sort): BrouillonSort {
  return {
    genre: 'sort',
    id: s.id,
    nom: s.nom,
    categorie: s.categorie,
    type: s.type,
    effet: s.effet ?? '',
    regle: s.regle ? (JSON.parse(JSON.stringify(s.regle)) as BrouillonRegle) : null,
  };
}

export function nouveauPersonnage(id: string, raretes: string[]): BrouillonPersonnage {
  return {
    genre: 'personnage',
    id,
    nom: '',
    description: '',
    vie: '',
    attaque: '',
    raretes,
    matiere: '',
    aEffet: false,
    nomEffet: '',
    texteEffet: '',
    regle: null,
  };
}

export function nouveauSort(id: string): BrouillonSort {
  return { genre: 'sort', id, nom: '', categorie: CATEGORIES_SORT[0], type: TYPES_SORT[0], effet: '', regle: null };
}

// Carte donnée par le brouillon, champ pour champ comme dans data/cartes/ (à valider ensuite).
// `ordreRaretes` : noms des raretés dans l'ordre de data/boosters.json.
export function carteDuBrouillon(b: Brouillon, ordreRaretes: string[]): Record<string, unknown> {
  if (b.genre === 'personnage') {
    return {
      id: b.id,
      nom: b.nom.trim(),
      vie: nombreSaisi(b.vie),
      attaque: nombreSaisi(b.attaque),
      effet: b.aEffet
        ? {
            nom: b.nomEffet.trim(),
            texte: b.texteEffet.trim() || null,
            ...(b.regle ? { regle: b.regle } : {}),
          }
        : null,
      raretes: [...b.raretes].sort((a, c) => rang(a, ordreRaretes) - rang(c, ordreRaretes)),
      description: b.description.trim() || null,
      ...(b.matiere.trim() ? { matiere: b.matiere.trim() } : {}),
    };
  }
  return {
    id: b.id,
    nom: b.nom.trim(),
    categorie: b.categorie,
    effet: b.effet.trim() || null,
    type: b.type,
    ...(b.regle ? { regle: b.regle } : {}),
  };
}

function rang(rarete: string, ordre: string[]): number {
  const i = ordre.indexOf(rarete);
  return i < 0 ? ordre.length : i;
}

// Identifiant d'une nouvelle carte, tiré de son nom (« Général Kamp » → « general-kamp »).
export function idDepuisNom(nom: string, pris: ReadonlySet<string>): string {
  const base =
    nom
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'carte';
  if (!pris.has(base)) return base;
  let n = 2;
  while (pris.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

// Erreur de validation sans le nom du fichier (l'admin n'édite pas de fichier).
export function messageErreur(erreur: string): string {
  return erreur.replace(/^data\/cartes\/(personnages|sorts)\.json, /, '');
}

// Valeur de départ d'un champ quand on choisit un type d'effet.
const DEPART: Record<Forme, unknown> = {
  entier_non_nul: 1,
  entier_positif: 1,
  entier: 0,
  camp: 'adverse',
  quand: 'maintenant',
  cible: 'carte_adverse',
  cible_carte: 'carte_adverse',
  liste: [],
};

// Effet d'un nouveau type ; garde les options communes (coût, licenciement…) de l'ancien.
export function changerType(ancienne: BrouillonRegle | null, type: TypeEffet): BrouillonRegle {
  const regle: BrouillonRegle = { type };
  for (const champ of ['cout', 'puis_meurt', 'condition', 'chaque_tour']) {
    if (ancienne?.[champ] !== undefined) regle[champ] = ancienne[champ];
  }
  for (const [champ, forme] of Object.entries(FORMES[type])) {
    regle[champ] =
      ancienne && ancienne[champ] !== undefined && memeForme(ancienne.type, champ, forme)
        ? ancienne[champ]
        : DEPART[forme];
  }
  if (type === 'stats') regle.vie = 1;
  return regle;
}

function memeForme(type: TypeEffet, champ: string, forme: Forme): boolean {
  return FORMES[type][champ] === forme;
}

// Option commune : la retire quand elle vaut sa valeur par défaut.
export function avecOption(regle: BrouillonRegle, champ: string, valeur: unknown): BrouillonRegle {
  const copie: BrouillonRegle = { ...regle };
  if (valeur === undefined || valeur === null || valeur === false) delete copie[champ];
  else copie[champ] = valeur;
  return copie;
}

export const TYPES_EFFET = Object.keys(FORMES) as TypeEffet[];

export const LIBELLES_EFFETS: Record<TypeEffet, { nom: string; aide: string }> = {
  moyenne: { nom: 'Moyenne', aide: 'Ajoute ou retire des points de moyenne' },
  fixer_moyenne: { nom: 'Fixer la moyenne', aide: 'Met la moyenne à une valeur' },
  rapprocher_moyenne: {
    nom: 'Rapprocher la moyenne',
    aide: 'La moyenne se rapproche de la valeur de la moitié de l’écart, arrondie à l’inférieur',
  },
  actions: { nom: 'Actions', aide: 'Actions en plus ou en moins' },
  degats: { nom: 'Dégâts', aide: 'Enlève des points de vie' },
  degats_de: { nom: 'Dégâts au dé', aide: 'Lance un dé et enlève autant de points de vie' },
  tuer: { nom: 'Tuer', aide: 'Envoie la carte au licenciement' },
  stats: { nom: 'Vie et attaque', aide: 'Ajoute ou retire de la vie et de l’attaque' },
  fixer_stats: { nom: 'Fixer vie et attaque', aide: 'Met la vie et l’attaque à ces valeurs' },
  piocher: { nom: 'Piocher', aide: 'Pioche des cartes' },
  defausser_main: { nom: 'Défausser la main', aide: 'L’adversaire défausse des cartes de sa main, au hasard' },
  bloquer_attaque: { nom: 'Bloquer l’attaque', aide: 'Les cartes visées ne peuvent pas attaquer' },
  endormir: { nom: 'Endormir', aide: 'Les cartes visées ne peuvent pas attaquer, mais se réveillent si on les attaque' },
  immuniser: { nom: 'Immuniser', aide: 'Les cartes visées sont immunisées' },
  sans_effet: { nom: 'Sans effet', aide: 'Les cartes visées ne peuvent pas utiliser leur effet' },
  retirer_malus: { nom: 'Retirer les malus', aide: 'Retire les états négatifs de la carte' },
  retour_main: { nom: 'Retour en main', aide: 'Renvoie la carte dans la main, remise à neuf' },
  echanger: { nom: 'Changer de salle', aide: 'La carte passe dans l’autre salle, en échangeant sa place si besoin' },
  copier: { nom: 'Copier', aide: 'Une copie de la carte arrive dans sa salle des profs' },
  retirer_doublons: { nom: 'Retirer les doublons', aide: 'Les cartes en double du plateau adverse sont licenciées' },
  chercher: { nom: 'Chercher', aide: 'Prend le premier personnage de sa pioche' },
  recuperer: { nom: 'Récupérer', aide: 'Reprend la dernière carte de son licenciement' },
  passer_tour: { nom: 'Passer le tour', aide: 'L’adversaire saute son prochain tour' },
  geler_moyenne: { nom: 'Geler la moyenne', aide: 'La moyenne adverse ne peut pas monter' },
  bloquer_effets_profs: {
    nom: 'Bloquer les effets',
    aide: 'L’adversaire ne peut pas utiliser les effets de sa salle des profs',
  },
  effet_du_deck: { nom: 'Effet du deck', aide: 'Joue l’effet d’un personnage de son deck tiré au hasard' },
  vol_de_vie: { nom: 'Vol de vie', aide: 'Quand la carte attaque, on gagne la moitié des dégâts en moyenne' },
  attaque_couteuse: { nom: 'Attaque coûteuse', aide: 'La prochaine attaque adverse coûte plus d’actions' },
  voir_main: { nom: 'Voir la main', aide: 'Montre la main adverse pendant ce tour' },
  seule_attaquante: { nom: 'Seule attaquante', aide: 'L’adversaire ne peut attaquer qu’avec la carte visée' },
  hasard: { nom: 'Au hasard', aide: 'Un effet tiré au hasard dans la liste' },
  plusieurs: { nom: 'Plusieurs', aide: 'Tous les effets de la liste, dans l’ordre' },
  choix: { nom: 'Au choix', aide: 'Le joueur choisit un effet de la liste' },
  annuler_effet: { nom: 'Annuler (réaction)', aide: 'Annule l’effet ou le sort adverse' },
  attenuer: { nom: 'Atténuer (réaction)', aide: 'Réduit les pertes causées par l’effet adverse' },
  condamner_lanceur: { nom: 'Condamner (réaction)', aide: 'Le lanceur meurt dès qu’il est attaqué' },
  attaque_de: { nom: 'Attaque au dé (permanent)', aide: 'Chaque attaque de la carte fait un dé de dégâts, plus ses bonus' },
};

export const LIBELLES_CIBLES: Record<Cible, string> = {
  soi: 'Elle-même',
  carte_adverse: 'Une carte adverse',
  carte_adverse_classe: 'Une carte adverse en classe',
  carte_adverse_profs: 'Une carte adverse en salle des profs',
  carte_alliee: 'Une de ses cartes',
  carte_alliee_classe: 'Une de ses cartes en classe',
  carte_alliee_profs: 'Une de ses cartes en salle des profs',
  salle_de_classe_adverse: 'Toute la classe adverse',
  salle_de_classe_alliee: 'Toute sa classe',
  salle_des_profs_alliee: 'Toute sa salle des profs',
  voisines: 'Ses voisines',
  toutes_les_salles: 'Toutes les cartes posées',
  isolees_alliees: 'Ses cartes isolées en classe',
  carte_adverse_au_hasard: 'Une carte adverse au hasard',
};

export const LIBELLES_CHAMPS: Record<string, string> = {
  valeur: 'Valeur',
  joueur: 'Qui',
  quand: 'Quand',
  cible: 'Cible',
  faces: 'Faces du dé',
  vie: 'Vie',
  attaque: 'Attaque',
  nombre: 'Nombre de cartes',
  tours: 'Tours',
  moyenne: 'Moyenne',
  actions: 'Actions',
  cartes: 'Points par carte',
  options: 'Effets possibles',
  effets: 'Effets',
};

export const LIBELLES_TYPES_SORT: Record<TypeSort, string> = {
  bonus: 'Bonus',
  malus: 'Malus',
  au_choix: 'Au choix',
};

// Pour l'aperçu : la carte du brouillon, avec ses nombres mal tapés laissés vides.
export function carteAffichable(b: Brouillon, ordreRaretes: string[]): Personnage | Sort {
  const carte = carteDuBrouillon(b, ordreRaretes);
  if (b.genre === 'sort') return carte as Sort;
  const nombre = (v: unknown) => (typeof v === 'number' ? v : null);
  return { ...(carte as Personnage), vie: nombre(carte.vie), attaque: nombre(carte.attaque) };
}
