// Disposition de l'écran de combat, en logique pure : tout tient dans l'écran, sans défilement.
// De haut en bas : la main adverse (de dos), la barre du tour, le plateau, puis sa propre main
// en éventail. Sur un téléphone (écran en hauteur), les deux camps sont côte à côte : le sien à
// gauche, l'adversaire à droite, les salles de classe face à face au milieu et chaque salle des
// profs en colonne au bord. Sur un écran en largeur (PC), l'adversaire est en haut et soi en bas,
// chaque salle des profs alignée sur une ligne. La pioche de chaque joueur est juste avant sa salle
// de classe et sa défausse juste après : au-dessus et en dessous sur téléphone, à gauche et à droite
// sur PC.

import type { CarteEnJeu } from '../../combat/partie';
import { FORMAT_CARTE_JEU } from './formats';

export type Rect = { x: number; y: number; largeur: number; hauteur: number };

export type Camp = {
  entete: Rect;
  // Pioche (pile face cachée) et défausse (cartes licenciées, face visible), de la taille d'une carte.
  pioche: Rect;
  defausse: Rect;
  classe: Rect[];
  profs: Rect[];
  // Fonds des deux salles, pour les distinguer d'un coup d'œil.
  cadreClasse: Rect;
  cadreProfs: Rect;
};

export type Disposition = {
  largeur: number;
  hauteur: number;
  mainAdverse: Rect;
  // Où s'étalent les cartes de la main adverse, dans sa bande.
  eventailAdverse: Rect;
  barre: Rect;
  plateau: Rect;
  // « cote » : camps côte à côte (téléphone) ; « face » : adversaire en haut, soi en bas (PC).
  sens: 'cote' | 'face';
  // Camp du joueur devant l'écran et camp de son adversaire.
  soi: Camp;
  adverse: Camp;
  // Journal des actions, à gauche du plateau entre les deux en-têtes (sur PC seulement : sur
  // téléphone, la place manque et la dernière ligne reste dans la barre du tour).
  journal: Rect | null;
  main: Rect;
  largeurMain: number;
  largeurDos: number;
};

const MARGE = 8;
const ECART = 6;
const HAUTEUR_BARRE = 44;
// En-tête : le compteur d'actions au-dessus du cadre (nom, moyenne, barre).
const HAUTEUR_ENTETE = 62;
// Écart entre la salle des profs et la salle de classe d'un camp, et entre les deux camps.
const ECART_SALLES = 10;
const ECART_MILIEU = 14;

function grille(x: number, y: number, colonnes: number, nombre: number, largeur: number, miroir: boolean): Rect[] {
  const hauteur = largeur * FORMAT_CARTE_JEU;
  const lignes = Math.ceil(nombre / colonnes);
  return Array.from({ length: nombre }, (_, i) => {
    const ligne = Math.floor(i / colonnes);
    const colonne = miroir ? colonnes - 1 - (i % colonnes) : i % colonnes;
    // La dernière ligne, si elle n'est pas pleine, est centrée.
    const dansLigne = ligne === lignes - 1 ? nombre - ligne * colonnes : colonnes;
    const decalage = ((colonnes - dansLigne) * (largeur + ECART)) / 2;
    const xColonne = miroir ? colonne - (colonnes - dansLigne) : colonne;
    return {
      x: x + decalage + xColonne * (largeur + ECART),
      y: y + ligne * (hauteur + ECART),
      largeur,
      hauteur,
    };
  });
}

// Rectangle qui entoure toutes les places, avec une petite marge.
function cadre(places: Rect[], marge = 4): Rect {
  const x = Math.min(...places.map((p) => p.x)) - marge;
  const y = Math.min(...places.map((p) => p.y)) - marge;
  const droite = Math.max(...places.map((p) => p.x + p.largeur)) + marge;
  const bas = Math.max(...places.map((p) => p.y + p.hauteur)) + marge;
  return { x, y, largeur: droite - x, hauteur: bas - y };
}

