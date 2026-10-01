// Disposition de l'écran de combat, en logique pure : tout tient dans l'écran, sans défilement.
// De haut en bas : la main adverse (de dos), la barre du tour, le plateau, puis sa propre main
// en éventail. Sur un téléphone (écran en hauteur), les deux camps sont côte à côte : le sien à
// gauche, l'adversaire à droite, les salles de classe face à face au milieu et chaque salle des
// profs en colonne au bord. Sur un écran en largeur (PC), l'adversaire est en haut et soi en bas,
// chaque salle des profs alignée sur une ligne. La pioche de chaque joueur est sur le plateau, en
// symétrie de son en-tête (nom, actions, moyenne).

import type { CarteEnJeu } from '../../combat/partie';
import { FORMAT_CARTE_JEU } from './formats';

export type Rect = { x: number; y: number; largeur: number; hauteur: number };

export type Camp = {
  entete: Rect;
  // Pioche, en miroir de l'en-tête.
  pioche: Rect;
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
  main: Rect;
  largeurMain: number;
  largeurDos: number;
};

const MARGE = 8;
const ECART = 6;
const HAUTEUR_BARRE = 44;
const HAUTEUR_ENTETE = 50;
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
  const largeurMain = Math.round(Math.max(56, Math.min(96, largeur / 5.2, hauteur * 0.13)));
  // La main dépasse un peu du bas de l'écran, comme des cartes tenues en main.
  const hautMain = Math.round(largeurMain * FORMAT_CARTE_JEU * (paysage ? 0.62 : 0.8)) + 14;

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
  if (largeur > hauteur) return { ...commun, sens: 'face', ...faceAFace(plateau, placesClasse, placesProfs) };

  const hautColonnes = Math.max(0, plateau.hauteur - HAUTEUR_ENTETE - 2 * ECART);
  // En haut les en-têtes ; en bas, sous les salles de classe, les pioches, en miroir.
  const hautClasse = Math.max(0, hautColonnes - HAUTEUR_ENTETE);
  const largeurUtile = largeur - 2 * MARGE - 2 * ECART_SALLES - ECART_MILIEU;

  // La salle des profs est une seule colonne de 5 places, au bord de chaque camp (demande de GornSoup,
  // sur téléphone comme sur PC) ; la salle de classe en a 3, plus grandes.
  const colonnes = 1;
  const lignes = placesProfs;
  let classe = Math.min(140, (hautClasse - (placesClasse - 1) * ECART) / (placesClasse * FORMAT_CARTE_JEU));
  let profsBrut = Math.min(classe, (hautColonnes - (lignes - 1) * ECART) / (lignes * FORMAT_CARTE_JEU));
  // Trop large : on réduit les deux salles dans la même proportion.
  const variable = 2 * (profsBrut + classe);
  if (variable > largeurUtile) {
    const echelle = Math.max(0, largeurUtile) / variable;
    classe *= echelle;
    profsBrut *= echelle;
  }
  const profs = Math.floor(profsBrut);
  classe = Math.floor(classe);
  const largeurProfs = colonnes * profs + (colonnes - 1) * ECART;
  const hauteurProfs = lignes * profs * FORMAT_CARTE_JEU + (lignes - 1) * ECART;
  const hauteurClasse = placesClasse * classe * FORMAT_CARTE_JEU + (placesClasse - 1) * ECART;
  const total = 2 * (largeurProfs + ECART_SALLES + classe) + ECART_MILIEU;
  const gauche0 = (largeur - total) / 2;
  const milieu = largeur / 2;
  const haut = plateau.y + HAUTEUR_ENTETE + ECART;
  const yProfs = haut + (hautColonnes - hauteurProfs) / 2;
  const yClasse = haut + (hautClasse - hauteurClasse) / 2;

  const xClasseGauche = gauche0 + largeurProfs + ECART_SALLES;
  const xClasseDroite = milieu + ECART_MILIEU / 2;
  const xProfsDroite = xClasseDroite + classe + ECART_SALLES;
  const enteteLargeur = Math.max(0, Math.min(milieu - MARGE - ECART_MILIEU / 2, total / 2 + 40));

  const classeGauche = grille(xClasseGauche, yClasse, 1, placesClasse, classe, false);
  // Dans son camp, la première place de la salle des profs est la plus proche du milieu.
  const profsGauche = grille(gauche0, yProfs, colonnes, placesProfs, profs, true);
  const classeDroite = grille(xClasseDroite, yClasse, 1, placesClasse, classe, false);
  const profsDroite = grille(xProfsDroite, yProfs, colonnes, placesProfs, profs, false);
  const yPioche = plateau.y + plateau.hauteur - HAUTEUR_ENTETE + 2;
  const gauche: Camp = {
    entete: {
      x: milieu - ECART_MILIEU / 2 - enteteLargeur,
      y: plateau.y + 2,
      largeur: enteteLargeur,
      hauteur: HAUTEUR_ENTETE - 4,
    },
    pioche: { x: xClasseGauche, y: yPioche, largeur: classe, hauteur: HAUTEUR_ENTETE - 4 },
    classe: classeGauche,
    profs: profsGauche,
    cadreClasse: cadre(classeGauche),
    cadreProfs: cadre(profsGauche),
  };
  const droite: Camp = {
    entete: {
      x: milieu + ECART_MILIEU / 2,
      y: plateau.y + 2,
      largeur: enteteLargeur,
      hauteur: HAUTEUR_ENTETE - 4,
    },
    pioche: { x: xClasseDroite, y: yPioche, largeur: classe, hauteur: HAUTEUR_ENTETE - 4 },
    classe: classeDroite,
    profs: profsDroite,
    cadreClasse: cadre(classeDroite),
    cadreProfs: cadre(profsDroite),
  };

  return { ...commun, sens: 'cote', soi: gauche, adverse: droite };
}

// Écran en largeur : l'adversaire en haut (salle des profs puis salle de classe), soi en bas
// (salle de classe puis salle des profs), chaque salle sur une ligne centrée ; les en-têtes des
// joueurs sont à gauche, à hauteur de leur salle des profs, et leurs pioches à droite, en miroir.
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
  const pioche = (y: number): Rect => ({ ...entete(y), x: plateau.x + plateau.largeur - MARGE - largeurEntete });
  return {
    adverse: {
      entete: entete(y0),
      pioche: pioche(y0),
      classe: classeAdverse,
      profs: profsAdverses,
      cadreClasse: cadre(classeAdverse),
      cadreProfs: cadre(profsAdverses),
    },
    soi: {
      entete: entete(y0 + total - (HAUTEUR_ENTETE - 4)),
      pioche: pioche(y0 + total - (HAUTEUR_ENTETE - 4)),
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
