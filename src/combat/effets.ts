// Application des effets programmés (champ "regle" des cartes, voir src/donnees/effets.ts).
// Un effet se joue toujours pendant le tour de son propriétaire : « soi » est le joueur actif.

import { cibleAChoisir, estPermanent, estReaction, type Cible, type RegleEffet, type RegleReaction } from '../donnees/effets';
import {
  adversaire,
  aEtat,
  CarteEnJeu,
  cartesDuPlateau,
  changerMoyenne,
  EtatCarte,
  licencier,
  Partie,
  piocher,
  POUR_TOUJOURS,
  ReactionEnAttente,
  tirerHasard,
} from './partie';

// Protection accordée à un joueur par une réaction « attenuer » (Godin corrige l'évaluation) :
// les pertes de moyenne, d'actions et de vie ou d'attaque de ses cartes sont réduites.
export type Attenuation = { joueur: 0 | 1; moyenne: number; actions: number; cartes: number };

// Réduit une perte (valeur négative) de `reduction`, sans la changer en gain.
const reduire = (valeur: number, reduction: number) => (valeur < 0 ? Math.min(0, valeur + reduction) : valeur);

export function estImmunisee(partie: Partie, carte: CarteEnJeu): boolean {
  return aEtat(partie, carte, 'immunisee');
}

export function conditionRemplie(partie: Partie, regle: RegleEffet): boolean {
  if (regle.condition === 'salle_de_classe_adverse_pleine') {
    return partie.joueurs[adversaire(partie)].salleDeClasse.every(Boolean);
  }
  return true;
}

function sansNull(liste: (CarteEnJeu | null)[]): CarteEnJeu[] {
  return liste.filter((c): c is CarteEnJeu => c !== null);
}

// Cartes qu'une cible de carte (à choisir) peut désigner.
function candidates(partie: Partie, cible: Cible, source: CarteEnJeu): CarteEnJeu[] {
  const soi = partie.joueurs[partie.actif];
  const autre = partie.joueurs[adversaire(partie)];
  const adverses = (liste: CarteEnJeu[]) => liste.filter((c) => !estImmunisee(partie, c));
  switch (cible) {
    case 'soi':
      return [source];
    case 'carte_adverse':
      return adverses(cartesDuPlateau(autre));
    case 'carte_adverse_classe':
      return adverses(sansNull(autre.salleDeClasse));
    case 'carte_adverse_profs':
      return adverses(autre.salleDesProfs);
    case 'carte_alliee':
      return cartesDuPlateau(soi);
    case 'carte_alliee_classe':
      return sansNull(soi.salleDeClasse);
    case 'carte_alliee_profs':
      return soi.salleDesProfs;
    case 'salle_de_classe_adverse':
      return adverses(sansNull(autre.salleDeClasse));
    case 'salle_de_classe_alliee':
      return sansNull(soi.salleDeClasse);
    case 'salle_des_profs_alliee':
      return soi.salleDesProfs;
    case 'voisines': {
      const place = soi.salleDeClasse.findIndex((c) => c?.uid === source.uid);
      if (place < 0) return [];
      return sansNull([soi.salleDeClasse[place - 1] ?? null, soi.salleDeClasse[place + 1] ?? null]);
    }
    case 'isolees_alliees':
      return sansNull(soi.salleDeClasse.map((c, place) => (soi.salleDeClasse[place - 1] || soi.salleDeClasse[place + 1] ? null : c)));
    case 'toutes_les_salles':
      return [...adverses(cartesDuPlateau(autre)), ...cartesDuPlateau(soi)];
    case 'carte_adverse_au_hasard': {
      const liste = adverses(cartesDuPlateau(autre));
      return liste.length > 0 ? [liste[Math.floor(tirerHasard(partie) * liste.length)]] : [];
    }
  }
}