export function disposer(largeur: number, hauteur: number, placesClasse: number, placesProfs: number): Disposition {
  // Sur un écran en largeur, la hauteur manque : la main adverse partage sa bande avec la barre du
  // tour (au milieu, entre la consigne et « Finir le tour ») et sa main dépasse davantage du bas.
  const paysage = largeur > hauteur;
  const hautMainAdverse = paysage ? HAUTEUR_BARRE : Math.round(Math.max(24, Math.min(40, hauteur * 0.05)));
  const hautBarre = paysage ? 0 : HAUTEUR_BARRE;
  const largeurDos = 44;
  const largeurMain = Math.round(Math.max(56, Math.min(paysage ? 140 : 96, largeur / 5.2, hauteur * (paysage ? 0.17 : 0.13))));
  // La main dépasse un peu du bas de l'écran, comme des cartes tenues en main.
  const hautMain = Math.round(largeurMain * FORMAT_CARTE_JEU * (paysage ? 0.7 : 0.8)) + 14;

  const plateau: Rect = {
    x: 0,
    y: hautMainAdverse + hautBarre,
    largeur,
    hauteur: Math.max(0, hauteur - hautMainAdverse - hautBarre - hautMain),
  };
  const main: Rect = {
    x: MARGE,
    y: hauteur - hautMain,
    largeur: largeur - 2 * MARGE,
    hauteur: hautMain,
  };
  const commun = {
    largeur,
    hauteur,
    mainAdverse: { x: 0, y: 0, largeur, hauteur: hautMainAdverse },
    eventailAdverse: paysage
      ? { x: largeur * 0.36, y: 0, largeur: largeur * 0.28, hauteur: hautMainAdverse }
      : { x: largeur * 0.12, y: 0, largeur: largeur * 0.6, hauteur: hautMainAdverse },
    barre: { x: 0, y: paysage ? 0 : hautMainAdverse, largeur, hauteur: HAUTEUR_BARRE },
    plateau,
    main,
    largeurMain,
    largeurDos,
  };
  if (largeur > hauteur) {
    const camps = faceAFace(plateau, placesClasse, placesProfs);
    const haut = camps.adverse.entete.y + camps.adverse.entete.hauteur + ECART_SALLES;
    const journal: Rect = {
      x: camps.soi.entete.x,
      y: haut,
      largeur: camps.soi.entete.largeur,
      hauteur: Math.max(0, camps.soi.entete.y - ECART_SALLES - haut),
    };
    return { ...commun, sens: 'face', ...camps, journal };
  }

  const hautColonnes = Math.max(0, plateau.hauteur - HAUTEUR_ENTETE - 2 * ECART);
  const largeurUtile = largeur - 2 * MARGE - 2 * ECART_SALLES - ECART_MILIEU;
  // Quatre colonnes de cinq cartes de même taille : au bord, la salle des profs (5 places) ; au
  // milieu, la pioche, la salle de classe (3 places) puis la défausse, dans la même colonne.
  const rangs = Math.max(placesProfs, placesClasse + 2);
  const carte = Math.floor(
    Math.max(0, Math.min(140, (hautColonnes - (rangs - 1) * ECART) / (rangs * FORMAT_CARTE_JEU), largeurUtile / 4)),
  );
  const h = carte * FORMAT_CARTE_JEU;
  const total = 4 * carte + 2 * ECART_SALLES + ECART_MILIEU;
  const gauche0 = (largeur - total) / 2;
  const milieu = largeur / 2;
  const haut = plateau.y + HAUTEUR_ENTETE + ECART;
  const yColonne = haut + (hautColonnes - (rangs * h + (rangs - 1) * ECART)) / 2;
  const yProfs = yColonne + ((rangs - placesProfs) * (h + ECART)) / 2;

  const xClasseGauche = gauche0 + carte + ECART_SALLES;
  const xClasseDroite = milieu + ECART_MILIEU / 2;
  const xProfsDroite = xClasseDroite + carte + ECART_SALLES;
  const enteteLargeur = Math.max(0, Math.min(milieu - MARGE - ECART_MILIEU / 2, total / 2 + 40));
  const rang = (x: number, i: number): Rect => ({ x, y: yColonne + i * (h + ECART), largeur: carte, hauteur: h });

  const camp = (xProfs: number, xClasse: number, xEntete: number): Camp => {
    const classe = grille(xClasse, yColonne + h + ECART, 1, placesClasse, carte, false);
    const profs = grille(xProfs, yProfs, 1, placesProfs, carte, false);
    return {
      entete: { x: xEntete, y: plateau.y + 2, largeur: enteteLargeur, hauteur: HAUTEUR_ENTETE - 4 },
      pioche: rang(xClasse, 0),
      defausse: rang(xClasse, placesClasse + 1),
      classe,
      profs,
      cadreClasse: cadre(classe),
      cadreProfs: cadre(profs),
    };
  };
  const gauche = camp(gauche0, xClasseGauche, milieu - ECART_MILIEU / 2 - enteteLargeur);
  const droite = camp(xProfsDroite, xClasseDroite, milieu + ECART_MILIEU / 2);
  return { ...commun, sens: 'cote', soi: gauche, adverse: droite, journal: null };
}

