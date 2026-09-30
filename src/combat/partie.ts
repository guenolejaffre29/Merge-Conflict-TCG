// Moteur de partie en logique pure (sans interface) : plateau, circulation des cartes,
// tours, actions, attaques, effets des personnages et sorts, victoire.
// Règles : docs/regles.md ; réglages : data/regles.json ; effets : champ "regle" de data/cartes/.

import type { Personnage, RegleEffet, Regles, Sort } from '../donnees';
import { appliquerEffet, ciblesPossibles, conditionRemplie, estImmunisee } from './effets';

export type Aleatoire = () => number;

// État temporaire posé sur une carte par un effet, actif tant que partie.tour < jusquAuTour.
export type EtatCarte = {
  genre: 'endormie' | 'immunisee' | 'sans_effet';
  jusquAuTour: number;
  // Carte à l'origine de l'état (null pour un sort) : l'état s'arrête si elle part au licenciement.
  source: string | null;
};

// État temporaire posé sur un joueur par un effet.
export type EtatJoueur = {
  genre: 'moyenne_gelee' | 'effets_profs_bloques';
  jusquAuTour: number;
  source: string | null;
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
};

export type Partie = {
  regles: Regles;
  joueurs: [Joueur, Joueur];
  // Indice (0 ou 1) du joueur dont c'est le tour.
  actif: 0 | 1;
  tour: number;
  actionsRestantes: number;
  vainqueur: 0 | 1 | null;
  // État du générateur pseudo-aléatoire, pour les effets au hasard (reproductible).
  hasard: number;
  // Compteur pour nommer les copies de cartes.
  copies: number;
  // Ce qui s'est passé, du plus ancien au plus récent, pour l'affichage.
  journal: string[];
};

export type Action =
  | { type: 'poser'; carte: string }
  | { type: 'avancer'; carte: string; place: number }
  | { type: 'attaquer'; carte: string; cible: string | 'moyenne' }
  | { type: 'effet'; carte: string; cible?: string }
  | { type: 'sort'; carte: string; cible?: string }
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
    };
  }) as [Joueur, Joueur];
  const actif: 0 | 1 = aleatoire() < 0.5 ? 0 : 1;
  return {
    regles,
    joueurs,
    actif,
    tour: 1,
    actionsRestantes: regles.actions_par_tour,
    vainqueur: null,
    hasard: Math.floor(aleatoire() * 4294967296),
    copies: 0,
    journal: [`Le joueur ${actif + 1} commence.`],
  };
}

export function adversaire(partie: Partie): 0 | 1 {
  return partie.actif === 0 ? 1 : 0;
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
  return joueur.etats.some((etat) => etat.genre === genre && partie.tour < etat.jusquAuTour);
}

function coute(partie: Partie, action: Action): number {
  const joueur = partie.joueurs[partie.actif];
  if (action.type === 'finir_tour') return 0;
  if (action.type === 'poser' && joueur.premierePoseGratuite) return 0;
  if (action.type === 'sort') return trouver(joueur.main, action.carte)?.regle?.cout ?? 1;
  if (action.type === 'effet') return trouver(cartesDuPlateau(joueur), action.carte)?.regle?.cout ?? 1;
  return 1;
}

// Vérifie la cible d'un effet ou d'un sort.
function raisonCible(partie: Partie, regle: RegleEffet, source: CarteEnJeu, cible: string | undefined): string | null {
  if (!conditionRemplie(partie, regle)) return "La condition de l'effet n'est pas remplie.";
  const possibles = ciblesPossibles(partie, regle, source);
  if (possibles === null) return cible === undefined ? null : 'Cet effet ne demande pas de cible.';
  if (possibles.length === 0) return "Aucune carte ne peut être visée par cet effet.";
  if (cible === undefined) return 'Choisis une carte à viser.';
  return possibles.some((c) => c.uid === cible) ? null : 'Cette carte ne peut pas être visée par cet effet.';
}