// Cartes que le joueur peut viser avec cet effet, ou null si l'effet ne demande pas de choisir.
export function ciblesPossibles(partie: Partie, regle: RegleEffet, source: CarteEnJeu): CarteEnJeu[] | null {
  const cible = cibleAChoisir(regle);
  if (!cible) return null;
  let liste = candidates(partie, cible, source);
  const effetCible = regle.type === 'plusieurs' ? regle.effets.find((e) => cibleAChoisir(e)) : regle;
  if (effetCible?.type === 'retour_main') liste = liste.filter((c) => c.uid !== source.uid);
  // Une copie arrive dans sa salle des profs : impossible si elle est pleine.
  if (effetCible?.type === 'copier' && partie.joueurs[partie.actif].salleDesProfs.length >= partie.regles.places_salle_des_profs) {
    liste = [];
  }
  return liste;
}

function trouverSurPlateau(partie: Partie, uid: string): { carte: CarteEnJeu; indice: 0 | 1 } | null {
  for (const indice of [0, 1] as const) {
    const carte = cartesDuPlateau(partie.joueurs[indice]).find((c) => c.uid === uid);
    if (carte) return { carte, indice };
  }
  return null;
}

// Cartes touchées par l'effet : la carte choisie, la carte source, ou toute une zone.
function touchees(partie: Partie, cible: Cible, source: CarteEnJeu, choix: string | undefined): CarteEnJeu[] {
  if (cible === 'soi') {
    const trouve = trouverSurPlateau(partie, source.uid);
    return trouve ? [trouve.carte] : [];
  }
  if (cibleAChoisir({ type: 'tuer', cible } as RegleEffet)) {
    const trouve = choix ? trouverSurPlateau(partie, choix) : null;
    return trouve ? [trouve.carte] : [];
  }
  return candidates(partie, cible, source);
}

// `tours` : nombre de tours du joueur visé (null : tant que la carte reste posée).
function poserEtat(
  partie: Partie,
  cartes: CarteEnJeu[],
  genre: EtatCarte['genre'],
  tours: number | null,
  source: CarteEnJeu,
  reveil?: boolean,
) {
  for (const carte of cartes) {
    carte.etats.push({
      genre,
      jusquAuTour: tours === null ? POUR_TOUJOURS : partie.tour + 2 * tours,
      source: source.genre === 'sort' ? null : source.uid,
      ...(reveil ? { reveil } : {}),
    });
  }
}

// La carte change de salle. De la salle de classe, elle va en salle des profs et la première carte
// de la salle des profs prend sa place (s'il y en a une). De la salle des profs, elle va à la première
// place libre de la salle de classe ou, s'il n'y en a pas, échange sa place avec la première carte.
function changerDeSalle(partie: Partie, indice: 0 | 1, carte: CarteEnJeu) {
  const joueur = partie.joueurs[indice];
  const place = joueur.salleDeClasse.findIndex((c) => c?.uid === carte.uid);
  if (place >= 0) {
    const remplacante = joueur.salleDesProfs.shift() ?? null;
    joueur.salleDeClasse[place] = remplacante;
    joueur.salleDesProfs.push(carte);
    partie.journal.push(
      remplacante
        ? `${carte.nom} retourne en salle des profs, ${remplacante.nom} prend sa place.`
        : `${carte.nom} retourne en salle des profs.`,
    );
    return;
  }
  const index = joueur.salleDesProfs.findIndex((c) => c.uid === carte.uid);
  if (index < 0) return;
  const libre = joueur.salleDeClasse.findIndex((c) => c === null);
  const arrivee = libre >= 0 ? libre : 0;
  const remplacee = joueur.salleDeClasse[arrivee];
  joueur.salleDesProfs.splice(index, 1, ...(remplacee ? [remplacee] : []));
  joueur.salleDeClasse[arrivee] = carte;
  partie.journal.push(
    remplacee
      ? `${carte.nom} passe en salle de classe, ${remplacee.nom} retourne en salle des profs.`
      : `${carte.nom} passe en salle de classe.`,
  );
}

// Retire une carte du plateau sans la licencier (pas de remplacement) et la renvoie.
function retirerDuPlateau(partie: Partie, uid: string): { carte: CarteEnJeu; indice: 0 | 1 } | null {
  const trouve = trouverSurPlateau(partie, uid);
  if (!trouve) return null;
  const joueur = partie.joueurs[trouve.indice];
  const place = joueur.salleDeClasse.findIndex((c) => c?.uid === uid);
  if (place >= 0) joueur.salleDeClasse[place] = null;
  else joueur.salleDesProfs = joueur.salleDesProfs.filter((c) => c.uid !== uid);
  return trouve;
}