// Écran en largeur : l'adversaire en haut (salle des profs puis salle de classe), soi en bas
// (salle de classe puis salle des profs), chaque salle sur une ligne centrée ; les en-têtes des
// joueurs sont à gauche, à hauteur de leur salle des profs ; la pioche est juste à gauche de la salle
// de classe et la défausse juste à droite, sur la même ligne.
function faceAFace(plateau: Rect, placesClasse: number, placesProfs: number): { soi: Camp; adverse: Camp } {
  const largeurEntete = Math.min(220, plateau.largeur * 0.18);
  const hauteurUtile = plateau.hauteur - 2 * ECART - 2 * ECART_SALLES - ECART_MILIEU;
  const largeurUtile = plateau.largeur - 2 * (MARGE + largeurEntete + ECART_SALLES);
  const carte = Math.floor(
    Math.max(
      0,
      Math.min(
        150,
        hauteurUtile / (4 * FORMAT_CARTE_JEU),
        (largeurUtile - (placesProfs - 1) * ECART) / placesProfs,
      ),
    ),
  );
  const h = carte * FORMAT_CARTE_JEU;
  const total = 4 * h + 2 * ECART_SALLES + ECART_MILIEU;
  const y0 = plateau.y + ECART + Math.max(0, (plateau.hauteur - 2 * ECART - total) / 2);
  const ligne = (nombre: number, y: number) => {
    const x = plateau.x + plateau.largeur / 2 - (nombre * carte + (nombre - 1) * ECART) / 2;
    return grille(x, y, nombre, nombre, carte, false);
  };
  const profsAdverses = ligne(placesProfs, y0);
  const classeAdverse = ligne(placesClasse, y0 + h + ECART_SALLES);
  const classeSoi = ligne(placesClasse, y0 + 2 * h + ECART_SALLES + ECART_MILIEU);
  const profsSoi = ligne(placesProfs, y0 + 3 * h + 2 * ECART_SALLES + ECART_MILIEU);
  const entete = (y: number): Rect => ({
    x: plateau.x + MARGE,
    y,
    largeur: largeurEntete,
    hauteur: HAUTEUR_ENTETE - 4,
  });
  // Pioche avant la première place de la salle de classe, défausse après la dernière.
  const avant = (classe: Rect[]): Rect => ({ ...classe[0], x: classe[0].x - ECART_SALLES - carte });
  const apres = (classe: Rect[]): Rect => {
    const derniere = classe[classe.length - 1];
    return { ...derniere, x: derniere.x + carte + ECART_SALLES };
  };
  return {
    adverse: {
      entete: entete(y0),
      pioche: avant(classeAdverse),
      defausse: apres(classeAdverse),
      classe: classeAdverse,
      profs: profsAdverses,
      cadreClasse: cadre(classeAdverse),
      cadreProfs: cadre(profsAdverses),
    },
    soi: {
      entete: entete(y0 + total - (HAUTEUR_ENTETE - 4)),
      pioche: avant(classeSoi),
      defausse: apres(classeSoi),
      classe: classeSoi,
      profs: profsSoi,
      cadreClasse: cadre(classeSoi),
      cadreProfs: cadre(profsSoi),
    },
  };
}

// Position d'une carte dans un éventail : coin haut gauche (avant rotation) et angle en degrés.
export type PlaceEventail = { x: number; y: number; angle: number };

// Cartes tenues en éventail, centrées dans la zone : elles se chevauchent quand la main est grande
// et s'inclinent de part et d'autre du milieu, en arc.
export function eventail(nombre: number, zone: Rect, largeurCarte: number): PlaceEventail[] {
  if (nombre === 0) return [];
  const pas = nombre > 1 ? Math.min(largeurCarte * 0.78, (zone.largeur - largeurCarte) / (nombre - 1)) : 0;
  const totale = largeurCarte + pas * (nombre - 1);
  const depart = zone.x + (zone.largeur - totale) / 2;
  const inclinaison = Math.min(6, 36 / nombre);
  return Array.from({ length: nombre }, (_, i) => {
    const decalage = i - (nombre - 1) / 2;
    return {
      x: depart + i * pas,
      y: zone.y + 10 + decalage * decalage * Math.min(2.2, 12 / nombre),
      angle: decalage * inclinaison,
    };
  });
}

// Place de chaque carte de la salle des profs : une carte garde la place où elle a été posée
// (`emplacements`, uid → place) ; les autres prennent les premières places libres.
export function rangerSalleDesProfs(
  cartes: CarteEnJeu[],
  emplacements: Record<string, number>,
  places: number,
): (CarteEnJeu | null)[] {
  const rangee: (CarteEnJeu | null)[] = Array.from({ length: places }, () => null);
  const sansPlace: CarteEnJeu[] = [];
  for (const carte of cartes) {
    const place = emplacements[carte.uid];
    if (place !== undefined && place >= 0 && place < places && rangee[place] === null) rangee[place] = carte;
    else sansPlace.push(carte);
  }
  for (const carte of sansPlace) {
    const libre = rangee.indexOf(null);
    if (libre < 0) break;
    rangee[libre] = carte;
  }
  return rangee;
}

// Places de toutes les cartes affichées, pour qu'elles restent où elles sont d'une action à l'autre.
export function noterEmplacements(rangees: (CarteEnJeu | null)[][]): Record<string, number> {
  const emplacements: Record<string, number> = {};
  for (const rangee of rangees) {
    rangee.forEach((carte, place) => {
      if (carte) emplacements[carte.uid] = place;
    });
  }
  return emplacements;
}

export function centre(rect: Rect): { x: number; y: number } {
  return { x: rect.x + rect.largeur / 2, y: rect.y + rect.hauteur / 2 };
}