// Raison pour laquelle l'action est interdite, ou null si elle est permise.
export function raisonInterdite(partie: Partie, action: Action): string | null {
  if (partie.vainqueur !== null) return 'La partie est terminée.';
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
      if (attaquant.attaque <= 0) return `${attaquant.nom} n'a pas d'attaque.`;
      if (attaquant.aAttaque) return `${attaquant.nom} a déjà attaqué ce tour-ci.`;
      if (aEtat(partie, attaquant, 'endormie')) return `${attaquant.nom} ne peut pas attaquer ce tour-ci.`;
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
      if (aEtat(partie, carte, 'sans_effet')) return `${carte.nom} ne peut pas utiliser son effet pour l'instant.`;
      if (joueurAEtat(partie, joueur, 'effets_profs_bloques') && trouver(joueur.salleDesProfs, carte.uid)) {
        return "Les effets de la salle des profs sont bloqués ce tour-ci.";
      }
      return raisonCible(partie, carte.regle, carte, action.cible);
    }
    case 'sort': {
      const carte = trouver(joueur.main, action.carte);
      if (!carte || carte.genre !== 'sort') return "Ce sort n'est pas dans ta main.";
      if (!carte.regle) return `L'effet de ${carte.nom} n'est pas encore programmé.`;
      return raisonCible(partie, carte.regle, carte, action.cible);
    }
  }
}

// Actions candidates pour un effet : une par cible possible, ou une seule sans cible.
function actionsEffet(partie: Partie, type: 'effet' | 'sort', carte: CarteEnJeu): Action[] {
  if (!carte.regle) return [];
  const possibles = ciblesPossibles(partie, carte.regle, carte);
  if (possibles === null) return [{ type, carte: carte.uid }];
  return possibles.map((cible) => ({ type, carte: carte.uid, cible: cible.uid }));
}

// Toutes les actions permises au joueur actif.
export function actionsPossibles(partie: Partie): Action[] {
  if (partie.vainqueur !== null) return [];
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
  if (partie.vainqueur !== null) return;
  const actif = partie.actif;
  const autre = adversaire(partie);
  if (partie.joueurs[autre].moyenne < 1) partie.vainqueur = actif;
  else if (partie.joueurs[actif].moyenne < 1) partie.vainqueur = autre;
  if (partie.vainqueur !== null) partie.journal.push(`Le joueur ${partie.vainqueur + 1} gagne la partie.`);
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
  partie.actionsRestantes = Math.max(0, partie.regles.actions_par_tour + joueur.actionsProchainTour);
  joueur.actionsProchainTour = 0;
  let pioches = 0;
  for (let i = 0; i < partie.regles.pioche_debut_tour; i++) if (piocher(joueur)) pioches++;
  partie.journal.push(
    `Tour ${partie.tour} : au joueur ${indice + 1}${pioches ? ` (pioche ${pioches} carte${pioches > 1 ? 's' : ''})` : ''}.`,
  );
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
  partie.actionsRestantes -= coute(partie, action);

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
      const indiceAdverse = adversaire(partie);
      if (action.cible === 'moyenne') {
        partie.journal.push(`${attaquant.nom} attaque la moyenne du joueur ${indiceAdverse + 1}.`);
        changerMoyenne(partie, indiceAdverse, -attaquant.attaque);
      } else {
        const cible = trouver(partie.joueurs[indiceAdverse].salleDeClasse, action.cible)!;
        cible.vie -= attaquant.attaque;
        partie.journal.push(`${attaquant.nom} attaque ${cible.nom} (${Math.max(cible.vie, 0)} de vie restante).`);
      }
      break;
    }
    case 'effet': {
      const carte = trouver(cartesDuPlateau(joueur), action.carte)!;
      carte.effetUtilise = true;
      partie.journal.push(`${nomJoueur} utilise l'effet de ${carte.nom} : ${carte.nomEffet}.`);
      appliquerEffet(partie, carte.regle!, carte, action.cible);
      if (carte.regle!.puis_meurt) licencier(partie, indice, carte.uid);
      break;
    }
    case 'sort': {
      const index = joueur.main.findIndex((c) => c.uid === action.carte);
      const [carte] = joueur.main.splice(index, 1);
      partie.journal.push(`${nomJoueur} joue le sort ${carte.nom}.`);
      joueur.licenciement.push(carte);
      appliquerEffet(partie, carte.regle!, carte, action.cible);
      break;
    }
    case 'piocher': {
      const carte = piocher(joueur)!;
      partie.journal.push(`${nomJoueur} pioche ${carte.nom}.`);
      break;
    }
    case 'finir_tour': {
      for (const carte of joueur.salleDeClasse) if (carte) carte.aAttaque = false;
      let suivant = adversaire(partie);
      if (partie.joueurs[suivant].passeProchainTour) {
        partie.joueurs[suivant].passeProchainTour = false;
        partie.tour += 1;
        partie.journal.push(`Le joueur ${suivant + 1} passe son tour.`);
        suivant = indice;
      }
      commencerTour(partie, suivant);
      break;
    }
  }
  regler(partie);
  return { ok: true, partie };
}
