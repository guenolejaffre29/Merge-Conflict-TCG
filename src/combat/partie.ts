// Moteur de partie en logique pure (sans interface) : plateau, circulation des cartes,
// tours, actions, attaques et victoire. Règles : docs/regles.md ; réglages : data/regles.json.
// Les effets des cartes (étape 4) ne sont pas encore gérés.

import type { Personnage, Regles, Sort } from '../donnees';

export type Aleatoire = () => number;

// Un exemplaire de carte pendant une partie. `uid` distingue deux exemplaires de la même carte.
export type CarteEnJeu = {
  uid: string;
  idCarte: string;
  nom: string;
  genre: 'personnage' | 'sort';
  vie: number;
  attaque: number;
  // Vrai si la carte a déjà attaqué pendant ce tour.
  aAttaque: boolean;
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
};

export type Partie = {
  regles: Regles;
  joueurs: [Joueur, Joueur];
  // Indice (0 ou 1) du joueur dont c'est le tour.
  actif: 0 | 1;
  tour: number;
  actionsRestantes: number;
  vainqueur: 0 | 1 | null;
  // Ce qui s'est passé, du plus ancien au plus récent, pour l'affichage.
  journal: string[];
};

export type Action =
  | { type: 'poser'; carte: string }
  | { type: 'avancer'; carte: string; place: number }
  | { type: 'attaquer'; carte: string; cible: string | 'moyenne' }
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

// Transforme une liste d'identifiants de cartes en exemplaires jouables.
function preparerDeck(ids: string[], catalogue: CatalogueCartes, prefixe: string): CarteEnJeu[] {
  const personnages = new Map(catalogue.personnages.map((p) => [p.id, p]));
  const sorts = new Map(catalogue.sorts.map((s) => [s.id, s]));
  return ids.map((idCarte, index) => {
    const uid = `${prefixe}-${index}`;
    const personnage = personnages.get(idCarte);
    if (personnage) {
      if (personnage.vie === null || personnage.attaque === null) {
        throw new Error(`${personnage.nom} n'a pas encore de vie et d'attaque : elle ne peut pas être jouée.`);
      }
      return { uid, idCarte, nom: personnage.nom, genre: 'personnage', vie: personnage.vie, attaque: personnage.attaque, aAttaque: false };
    }
    const sort = sorts.get(idCarte);
    if (sort) return { uid, idCarte, nom: sort.nom, genre: 'sort', vie: 0, attaque: 0, aAttaque: false };
    throw new Error(`La carte « ${idCarte} » n'existe pas.`);
  });
}