function remettreANeuf(carte: CarteEnJeu) {
  carte.vie = carte.vieBase;
  carte.attaque = carte.attaqueBase;
  carte.aAttaque = false;
  carte.etats = [];
}

export function appliquerEffet(
  partie: Partie,
  regle: RegleEffet,
  source: CarteEnJeu,
  choix: string | undefined,
  attenuation?: Attenuation,
) {
  const indiceSoi = partie.actif;
  const indiceAutre = adversaire(partie);
  const soi = partie.joueurs[indiceSoi];
  const autre = partie.joueurs[indiceAutre];
  const camp = (joueur: 'soi' | 'adverse') => (joueur === 'soi' ? indiceSoi : indiceAutre);
  // Réduction d'une perte pour le joueur protégé (0 pour les autres).
  const protege = (indice: 0 | 1 | undefined, champ: 'moyenne' | 'actions' | 'cartes') =>
    attenuation && indice === attenuation.joueur ? attenuation[champ] : 0;
  const proprietaire = (carte: CarteEnJeu) => trouverSurPlateau(partie, carte.uid)?.indice;
  const moyenne = (indice: 0 | 1, valeur: number) => {
    const reelle = reduire(valeur, protege(indice, 'moyenne'));
    if (reelle !== 0) changerMoyenne(partie, indice, reelle);
    else partie.journal.push(`La moyenne du joueur ${indice + 1} ne bouge pas.`);
  };

  switch (regle.type) {
    case 'moyenne':
      moyenne(camp(regle.joueur), regle.valeur);
      break;
    case 'fixer_moyenne': {
      const indice = camp(regle.joueur);
      moyenne(indice, regle.valeur - partie.joueurs[indice].moyenne);
      break;
    }
    case 'rapprocher_moyenne': {
      // La moitié de l'écart, arrondie vers 0 (un écart de 1 ne change rien).
      const indice = camp(regle.joueur);
      const ecart = regle.valeur - partie.joueurs[indice].moyenne;
      moyenne(indice, Math.sign(ecart) * Math.floor(Math.abs(ecart) / 2));
      break;
    }
    case 'actions': {
      const valeur = reduire(regle.valeur, protege(camp(regle.joueur), 'actions'));
      if (regle.joueur === 'soi' && regle.quand === 'maintenant') {
        partie.actionsRestantes = Math.max(0, partie.actionsRestantes + valeur);
      } else {
        partie.joueurs[camp(regle.joueur)].actionsProchainTour += valeur;
      }
      partie.journal.push(`Actions : ${valeur > 0 ? '+' : ''}${valeur} ${regle.quand === 'maintenant' && regle.joueur === 'soi' ? 'ce tour-ci' : 'au prochain tour'}.`);
      break;
    }
    case 'degats':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        const perte = Math.max(0, regle.valeur - protege(proprietaire(carte), 'cartes'));
        carte.vie -= perte;
        partie.journal.push(`${carte.nom} perd ${perte} de vie.`);
      }
      break;
    case 'degats_de': {
      const de = 1 + Math.floor(tirerHasard(partie) * regle.faces);
      partie.journal.push(`Le dé à ${regle.faces} faces donne ${de}.`);
      appliquerEffet(partie, { type: 'degats', valeur: de, cible: regle.cible }, source, choix, attenuation);
      break;
    }
    case 'tuer':
      for (const carte of touchees(partie, regle.cible, source, choix)) carte.vie = 0;
      break;
    case 'stats':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        const reduction = protege(proprietaire(carte), 'cartes');
        carte.vie += reduire(regle.vie, reduction);
        carte.attaque = Math.max(0, carte.attaque + reduire(regle.attaque, reduction));
        partie.journal.push(`${carte.nom} : ${carte.vie} de vie, ${carte.attaque} d'attaque.`);
      }
      break;
    case 'fixer_stats':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        carte.vie = regle.vie;
        carte.attaque = regle.attaque;
        partie.journal.push(`${carte.nom} passe à ${carte.vie} de vie et ${carte.attaque} d'attaque.`);
      }
      break;
    case 'piocher':
      for (let i = 0; i < regle.nombre; i++) piocher(soi);
      break;
    case 'defausser_main':
      for (let i = 0; i < regle.nombre && autre.main.length > 0; i++) {
        const [carte] = autre.main.splice(Math.floor(tirerHasard(partie) * autre.main.length), 1);
        autre.licenciement.push(carte);
        partie.journal.push(`Le joueur ${indiceAutre + 1} défausse ${carte.nom}.`);
      }
      break;
    case 'bloquer_attaque':
      poserEtat(partie, touchees(partie, regle.cible, source, choix), 'endormie', regle.tours, source);
      break;
    case 'endormir':
      poserEtat(partie, touchees(partie, regle.cible, source, choix), 'endormie', regle.tours, source, true);
      break;
    case 'vol_de_vie':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        poserEtat(partie, [carte], 'vol_de_vie', null, source);
        partie.journal.push(`${carte.nom} vole de la vie : ses attaques font gagner de la moyenne.`);
      }
      break;
    case 'attaque_couteuse': {
      const enPlus = Math.max(0, regle.actions - 1 - protege(indiceAutre, 'actions'));
      if (enPlus === 0) {
        partie.journal.push(`La prochaine attaque du joueur ${indiceAutre + 1} coûte toujours 1 action.`);
        break;
      }
      autre.etats = autre.etats.filter((etat) => etat.genre !== 'attaque_couteuse');
      autre.etats.push({
        genre: 'attaque_couteuse',
        jusquAuTour: POUR_TOUJOURS,
        source: source.genre === 'sort' ? null : source.uid,
        valeur: 1 + enPlus,
      });
      partie.journal.push(`La prochaine attaque du joueur ${indiceAutre + 1} coûtera ${1 + enPlus} actions.`);
      break;
    }
    case 'voir_main':
      soi.etats.push({ genre: 'main_adverse_visible', jusquAuTour: partie.tour + 1, source: source.genre === 'sort' ? null : source.uid });
      partie.journal.push(
        autre.main.length > 0
          ? `Main du joueur ${indiceAutre + 1} : ${autre.main.map((c) => c.nom).join(', ')}.`
          : `La main du joueur ${indiceAutre + 1} est vide.`,
      );
      break;
    case 'seule_attaquante':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        autre.etats.push({
          genre: 'attaquante_designee',
          jusquAuTour: partie.tour + 2 * regle.tours,
          source: source.genre === 'sort' ? null : source.uid,
          carte: carte.uid,
        });
        partie.journal.push(`Le joueur ${indiceAutre + 1} ne peut plus attaquer qu'avec ${carte.nom}.`);
      }
      break;
    case 'immuniser':
      poserEtat(partie, touchees(partie, regle.cible, source, choix), 'immunisee', regle.tours, source);
      break;
    case 'sans_effet':
      poserEtat(partie, touchees(partie, regle.cible, source, choix), 'sans_effet', regle.tours, source);
      break;
    case 'retirer_malus':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        carte.etats = carte.etats.filter((etat) => etat.genre === 'immunisee');
        carte.attaque = Math.max(carte.attaque, carte.attaqueBase);
      }
      break;
    case 'retour_main':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        const retire = retirerDuPlateau(partie, carte.uid);
        if (!retire) continue;
        remettreANeuf(retire.carte);
        partie.joueurs[retire.indice].main.push(retire.carte);
        partie.journal.push(`${carte.nom} revient dans la main.`);
      }
      break;
    case 'echanger':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        const indice = proprietaire(carte);
        if (indice !== undefined) changerDeSalle(partie, indice, carte);
      }
      break;
    case 'copier':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        if (soi.salleDesProfs.length >= partie.regles.places_salle_des_profs) {
          partie.journal.push(`La salle des profs est pleine : pas de copie de ${carte.nom}.`);
          continue;
        }
        partie.copies += 1;
        const copie: CarteEnJeu = JSON.parse(JSON.stringify(carte));
        copie.uid = `copie-${partie.copies}-${carte.uid}`;
        // La copie garde son effet, sauf s'il copie à son tour : sinon Godeux se recopie sans fin.
        copie.effetUtilise = carte.regle?.type === 'copier';
        remettreANeuf(copie);
        soi.salleDesProfs.push(copie);
        partie.journal.push(`Une copie de ${carte.nom} arrive en salle des profs.`);
      }
      break;
    case 'retirer_doublons': {
      const vus = new Set<string>();
      for (const carte of cartesDuPlateau(autre)) {
        if (vus.has(carte.idCarte) && !estImmunisee(partie, carte)) licencier(partie, indiceAutre, carte.uid);
        vus.add(carte.idCarte);
      }
      break;
    }
    case 'chercher': {
      const index = soi.pioche.findIndex((c) => c.genre === 'personnage');
      if (index >= 0) {
        const [carte] = soi.pioche.splice(index, 1);
        soi.main.push(carte);
        partie.journal.push(`Le joueur ${indiceSoi + 1} va chercher ${carte.nom} dans sa pioche.`);
      }
      break;
    }
    case 'recuperer': {
      const index = soi.licenciement.map((c) => c.uid !== source.uid).lastIndexOf(true);
      if (index >= 0) {
        const [carte] = soi.licenciement.splice(index, 1);
        remettreANeuf(carte);
        soi.main.push(carte);
        partie.journal.push(`${carte.nom} revient du licenciement dans la main.`);
      }
      break;
    }
    case 'passer_tour':
      autre.passeProchainTour = true;
      partie.journal.push(`Le joueur ${indiceAutre + 1} passera son prochain tour.`);
      break;
    case 'geler_moyenne':
    case 'bloquer_effets_profs':
      autre.etats.push({
        genre: regle.type === 'geler_moyenne' ? 'moyenne_gelee' : 'effets_profs_bloques',
        jusquAuTour: partie.tour + 2 * regle.tours,
        source: source.genre === 'sort' ? null : source.uid,
      });
      break;
    case 'effet_du_deck':
      effetDuDeck(partie, source, attenuation);
      break;
    case 'hasard': {
      const option = regle.options[Math.floor(tirerHasard(partie) * regle.options.length)];
      appliquerEffet(partie, option, source, choix, attenuation);
      break;
    }
    case 'plusieurs':
      for (const effet of regle.effets) appliquerEffet(partie, effet, source, choix, attenuation);
      break;
    case 'choix':
      // L'option choisie est appliquée par le moteur (action.option) : rien à faire ici.
      break;
    case 'annuler_effet':
    case 'attenuer':
    case 'condamner_lanceur':
      // Réactions : appliquées par resoudreReaction, jamais comme effet direct.
      break;
    case 'attaque_de':
      // Effet permanent : appliqué par le moteur à chaque attaque de la carte.
      break;
  }
}

