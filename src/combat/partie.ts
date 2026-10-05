// Moteur de partie en logique pure (sans interface) : plateau, circulation des cartes,
// tours, actions, attaques, effets des personnages et sorts, victoire.
// Règles : docs/regles.md ; réglages : data/regles.json ; effets : champ "regle" de data/cartes/.

import { estPermanent, estReaction, type Evenement, type Personnage, type RegleEffet, type Regles, type Sort } from '../donnees';
import { appliquerEffet, ciblesPossibles, conditionRemplie, estImmunisee, reactionUtile, resoudreReaction } from './effets';

export type Aleatoire = () => number;

// Tour de fin d'un état qui dure tant que la carte reste posée.
export const POUR_TOUJOURS = 1_000_000_000;

// État temporaire posé sur une carte par un effet, actif tant que partie.tour < jusquAuTour.
export type EtatCarte = {
  // condamnee : la carte meurt dès qu'elle est attaquée (Général Kamp) ;
  // vol_de_vie : quand elle attaque, son joueur gagne la moitié des dégâts en moyenne.
  genre: 'endormie' | 'immunisee' | 'sans_effet' | 'condamnee' | 'vol_de_vie';
  jusquAuTour: number;
  // Carte à l'origine de l'état (null pour un sort) : l'état s'arrête si elle part au licenciement.
  source: string | null;
  // Endormie : la carte se réveille si elle est attaquée (Le Sommier).
  reveil?: boolean;
};

// État temporaire posé sur un joueur par un effet.
export type EtatJoueur = {
  // attaque_couteuse : sa prochaine attaque coûte `valeur` actions (Eduroam) ;
  // main_adverse_visible : il voit la main adverse (Reda) ;
  // attaquante_designee : seule la carte `carte` peut attaquer (Gaynolé).
  genre: 'moyenne_gelee' | 'effets_profs_bloques' | 'attaque_couteuse' | 'main_adverse_visible' | 'attaquante_designee';
  jusquAuTour: number;
  source: string | null;
  valeur?: number;
  carte?: string;
};

// Un exemplaire de carte pendant une partie. `uid` distingue deux exemplaires de la même carte.
export type CarteEnJeu = {
  uid: string;
  idCarte: string;
  nom: string;
  genre: 'personnage' | 'sort';
  vie: number;
  attaque: number;
  // Valeurs d'origine, retrouvées quand la carte revient en main.
  vieBase: number;
  attaqueBase: number;
  // Vrai si la carte a déjà attaqué pendant ce tour.
  aAttaque: boolean;
  // Effet programmé de la carte (null si elle n'en a pas, ou s'il n'est pas encore programmé).
  regle: RegleEffet | null;
  nomEffet: string | null;
  // Un effet de personnage ne sert qu'une fois par partie.
  effetUtilise: boolean;
  etats: EtatCarte[];
  // Matière du prof (combos de la salle de classe), null s'il n'en a pas.
  matiere?: string | null;
};

export type Joueur = {
  moyenne: number;
  pioche: CarteEnJeu[];
  main: CarteEnJeu[];
  salleDesProfs: CarteEnJeu[];
  // Une case par place de la salle de classe ; null quand la place est libre.
  salleDeClasse: (CarteEnJeu | null)[];
  licenciement: CarteEnJeu[];
  // Vrai tant que le joueur n'a posé aucune carte : la première est gratuite.
  premierePoseGratuite: boolean;
  // Actions en plus (ou en moins) au début de son prochain tour.
  actionsProchainTour: number;
  // Vrai si son prochain tour est sauté.
  passeProchainTour: boolean;
  etats: EtatJoueur[];
  // Tasses de café : chacune paie l'effet d'un prof à la place d'une action.
  cafe?: number;
  // Dernière semaine où il a reçu sa tasse du calendrier (pour ne pas la donner deux fois).
  cafeSemaine?: number;
  // Actions gardées de son dernier tour (heures sup), ajoutées au début du prochain.
  heuresSup?: number;
  // Vrai une fois son UE validée (matières) : elle ne rapporte qu'une fois.
  ueValidee?: boolean;
};

// Événement du calendrier prévu pour une semaine de la partie.
export type EvenementPrevu = { semaine: number; id: string };

// Effet ou sort adverse joué mais pas encore appliqué : `joueur` peut y réagir.
export type ReactionEnAttente = {
  joueur: 0 | 1;
  genre: 'effet' | 'sort';
  // Copie de la carte qui a lancé l'effet, au moment où il a été joué.
  source: CarteEnJeu;
  cible?: string;
  option?: number;
};

export type Partie = {
  regles: Regles;
  joueurs: [Joueur, Joueur];
  // Indice (0 ou 1) du joueur dont c'est le tour.
  actif: 0 | 1;
  tour: number;
  actionsRestantes: number;
  vainqueur: 0 | 1 | null;
  // Effet adverse en attente d'une réaction, ou null.
  reaction: ReactionEnAttente | null;
  // État du générateur pseudo-aléatoire, pour les effets au hasard (reproductible).
  hasard: number;
  // Compteur pour nommer les copies de cartes.
  copies: number;
  // Joueur qui a commencé la partie.
  premier?: 0 | 1;
  // Événements du calendrier tirés en début de partie, dans l'ordre des semaines.
  calendrier?: EvenementPrevu[];
  // Comment la partie s'est terminée aux partiels, pour l'écran de fin.
  finAuxPartiels?: boolean;
  // Ce qui s'est passé, du plus ancien au plus récent, pour l'affichage.
  journal: string[];
};