export function creerPartie(options: {
  decks: [string[], string[]];
  catalogue: CatalogueCartes;
  regles: Regles;
  aleatoire: Aleatoire;
}): Partie {
  const { decks, catalogue, regles, aleatoire } = options;
  const joueurs = decks.map((ids, indice): Joueur => {
    const pioche = melanger(preparerDeck(ids, catalogue, `j${indice}`), aleatoire);
    return {
      moyenne: regles.moyenne_depart,
      main: pioche.splice(0, regles.main_depart),
      pioche,
      salleDesProfs: [],
      salleDeClasse: Array.from({ length: regles.places_salle_de_classe }, () => null),
      licenciement: [],
      premierePoseGratuite: true,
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
    journal: [`Le joueur ${actif + 1} commence.`],
  };
}

function adversaire(partie: Partie): 0 | 1 {
  return partie.actif === 0 ? 1 : 0;
}

function trouver(liste: (CarteEnJeu | null)[], uid: string): CarteEnJeu | undefined {
  return liste.find((carte): carte is CarteEnJeu => carte?.uid === uid);
}

function coute(partie: Partie, action: Action): number {
  if (action.type === 'finir_tour') return 0;
  if (action.type === 'poser' && partie.joueurs[partie.actif].premierePoseGratuite) return 0;
  return 1;
}

// Raison pour laquelle l'action est interdite, ou null si elle est permise.
export function raisonInterdite(partie: Partie, action: Action): string | null {
  if (partie.vainqueur !== null) return 'La partie est terminée.';
  const joueur = partie.joueurs[partie.actif];
  if (coute(partie, action) > partie.actionsRestantes) return 'Plus aucune action ce tour-ci.';
  switch (action.type) {
    case 'finir_tour':
      return null;
    case 'piocher':
      return joueur.pioche.length === 0 ? 'La pioche est vide.' : null;
    case 'poser': {
      const carte = trouver(joueur.main, action.carte);
      if (!carte) return "Cette carte n'est pas dans ta main.";
      if (carte.genre !== 'personnage') return 'Les sorts ne se jouent pas encore (étape 4).';
      return null;
    }
    case 'avancer': {
      if (!trouver(joueur.salleDesProfs, action.carte)) {
        return "Seule une carte de la salle des profs peut avancer en salle de classe.";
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
      const defense = partie.joueurs[adversaire(partie)].salleDeClasse;
      if (action.cible === 'moyenne') {
        return defense.some(Boolean) ? "Il faut d'abord vider la salle de classe adverse." : null;
      }
      return trouver(defense, action.cible) ? null : "Cette cible n'est pas dans la salle de classe adverse.";
    }
  }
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
    { type: 'piocher' },
    { type: 'finir_tour' },
  ];
  return candidates.filter((action) => raisonInterdite(partie, action) === null);
}

function piocher(joueur: Joueur): CarteEnJeu | undefined {
  const carte = joueur.pioche.shift();
  if (carte) joueur.main.push(carte);
  return carte;
}

// Une carte morte part au licenciement ; la première carte de la salle des profs prend sa place, gratuitement.
function eliminer(partie: Partie, indiceJoueur: 0 | 1, carte: CarteEnJeu) {
  const joueur = partie.joueurs[indiceJoueur];
  const place = joueur.salleDeClasse.findIndex((c) => c?.uid === carte.uid);
  joueur.salleDeClasse[place] = null;
  joueur.licenciement.push(carte);
  partie.journal.push(`${carte.nom} part au licenciement.`);
  const remplacant = joueur.salleDesProfs.shift();
  if (remplacant) {
    joueur.salleDeClasse[place] = remplacant;
    partie.journal.push(`${remplacant.nom} prend sa place en salle de classe.`);
  }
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
      const defenseur = partie.joueurs[indiceAdverse];
      if (action.cible === 'moyenne') {
        defenseur.moyenne -= attaquant.attaque;
        partie.journal.push(`${attaquant.nom} fait perdre ${attaquant.attaque} de moyenne (reste ${defenseur.moyenne}).`);
        if (defenseur.moyenne < 1) {
          partie.vainqueur = indice;
          partie.journal.push(`${nomJoueur} gagne la partie.`);
        }
      } else {
        const cible = trouver(defenseur.salleDeClasse, action.cible)!;
        cible.vie -= attaquant.attaque;
        partie.journal.push(`${attaquant.nom} attaque ${cible.nom} (${Math.max(cible.vie, 0)} de vie restante).`);
        if (cible.vie <= 0) eliminer(partie, indiceAdverse, cible);
      }
      break;
    }
    case 'piocher': {
      const carte = piocher(joueur)!;
      partie.journal.push(`${nomJoueur} pioche ${carte.nom}.`);
      break;
    }
    case 'finir_tour': {
      for (const carte of joueur.salleDeClasse) if (carte) carte.aAttaque = false;
      partie.actif = adversaire(partie);
      partie.tour += 1;
      partie.actionsRestantes = partie.regles.actions_par_tour;
      const suivant = partie.joueurs[partie.actif];
      let pioches = 0;
      for (let i = 0; i < partie.regles.pioche_debut_tour; i++) if (piocher(suivant)) pioches++;
      partie.journal.push(`Tour ${partie.tour} : au joueur ${partie.actif + 1}${pioches ? ` (pioche ${pioches} carte${pioches > 1 ? 's' : ''})` : ''}.`);
      break;
    }
  }
  return { ok: true, partie };
}