// T-shirt de Roirand : un effet tiré au hasard parmi ceux des personnages de son deck
// (pioche, main, plateau ou licenciement), joué par la carte source sur une cible au hasard.
function effetDuDeck(partie: Partie, source: CarteEnJeu, attenuation: Attenuation | undefined) {
  const soi = partie.joueurs[partie.actif];
  const cartes = [...soi.pioche, ...soi.main, ...cartesDuPlateau(soi), ...soi.licenciement];
  const effets = cartes
    .filter(
      (c) =>
        c.genre === 'personnage' &&
        c.regle &&
        !estReaction(c.regle) &&
        !estPermanent(c.regle) &&
        c.regle.type !== 'effet_du_deck',
    )
    .map((c) => ({ carte: c, regle: c.regle! }));
  if (effets.length === 0) {
    partie.journal.push("Aucun effet à copier dans le deck : il ne se passe rien.");
    return;
  }
  const tire = effets[Math.floor(tirerHasard(partie) * effets.length)];
  const regle = tire.regle.type === 'choix'
    ? tire.regle.options[Math.floor(tirerHasard(partie) * tire.regle.options.length)]
    : tire.regle;
  partie.journal.push(`${source.nom} joue l'effet de ${tire.carte.nom} : ${tire.carte.nomEffet}.`);
  const cibles = ciblesPossibles(partie, regle, source);
  if (cibles !== null && cibles.length === 0) {
    partie.journal.push("Aucune cible possible : l'effet ne fait rien.");
    return;
  }
  const cible = cibles ? cibles[Math.floor(tirerHasard(partie) * cibles.length)].uid : undefined;
  appliquerEffet(partie, regle, source, cible, attenuation);
}