export type Action =
  | { type: 'poser'; carte: string }
  | { type: 'avancer'; carte: string; place: number }
  | { type: 'attaquer'; carte: string; cible: string | 'moyenne' }
  // `option` : l'effet choisi, pour un effet « choix » (indice dans sa liste).
  | { type: 'effet'; carte: string; cible?: string; option?: number }
  | { type: 'sort'; carte: string; cible?: string; option?: number }
  // Pendant une réaction en attente, seul le joueur visé joue : il réagit avec une carte ou laisse passer.
  | { type: 'reagir'; carte: string }
  | { type: 'laisser_passer' }
  | { type: 'piocher' }
  | { type: 'finir_tour' };

export type CatalogueCartes = {
  personnages: Personnage[];
  sorts: Sort[];
};

export type ResultatAction = { ok: true; partie: Partie } | { ok: false; erreur: string };

// Mélange de Fisher-Yates, avec le hasard fourni.
export function melanger<T>(liste: T[], aleatoire: Aleatoire): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(aleatoire() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

// Nombre pseudo-aléatoire entre 0 et 1 tiré de l'état de la partie (mulberry32), qui avance.
export function tirerHasard(partie: Partie): number {
  partie.hasard = (partie.hasard + 0x6d2b79f5) >>> 0;
  let t = partie.hasard;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// Crée l'exemplaire `uid` d'une carte du catalogue.
export function creerCarte(idCarte: string, catalogue: CatalogueCartes, uid: string): CarteEnJeu {
  const commun = { uid, idCarte, aAttaque: false, effetUtilise: false, etats: [] };
  const personnage = catalogue.personnages.find((p) => p.id === idCarte);
  if (personnage) {
    if (personnage.vie === null || personnage.attaque === null) {
      throw new Error(`${personnage.nom} n'a pas encore de vie et d'attaque : elle ne peut pas être jouée.`);
    }
    return {
      ...commun,
      nom: personnage.nom,
      genre: 'personnage',
      vie: personnage.vie,
      attaque: personnage.attaque,
      vieBase: personnage.vie,
      attaqueBase: personnage.attaque,
      regle: personnage.effet?.regle ?? null,
      nomEffet: personnage.effet?.nom ?? null,
      matiere: personnage.matiere ?? null,
    };
  }
  const sort = catalogue.sorts.find((s) => s.id === idCarte);
  if (sort) {
    return { ...commun, nom: sort.nom, genre: 'sort', vie: 0, attaque: 0, vieBase: 0, attaqueBase: 0, regle: sort.regle ?? null, nomEffet: sort.nom };
  }
  throw new Error(`La carte « ${idCarte} » n'existe pas.`);
}

export function creerPartie(options: {
  decks: [string[], string[]];
  catalogue: CatalogueCartes;
  regles: Regles;
  aleatoire: Aleatoire;
}): Partie {
  const { decks, catalogue, regles, aleatoire } = options;
  const joueurs = decks.map((ids, indice): Joueur => {
    const cartes = ids.map((idCarte, index) => creerCarte(idCarte, catalogue, `j${indice}-${index}`));
    const pioche = melanger(cartes, aleatoire);
    return {
      moyenne: regles.moyenne_depart,
      main: pioche.splice(0, regles.main_depart),
      pioche,
      salleDesProfs: [],
      salleDeClasse: Array.from({ length: regles.places_salle_de_classe }, () => null),
      licenciement: [],
      premierePoseGratuite: true,
      actionsProchainTour: 0,
      passeProchainTour: false,
      etats: [],
      cafe: 0,
      heuresSup: 0,
    };
  }) as [Joueur, Joueur];
  const actif: 0 | 1 = aleatoire() < 0.5 ? 0 : 1;
  const hasard = Math.floor(aleatoire() * 4294967296);
  // Le joueur qui commence en second a des actions en plus à son premier tour.
  const bonus = regles.second_joueur?.actions ?? 0;
  if (bonus > 0) joueurs[actif === 0 ? 1 : 0].heuresSup = bonus;
  return {
    regles,
    joueurs,
    actif,
    tour: 1,
    actionsRestantes: regles.actions_par_tour,
    vainqueur: null,
    reaction: null,
    hasard,
    copies: 0,
    premier: actif,
    calendrier: tirerCalendrier(regles, aleatoire),
    journal: [`Le joueur ${actif + 1} commence.`],
  };
}

// Règles sans les réglages facultatifs (partiels, calendrier, café, heures sup, premier tour sans
// attaque, matières) : celles de la partie guidée, dont le déroulé est écrit à l'avance.
export function reglesDeBase(regles: Regles): Regles {
  const { partiels, calendrier, cafe, heures_sup, tours_sans_attaque, matieres, second_joueur, cout_licenciement, ...base } = regles;
  return base;
}

// Semaine d'un tour : une semaine = un tour de chaque joueur.
export function semaineDuTour(tour: number): number {
  return Math.ceil(tour / 2);
}

// Mort subite : à partir de la semaine des partiels, chaque attaque licencie la carte visée.
export function enMortSubite(partie: Partie): boolean {
  const partiels = partie.regles.partiels;
  return !!partiels?.mort_subite && semaineDuTour(partie.tour) >= partiels.semaines;
}

// Événements du calendrier : un toutes les `tous_les` semaines (avant les partiels s'il y en a),
// tirés sans remise tant qu'il en reste.
export function tirerCalendrier(regles: Regles, aleatoire: Aleatoire): EvenementPrevu[] {
  const cal = regles.calendrier;
  if (!cal) return [];
  const derniere = regles.partiels?.semaines ?? 30;
  const prevus: EvenementPrevu[] = [];
  let reste: Evenement[] = [];
  for (let semaine = cal.tous_les; semaine <= derniere; semaine += cal.tous_les) {
    if (reste.length === 0) reste = [...cal.evenements];
    const [ev] = reste.splice(Math.floor(aleatoire() * reste.length), 1);
    prevus.push({ semaine, id: ev.id });
  }
  return prevus;
}

// Événement de la semaine en cours, ou null.
export function evenementEnCours(partie: Partie): Evenement | null {
  const semaine = semaineDuTour(partie.tour);
  const prevu = partie.calendrier?.find((e) => e.semaine === semaine);
  return (prevu && partie.regles.calendrier?.evenements.find((e) => e.id === prevu.id)) ?? null;
}

// Prochain événement du calendrier (celui en cours compris), avec sa semaine, ou null.
export function prochainEvenement(partie: Partie): { semaine: number; evenement: Evenement } | null {
  const semaine = semaineDuTour(partie.tour);
  const prevu = partie.calendrier?.find((e) => e.semaine >= semaine);
  const evenement = prevu && partie.regles.calendrier?.evenements.find((e) => e.id === prevu.id);
  return prevu && evenement ? { semaine: prevu.semaine, evenement } : null;
}

// Vrai si le joueur voit la main adverse (effet de Reda ou journée portes ouvertes).
export function mainAdverseVisible(partie: Partie, indice: 0 | 1): boolean {
  return Boolean(evenementEnCours(partie)?.regle.mains_visibles) || joueurAEtat(partie, partie.joueurs[indice], 'main_adverse_visible');
}

// Attaque d'une carte avec le bonus de matière : +bonus si un voisin de salle de classe
// enseigne la même matière.
export function attaqueAvecMatiere(partie: Partie, joueur: Joueur, carte: CarteEnJeu): number {
  return carte.attaque + bonusDeMatiere(partie, joueur, carte);
}

export function bonusDeMatiere(partie: Partie, joueur: Joueur, carte: CarteEnJeu): number {
  const reglage = partie.regles.matieres;
  if (!reglage || !carte.matiere) return 0;
  const place = joueur.salleDeClasse.findIndex((c) => c?.uid === carte.uid);
  if (place < 0) return 0;
  const voisins = [joueur.salleDeClasse[place - 1], joueur.salleDeClasse[place + 1]];
  return voisins.some((v) => v?.matiere === carte.matiere) ? reglage.bonus_attaque : 0;
}

export function adversaire(partie: Partie): 0 | 1 {
  return partie.actif === 0 ? 1 : 0;
}

// Joueur qui doit choisir la prochaine action : celui qui peut réagir, sinon le joueur actif.
export function joueurQuiJoue(partie: Partie): 0 | 1 {
  return partie.reaction?.joueur ?? partie.actif;
}

function trouver(liste: (CarteEnJeu | null)[], uid: string): CarteEnJeu | undefined {
  return liste.find((carte): carte is CarteEnJeu => carte?.uid === uid);
}

// Cartes posées sur le plateau d'un joueur (salle de classe puis salle des profs).
export function cartesDuPlateau(joueur: Joueur): CarteEnJeu[] {
  return [...joueur.salleDeClasse.filter((c): c is CarteEnJeu => c !== null), ...joueur.salleDesProfs];
}

export function aEtat(partie: Partie, carte: CarteEnJeu, genre: EtatCarte['genre']): boolean {
  return carte.etats.some((etat) => etat.genre === genre && partie.tour < etat.jusquAuTour);
}

export function joueurAEtat(partie: Partie, joueur: Joueur, genre: EtatJoueur['genre']): boolean {
  return etatDuJoueur(partie, joueur, genre) !== undefined;
}

export function etatDuJoueur(partie: Partie, joueur: Joueur, genre: EtatJoueur['genre']): EtatJoueur | undefined {
  return joueur.etats.find((etat) => etat.genre === genre && partie.tour < etat.jusquAuTour);
}

// Dégâts d'une attaque de la carte : son attaque, ou un dé (Roirand) plus ce qu'elle a gagné ou perdu,
// plus le bonus de matière et celui de l'événement de la semaine.
function degatsDAttaque(partie: Partie, joueur: Joueur, carte: CarteEnJeu): number {
  const bonus = bonusDeMatiere(partie, joueur, carte) + (evenementEnCours(partie)?.regle.attaque_bonus ?? 0);
  if (carte.regle?.type !== 'attaque_de') return carte.attaque + bonus;
  const de = 1 + Math.floor(tirerHasard(partie) * carte.regle.faces);
  partie.journal.push(`Le dé à ${carte.regle.faces} faces de ${carte.nom} donne ${de}.`);
  return Math.max(0, de + carte.attaque - carte.attaqueBase + bonus);
}

// Vrai si l'effet de ce prof sera payé par une tasse de café plutôt que par des actions.
export function payeAuCafe(partie: Partie, joueur: Joueur, carte: CarteEnJeu | undefined): boolean {
  return Boolean(partie.regles.cafe && carte && (joueur.cafe ?? 0) >= 1);
}

// Carte qui attaque avec un dé : elle peut attaquer même sans attaque de base.
export function attaqueAuDe(carte: CarteEnJeu): number | null {
  return carte.regle?.type === 'attaque_de' ? carte.regle.faces : null;
}

function coute(partie: Partie, action: Action): number {
  const joueur = partie.joueurs[partie.actif];
  if (action.type === 'finir_tour') return 0;
  if (action.type === 'poser' && joueur.premierePoseGratuite) return 0;
  if (action.type === 'sort') return trouver(joueur.main, action.carte)?.regle?.cout ?? 1;
  if (action.type === 'effet') {
    const carte = trouver(cartesDuPlateau(joueur), action.carte);
    return payeAuCafe(partie, joueur, carte) ? 0 : (carte?.regle?.cout ?? 1);
  }
  if (action.type === 'attaquer') return etatDuJoueur(partie, joueur, 'attaque_couteuse')?.valeur ?? 1;
  return 1;
}

// Vérifie la cible d'un effet ou d'un sort (et l'effet choisi pour un « choix »).
function raisonCible(
  partie: Partie,
  regle: RegleEffet,
  source: CarteEnJeu,
  cible: string | undefined,
  option: number | undefined,
): string | null {
  if (estReaction(regle)) return `${source.nom} se joue en réaction à un effet adverse.`;
  if (!conditionRemplie(partie, regle)) return "La condition de l'effet n'est pas remplie.";
  if (regle.type === 'choix') {
    if (option === undefined) return "Choisis l'effet à appliquer.";
    if (!Number.isInteger(option) || option < 0 || option >= regle.options.length) return "Cet effet n'existe pas.";
  } else if (option !== undefined) {
    return "Cet effet ne demande pas de choisir.";
  }
  const possibles = ciblesPossibles(partie, regle, source);
  if (possibles === null) return cible === undefined ? null : 'Cet effet ne demande pas de cible.';
  if (possibles.length === 0) return "Aucune carte ne peut être visée par cet effet.";
  if (cible === undefined) return 'Choisis une carte à viser.';
  return possibles.some((c) => c.uid === cible) ? null : 'Cette carte ne peut pas être visée par cet effet.';
}

// Cartes avec lesquelles `indice` peut réagir à l'effet en attente : personnages posés
// (effet pas encore utilisé) et sorts en main, dont la réaction a un intérêt ici.
export function reactionsPossibles(partie: Partie, reaction: Omit<ReactionEnAttente, 'joueur'>, indice: 0 | 1): CarteEnJeu[] {
  const joueur = partie.joueurs[indice];
  const personnages = cartesDuPlateau(joueur).filter(
    (c) =>
      !c.effetUtilise &&
      !aEtat(partie, c, 'sans_effet') &&
      !(joueurAEtat(partie, joueur, 'effets_profs_bloques') && joueur.salleDesProfs.includes(c)),
  );
  const sorts = joueur.main.filter((c) => c.genre === 'sort');
  return [...personnages, ...sorts].filter(
    (c) => c.regle !== null && estReaction(c.regle) && reactionUtile(partie, c.regle, reaction),
  );
}

// Raison pour laquelle l'action est interdite, ou null si elle est permise.
export function raisonInterdite(partie: Partie, action: Action): string | null {
  if (partie.vainqueur !== null) return 'La partie est terminée.';
  if (partie.reaction) {
    if (action.type === 'laisser_passer') return null;
    if (action.type !== 'reagir') return `Le joueur ${partie.reaction.joueur + 1} doit d'abord réagir ou laisser passer.`;
    const possibles = reactionsPossibles(partie, partie.reaction, partie.reaction.joueur);
    return possibles.some((c) => c.uid === action.carte) ? null : 'Cette carte ne peut pas réagir à cet effet.';
  }
  if (action.type === 'reagir' || action.type === 'laisser_passer') return "Il n'y a aucun effet adverse auquel réagir.";
  const joueur = partie.joueurs[partie.actif];
  if (coute(partie, action) > partie.actionsRestantes) return 'Plus assez d’actions ce tour-ci.';
  switch (action.type) {
    case 'finir_tour':
      return null;
    case 'piocher':
      return joueur.pioche.length === 0 ? 'La pioche est vide.' : null;
    case 'poser': {
      const carte = trouver(joueur.main, action.carte);
      if (!carte) return "Cette carte n'est pas dans ta main.";
      if (carte.genre !== 'personnage') return 'Un sort se joue, il ne se pose pas.';
      if (joueur.salleDesProfs.length >= partie.regles.places_salle_des_profs) return 'La salle des profs est pleine.';
      return null;
    }
    case 'avancer': {
      if (!trouver(joueur.salleDesProfs, action.carte)) {
        return 'Seule une carte de la salle des profs peut avancer en salle de classe.';
      }
      if (!Number.isInteger(action.place) || action.place < 0 || action.place >= joueur.salleDeClasse.length) {
        return "Cette place n'existe pas.";
      }
      return joueur.salleDeClasse[action.place] ? 'Cette place est déjà prise.' : null;
    }
    case 'attaquer': {
      const attaquant = trouver(joueur.salleDeClasse, action.carte);
      if (!attaquant) return 'Seule une carte de la salle de classe peut attaquer.';
      const evenement = evenementEnCours(partie);
      if (evenement?.regle.attaques_interdites) return `Pas d'attaque cette semaine : ${evenement.nom}.`;
      if (partie.regles.tours_sans_attaque?.includes(partie.tour)) {
        return partie.tour <= 2 ? "Pas d'attaque à son premier tour." : "Pas d'attaque à ce tour-ci.";
      }
      if (attaqueAvecMatiere(partie, joueur, attaquant) <= 0 && attaqueAuDe(attaquant) === null) {
        return `${attaquant.nom} n'a pas d'attaque.`;
      }
      if (attaquant.aAttaque) return `${attaquant.nom} a déjà attaqué ce tour-ci.`;
      if (aEtat(partie, attaquant, 'endormie')) return `${attaquant.nom} ne peut pas attaquer ce tour-ci.`;
      const designee = etatDuJoueur(partie, joueur, 'attaquante_designee')?.carte;
      const seule = designee ? trouver(cartesDuPlateau(joueur), designee) : undefined;
      if (seule && seule.uid !== attaquant.uid) return `Seule ${seule.nom} peut attaquer pour l'instant.`;
      const defense = partie.joueurs[adversaire(partie)].salleDeClasse;
      if (action.cible === 'moyenne') {
        return defense.some(Boolean) ? "Il faut d'abord vider la salle de classe adverse." : null;
      }
      const cible = trouver(defense, action.cible);
      if (!cible) return "Cette cible n'est pas dans la salle de classe adverse.";
      return estImmunisee(partie, cible) ? `${cible.nom} est immunisée.` : null;
    }
    case 'effet': {
      const carte = trouver(cartesDuPlateau(joueur), action.carte);
      if (!carte) return "Seule une carte posée sur ton plateau peut utiliser son effet.";
      if (carte.effetUtilise) return `L'effet de ${carte.nom} a déjà servi pendant cette partie.`;
      if (!carte.regle) return `L'effet de ${carte.nom} n'est pas encore programmé.`;
      if (estPermanent(carte.regle)) return `L'effet de ${carte.nom} agit tout seul : il ne se joue pas.`;
      if (aEtat(partie, carte, 'sans_effet')) return `${carte.nom} ne peut pas utiliser son effet pour l'instant.`;
      if (joueurAEtat(partie, joueur, 'effets_profs_bloques') && trouver(joueur.salleDesProfs, carte.uid)) {
        return "Les effets de la salle des profs sont bloqués ce tour-ci.";
      }
      return raisonCible(partie, carte.regle, carte, action.cible, action.option);
    }
    case 'sort': {
      const carte = trouver(joueur.main, action.carte);
      if (!carte || carte.genre !== 'sort') return "Ce sort n'est pas dans ta main.";
      const evenement = evenementEnCours(partie);
      if (evenement?.regle.sorts_interdits) return `Pas de sort cette semaine : ${evenement.nom}.`;
      if (!carte.regle) return `L'effet de ${carte.nom} n'est pas encore programmé.`;
      return raisonCible(partie, carte.regle, carte, action.cible, action.option);
    }
  }
}

// Actions candidates pour un effet : une par cible possible (ou par option d'un « choix »), ou une seule.
function actionsEffet(partie: Partie, type: 'effet' | 'sort', carte: CarteEnJeu): Action[] {
  if (!carte.regle || estReaction(carte.regle) || estPermanent(carte.regle)) return [];
  if (carte.regle.type === 'choix') return carte.regle.options.map((_, option) => ({ type, carte: carte.uid, option }));
  const possibles = ciblesPossibles(partie, carte.regle, carte);
  if (possibles === null) return [{ type, carte: carte.uid }];
  return possibles.map((cible) => ({ type, carte: carte.uid, cible: cible.uid }));
}

// Toutes les actions permises au joueur actif.
export function actionsPossibles(partie: Partie): Action[] {
  if (partie.vainqueur !== null) return [];
  if (partie.reaction) {
    const reagir = reactionsPossibles(partie, partie.reaction, partie.reaction.joueur).map(
      (c): Action => ({ type: 'reagir', carte: c.uid }),
    );
    return [...reagir, { type: 'laisser_passer' }];
  }
  const joueur = partie.joueurs[partie.actif];
  const defense = partie.joueurs[adversaire(partie)].salleDeClasse;
  const candidates: Action[] = [
    ...joueur.main.map((c): Action => ({ type: 'poser', carte: c.uid })),
    ...joueur.salleDesProfs.flatMap((c) =>
      joueur.salleDeClasse.map((_, place): Action => ({ type: 'avancer', carte: c.uid, place })),
    ),
    ...joueur.salleDeClasse.flatMap((c) =>
      c
        ? [
            ...defense.flatMap((d): Action[] => (d ? [{ type: 'attaquer', carte: c.uid, cible: d.uid }] : [])),
            { type: 'attaquer', carte: c.uid, cible: 'moyenne' } as Action,
          ]
        : [],
    ),
    ...cartesDuPlateau(joueur).flatMap((c) => actionsEffet(partie, 'effet', c)),
    ...joueur.main.filter((c) => c.genre === 'sort').flatMap((c) => actionsEffet(partie, 'sort', c)),
    { type: 'piocher' },
    { type: 'finir_tour' },
  ];
  return candidates.filter((action) => raisonInterdite(partie, action) === null);
}

export function piocher(joueur: Joueur): CarteEnJeu | undefined {
  const carte = joueur.pioche.shift();
  if (carte) joueur.main.push(carte);
  return carte;
}

// Retire une carte du plateau et l'envoie au licenciement. Si elle était en salle de classe,
// la première carte de la salle des profs prend sa place gratuitement. Les états qu'elle
// avait posés s'arrêtent.
export function licencier(partie: Partie, indiceJoueur: 0 | 1, uid: string) {
  const joueur = partie.joueurs[indiceJoueur];
  let carte: CarteEnJeu | undefined;
  const place = joueur.salleDeClasse.findIndex((c) => c?.uid === uid);
  if (place >= 0) {
    carte = joueur.salleDeClasse[place]!;
    joueur.salleDeClasse[place] = null;
  } else {
    const index = joueur.salleDesProfs.findIndex((c) => c.uid === uid);
    if (index < 0) return;
    [carte] = joueur.salleDesProfs.splice(index, 1);
  }
  joueur.licenciement.push(carte);
  partie.journal.push(`${carte.nom} part au licenciement.`);
  if (partie.regles.cafe && carte.genre === 'personnage') donnerCafe(partie, indiceJoueur, 'pour se consoler');
  // Un prof licencié coûte de la moyenne à son joueur.
  const cout = partie.regles.cout_licenciement ?? 0;
  if (cout > 0 && carte.genre === 'personnage') changerMoyenne(partie, indiceJoueur, -cout);
  for (const j of partie.joueurs) {
    j.etats = j.etats.filter((etat) => etat.source !== uid);
    for (const c of [...cartesDuPlateau(j), ...j.main]) c.etats = c.etats.filter((etat) => etat.source !== uid);
  }
  if (place >= 0) {
    const remplacant = joueur.salleDesProfs.shift();
    if (remplacant) {
      joueur.salleDeClasse[place] = remplacant;
      partie.journal.push(`${remplacant.nom} prend sa place en salle de classe.`);
    }
  }
}

// Envoie au licenciement toutes les cartes sans vie, puis vérifie la victoire.
export function regler(partie: Partie) {
  for (const indice of [0, 1] as const) {
    for (const carte of cartesDuPlateau(partie.joueurs[indice])) {
      if (carte.vie <= 0) licencier(partie, indice, carte.uid);
    }
  }
  for (const indice of [0, 1] as const) validerUE(partie, indice);
  if (partie.vainqueur !== null) return;
  const actif = partie.actif;
  const autre = adversaire(partie);
  if (partie.joueurs[autre].moyenne < 1) partie.vainqueur = actif;
  else if (partie.joueurs[actif].moyenne < 1) partie.vainqueur = autre;
  if (partie.vainqueur !== null) partie.journal.push(`Le joueur ${partie.vainqueur + 1} gagne la partie.`);
}

// Donne une tasse de café au joueur, sans dépasser le maximum.
function donnerCafe(partie: Partie, indice: 0 | 1, raison: string) {
  const reglage = partie.regles.cafe;
  const joueur = partie.joueurs[indice];
  if (!reglage || (joueur.cafe ?? 0) >= reglage.max) return;
  joueur.cafe = (joueur.cafe ?? 0) + 1;
  partie.journal.push(`Le joueur ${indice + 1} prend un café ${raison} (${joueur.cafe}).`);
}

// Matière d'une UE validée si toute la salle de classe du joueur enseigne la même matière, sinon null.
export function matiereDeLaClasse(partie: Partie, joueur: Joueur): string | null {
  if (!partie.regles.matieres) return null;
  const matiere = joueur.salleDeClasse[0]?.matiere;
  return matiere && joueur.salleDeClasse.every((c) => c?.matiere === matiere) ? matiere : null;
}

function validerUE(partie: Partie, indice: 0 | 1) {
  const joueur = partie.joueurs[indice];
  const reglage = partie.regles.matieres;
  if (!reglage || joueur.ueValidee || partie.vainqueur !== null) return;
  const matiere = matiereDeLaClasse(partie, joueur);
  if (!matiere) return;
  joueur.ueValidee = true;
  partie.journal.push(`Le joueur ${indice + 1} valide son UE de ${matiere} !`);
  changerMoyenne(partie, indice, reglage.ue_validee);
}

// Fin du semestre : la meilleure moyenne gagne ; à égalité, celui qui a le plus de profs en salle
// de classe, puis sur tout le plateau, puis celui qui a commencé en second.
function passerLesPartiels(partie: Partie) {
  const [a, b] = partie.joueurs;
  const criteres = (j: Joueur) => [j.moyenne, j.salleDeClasse.filter(Boolean).length, cartesDuPlateau(j).length];
  const ca = criteres(a);
  const cb = criteres(b);
  const ecart = ca.map((v, i) => v - cb[i]).find((d) => d !== 0);
  const vainqueur: 0 | 1 = ecart === undefined ? (partie.premier === 0 ? 1 : 0) : ecart > 0 ? 0 : 1;
  partie.vainqueur = vainqueur;
  partie.finAuxPartiels = true;
  partie.journal.push(
    `Partiels ! Moyennes : ${a.moyenne} contre ${b.moyenne}. Le joueur ${vainqueur + 1} gagne la partie.`,
  );
}

// Change la moyenne d'un joueur ; une hausse est ignorée si sa moyenne est gelée.
export function changerMoyenne(partie: Partie, indiceJoueur: 0 | 1, valeur: number) {
  const joueur = partie.joueurs[indiceJoueur];
  if (valeur > 0 && joueurAEtat(partie, joueur, 'moyenne_gelee')) {
    partie.journal.push(`La moyenne du joueur ${indiceJoueur + 1} ne peut pas monter ce tour-ci.`);
    return;
  }
  joueur.moyenne += valeur;
  partie.journal.push(`Moyenne du joueur ${indiceJoueur + 1} : ${valeur > 0 ? '+' : ''}${valeur} (${joueur.moyenne}).`);
}

function commencerTour(partie: Partie, indice: 0 | 1) {
  partie.actif = indice;
  partie.tour += 1;
  const joueur = partie.joueurs[indice];
  const evenement = evenementEnCours(partie);
  const semaine = semaineDuTour(partie.tour);
  // L'événement s'annonce au premier tour de sa semaine.
  const annonce = evenement && `Semaine ${semaine} : ${evenement.nom}. ${evenement.texte}`;
  if (annonce && !partie.journal.includes(annonce)) partie.journal.push(annonce);
  const mortSubite = enMortSubite(partie) && `Semaine ${partie.regles.partiels!.semaines} : mort subite ! Chaque attaque licencie la carte visée.`;
  if (mortSubite && !partie.journal.includes(mortSubite)) partie.journal.push(mortSubite);
  partie.actionsRestantes = Math.max(
    0,
    partie.regles.actions_par_tour + joueur.actionsProchainTour + (joueur.heuresSup ?? 0) + (evenement?.regle.actions ?? 0),
  );
  joueur.actionsProchainTour = 0;
  joueur.heuresSup = 0;
  const cafe = partie.regles.cafe;
  if (cafe && semaine % cafe.tous_les === 0 && joueur.cafeSemaine !== semaine) {
    joueur.cafeSemaine = semaine;
    donnerCafe(partie, indice, 'à la machine');
  }
  if (evenement?.regle.soin) {
    for (const carte of cartesDuPlateau(joueur)) {
      if (carte.vie < carte.vieBase) carte.vie = Math.min(carte.vieBase, carte.vie + evenement.regle.soin);
    }
  }
  const autre = partie.joueurs[indice === 0 ? 1 : 0];
  if (evenement?.regle.pioche_moyenne_basse && joueur.moyenne < autre.moyenne) {
    for (let i = 0; i < evenement.regle.pioche_moyenne_basse; i++) piocher(joueur);
    partie.journal.push(`${evenement.nom} : le joueur ${indice + 1} pioche ${evenement.regle.pioche_moyenne_basse} cartes.`);
  }
  // Les effets « à chaque tour » (Roirand) redeviennent utilisables.
  for (const carte of cartesDuPlateau(joueur)) if (carte.regle?.chaque_tour) carte.effetUtilise = false;
  let pioches = 0;
  for (let i = 0; i < partie.regles.pioche_debut_tour; i++) if (piocher(joueur)) pioches++;
  partie.journal.push(
    `Tour ${partie.tour} : au joueur ${indice + 1}${pioches ? ` (pioche ${pioches} carte${pioches > 1 ? 's' : ''})` : ''}.`,
  );
  // Mort subite : chaque tour coûte de la moyenne, pour que la partie finisse.
  const perte = partie.regles.partiels?.perte_par_tour ?? 0;
  if (perte > 0 && enMortSubite(partie)) {
    partie.journal.push(`Mort subite : le joueur ${indice + 1} perd ${perte} de moyenne.`);
    changerMoyenne(partie, indice, -perte);
  }
}

// Lance un effet ou un sort : si l'adversaire peut y réagir, l'effet attend sa réponse ;
// sinon il s'applique tout de suite.
function lancer(partie: Partie, lance: Omit<ReactionEnAttente, 'joueur'>) {
  const autre = adversaire(partie);
  if (reactionsPossibles(partie, lance, autre).length > 0) {
    partie.reaction = { ...lance, joueur: autre, source: JSON.parse(JSON.stringify(lance.source)) };
    partie.journal.push(`Le joueur ${autre + 1} peut réagir.`);
    return;
  }
  resoudre(partie, { ...lance, joueur: autre }, null);
}

// Applique l'effet lancé, modifié par la réaction choisie (null : aucune réaction).
function resoudre(partie: Partie, lance: ReactionEnAttente, reponse: CarteEnJeu | null) {
  const regle = lance.source.regle!;
  const effet = regle.type === 'choix' ? regle.options[lance.option!] : regle;
  const reactionRegle = reponse?.regle && estReaction(reponse.regle) ? reponse.regle : null;
  if (reactionRegle?.type === 'annuler_effet') {
    partie.journal.push(`L'effet de ${lance.source.nom} est annulé.`);
    return;
  }
  // La source d'un effet de personnage est encore sur le plateau : on travaille sur elle.
  const source = (lance.genre === 'effet' && cartesDuPlateau(partie.joueurs[partie.actif]).find((c) => c.uid === lance.source.uid)) || lance.source;
  const attenuation = reactionRegle?.type === 'attenuer' ? { joueur: lance.joueur, ...reactionRegle } : undefined;
  appliquerEffet(partie, effet, source, lance.cible, attenuation);
  if (lance.genre === 'effet' && regle.puis_meurt) licencier(partie, partie.actif, source.uid);
  if (reactionRegle && reponse) resoudreReaction(partie, reactionRegle, reponse, lance);
}

// Applique l'action du joueur actif et renvoie la nouvelle partie ; la partie d'origine n'est pas modifiée.
export function jouer(partieActuelle: Partie, action: Action): ResultatAction {
  const raison = raisonInterdite(partieActuelle, action);
  if (raison) return { ok: false, erreur: raison };
  // L'état ne contient que des données simples : une copie JSON suffit.
  const partie: Partie = JSON.parse(JSON.stringify(partieActuelle));
  const indice = partie.actif;
  const joueur = partie.joueurs[indice];
  const nomJoueur = `Le joueur ${indice + 1}`;
  if (!partieActuelle.reaction) {
    partie.actionsRestantes -= coute(partie, action);
    if (action.type === 'effet' && payeAuCafe(partie, joueur, trouver(cartesDuPlateau(joueur), action.carte))) {
      joueur.cafe = (joueur.cafe ?? 0) - 1;
      partie.journal.push(`${nomJoueur} boit un café pour payer l'effet.`);
    }
  }

  switch (action.type) {
    case 'poser': {
      const index = joueur.main.findIndex((c) => c.uid === action.carte);
      const [carte] = joueur.main.splice(index, 1);
      joueur.salleDesProfs.push(carte);
      joueur.premierePoseGratuite = false;
      partie.journal.push(`${nomJoueur} pose ${carte.nom} en salle des profs.`);
      break;
    }
    case 'avancer': {
      const index = joueur.salleDesProfs.findIndex((c) => c.uid === action.carte);
      const [carte] = joueur.salleDesProfs.splice(index, 1);
      joueur.salleDeClasse[action.place] = carte;
      partie.journal.push(`${nomJoueur} envoie ${carte.nom} en salle de classe.`);
      break;
    }
    case 'attaquer': {
      const attaquant = trouver(joueur.salleDeClasse, action.carte)!;
      attaquant.aAttaque = true;
      // Une attaque rendue plus chère (Eduroam) ne l'est qu'une fois.
      joueur.etats = joueur.etats.filter((etat) => etat.genre !== 'attaque_couteuse');
      const indiceAdverse = adversaire(partie);
      const degats = degatsDAttaque(partie, joueur, attaquant);
      if (action.cible === 'moyenne') {
        partie.journal.push(`${attaquant.nom} attaque la moyenne du joueur ${indiceAdverse + 1}.`);
        changerMoyenne(partie, indiceAdverse, -degats);
      } else {
        const cible = trouver(partie.joueurs[indiceAdverse].salleDeClasse, action.cible)!;
        if (aEtat(partie, cible, 'condamnee')) {
          cible.vie = 0;
          partie.journal.push(`${attaquant.nom} attaque ${cible.nom}, condamnée : elle meurt sur le coup.`);
        } else if (enMortSubite(partie)) {
          cible.vie = 0;
          partie.journal.push(`Mort subite : ${attaquant.nom} attaque ${cible.nom}, licenciée sur le coup.`);
        } else {
          cible.vie -= degats;
          partie.journal.push(`${attaquant.nom} attaque ${cible.nom} (${Math.max(cible.vie, 0)} de vie restante).`);
        }
        if (cible.etats.some((etat) => etat.genre === 'endormie' && etat.reveil)) {
          cible.etats = cible.etats.filter((etat) => !(etat.genre === 'endormie' && etat.reveil));
          partie.journal.push(`${cible.nom} se réveille.`);
        }
      }
      const vol = aEtat(partie, attaquant, 'vol_de_vie') ? Math.floor(degats / 2) : 0;
      if (vol > 0) changerMoyenne(partie, indice, vol);
      break;
    }
    case 'effet': {
      const carte = trouver(cartesDuPlateau(joueur), action.carte)!;
      carte.effetUtilise = true;
      partie.journal.push(`${nomJoueur} utilise l'effet de ${carte.nom} : ${carte.nomEffet}.`);
      lancer(partie, { genre: 'effet', source: carte, cible: action.cible, option: action.option });
      break;
    }
    case 'sort': {
      const index = joueur.main.findIndex((c) => c.uid === action.carte);
      const [carte] = joueur.main.splice(index, 1);
      partie.journal.push(`${nomJoueur} joue le sort ${carte.nom}.`);
      joueur.licenciement.push(carte);
      lancer(partie, { genre: 'sort', source: carte, cible: action.cible, option: action.option });
      break;
    }
    case 'reagir': {
      const reaction = partie.reaction!;
      const defenseur = partie.joueurs[reaction.joueur];
      const carte = [...cartesDuPlateau(defenseur), ...defenseur.main].find((c) => c.uid === action.carte)!;
      if (carte.genre === 'sort') {
        defenseur.main = defenseur.main.filter((c) => c.uid !== carte.uid);
        defenseur.licenciement.push(carte);
      } else {
        carte.effetUtilise = true;
      }
      partie.journal.push(`Le joueur ${reaction.joueur + 1} réagit avec ${carte.nom}${carte.genre === 'sort' ? '' : ` : ${carte.nomEffet}`}.`);
      partie.reaction = null;
      resoudre(partie, reaction, carte);
      break;
    }
    case 'laisser_passer': {
      const reaction = partie.reaction!;
      partie.reaction = null;
      resoudre(partie, reaction, null);
      break;
    }
    case 'piocher': {
      const carte = piocher(joueur)!;
      partie.journal.push(`${nomJoueur} pioche ${carte.nom}.`);
      break;
    }
    case 'finir_tour': {
      for (const carte of joueur.salleDeClasse) if (carte) carte.aAttaque = false;
      const heuresSup = Math.min(partie.regles.heures_sup ?? 0, partie.actionsRestantes);
      if (heuresSup > 0) {
        joueur.heuresSup = heuresSup;
        partie.journal.push(`${nomJoueur} garde ${heuresSup} action${heuresSup > 1 ? 's' : ''} en heures sup.`);
      }
      let suivant = adversaire(partie);
      const semaines = partie.regles.partiels?.semaines;
      if (partie.joueurs[suivant].passeProchainTour) {
        partie.joueurs[suivant].passeProchainTour = false;
        partie.tour += 1;
        partie.journal.push(`Le joueur ${suivant + 1} passe son tour.`);
        suivant = indice;
      }
      if (semaines !== undefined && !partie.regles.partiels?.mort_subite && semaineDuTour(partie.tour + 1) > semaines) {
        passerLesPartiels(partie);
        break;
      }
      commencerTour(partie, suivant);
      break;
    }
  }
  regler(partie);
  return { ok: true, partie };
}