// Effets simples contenus dans un effet (dans un hasard, plusieurs ou choix).
function effetsSimples(regle: RegleEffet): RegleEffet[] {
  if (regle.type === 'plusieurs') return regle.effets.flatMap(effetsSimples);
  if (regle.type === 'hasard' || regle.type === 'choix') return regle.options.flatMap(effetsSimples);
  return [regle];
}

const CIBLES_ADVERSES: Cible[] = [
  'carte_adverse',
  'carte_adverse_classe',
  'carte_adverse_profs',
  'salle_de_classe_adverse',
  'toutes_les_salles',
  'carte_adverse_au_hasard',
];

// Vrai si l'effet lancé peut faire perdre de la moyenne, des actions, de la vie ou de l'attaque
// au joueur qui réagit (l'adverse du lanceur).
function faitPerdre(partie: Partie, regle: RegleEffet, indiceReagit: 0 | 1): boolean {
  return effetsSimples(regle).some((effet) => {
    switch (effet.type) {
      case 'moyenne':
        return effet.joueur === 'adverse' && effet.valeur < 0;
      case 'fixer_moyenne':
      case 'rapprocher_moyenne':
        return effet.joueur === 'adverse' && effet.valeur < partie.joueurs[indiceReagit].moyenne;
      case 'attaque_couteuse':
        return effet.actions > 1;
      case 'actions':
        return effet.joueur === 'adverse' && effet.valeur < 0;
      case 'degats':
      case 'degats_de':
        return CIBLES_ADVERSES.includes(effet.cible);
      case 'stats':
        return CIBLES_ADVERSES.includes(effet.cible) && (effet.vie < 0 || effet.attaque < 0);
      default:
        return false;
    }
  });
}

// Vrai si l'effet lancé touche la salle de classe du joueur qui réagit.
function toucheSalleDeClasse(partie: Partie, regle: RegleEffet, lance: Omit<ReactionEnAttente, 'joueur'>, indiceReagit: 0 | 1): boolean {
  const classe = partie.joueurs[indiceReagit].salleDeClasse;
  if (!classe.some(Boolean)) return false;
  return effetsSimples(regle).some((effet) => {
    if (!('cible' in effet)) return false;
    if (effet.cible === 'carte_adverse_classe' || effet.cible === 'salle_de_classe_adverse' || effet.cible === 'toutes_les_salles') {
      return true;
    }
    return effet.cible === 'carte_adverse' && classe.some((c) => c?.uid === lance.cible);
  });
}

// Vrai si la réaction a un intérêt contre l'effet lancé (sinon elle n'est pas proposée).
export function reactionUtile(partie: Partie, reaction: RegleReaction, lance: Omit<ReactionEnAttente, 'joueur'>): boolean {
  const regle = lance.source.regle;
  if (!regle) return false;
  const effet = regle.type === 'choix' && lance.option !== undefined ? regle.options[lance.option] : regle;
  const indiceReagit = adversaire(partie);
  switch (reaction.type) {
    case 'annuler_effet':
      return true;
    case 'attenuer':
      return faitPerdre(partie, effet, indiceReagit);
    case 'condamner_lanceur':
      return toucheSalleDeClasse(partie, effet, lance, indiceReagit);
  }
}

// Suite d'une réaction, une fois l'effet adverse appliqué (Général Kamp : le lanceur est condamné).
export function resoudreReaction(partie: Partie, reaction: RegleReaction, carte: CarteEnJeu, lance: ReactionEnAttente) {
  if (reaction.type !== 'condamner_lanceur') return;
  const lanceur = partie.joueurs[partie.actif];
  // Le lanceur d'un effet est la carte ; celui d'un sort, toute la salle de classe du joueur qui l'a joué.
  const condamnees =
    lance.genre === 'effet'
      ? cartesDuPlateau(lanceur).filter((c) => c.uid === lance.source.uid)
      : sansNull(lanceur.salleDeClasse);
  for (const c of condamnees) {
    c.etats.push({ genre: 'condamnee', jusquAuTour: partie.tour + 2 * reaction.tours, source: carte.uid });
    partie.journal.push(`${c.nom} est condamnée : au prochain tour, elle meurt si elle est attaquée.`);
  }
}
