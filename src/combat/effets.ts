// Application des effets programmés (champ "regle" des cartes, voir src/donnees/effets.ts).
// Un effet se joue toujours pendant le tour de son propriétaire : « soi » est le joueur actif.

import { cibleAChoisir, type Cible, type RegleEffet } from '../donnees/effets';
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
  tirerHasard,
} from './partie';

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
    case 'toutes_les_salles':
      return [...adverses(cartesDuPlateau(autre)), ...cartesDuPlateau(soi)];
  }
}

// Cartes que le joueur peut viser avec cet effet, ou null si l'effet ne demande pas de choisir.
export function ciblesPossibles(partie: Partie, regle: RegleEffet, source: CarteEnJeu): CarteEnJeu[] | null {
  const cible = cibleAChoisir(regle);
  if (!cible) return null;
  let liste = candidates(partie, cible, source);
  const effetCible = regle.type === 'plusieurs' ? regle.effets.find((e) => cibleAChoisir(e)) : regle;
  // Un échange demande une carte en salle des profs adverse pour prendre la place de la cible.
  if (effetCible?.type === 'echanger') {
    liste = partie.joueurs[adversaire(partie)].salleDesProfs.length > 0 ? liste : [];
  }
  if (effetCible?.type === 'retour_main') liste = liste.filter((c) => c.uid !== source.uid);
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

function poserEtat(partie: Partie, cartes: CarteEnJeu[], genre: EtatCarte['genre'], tours: number, source: CarteEnJeu) {
  for (const carte of cartes) {
    carte.etats.push({ genre, jusquAuTour: partie.tour + 2 * tours, source: source.genre === 'sort' ? null : source.uid });
  }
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

export function appliquerEffet(partie: Partie, regle: RegleEffet, source: CarteEnJeu, choix: string | undefined) {
  const indiceSoi = partie.actif;
  const indiceAutre = adversaire(partie);
  const soi = partie.joueurs[indiceSoi];
  const autre = partie.joueurs[indiceAutre];
  const camp = (joueur: 'soi' | 'adverse') => (joueur === 'soi' ? indiceSoi : indiceAutre);

  switch (regle.type) {
    case 'moyenne':
      changerMoyenne(partie, camp(regle.joueur), regle.valeur);
      break;
    case 'fixer_moyenne': {
      const indice = camp(regle.joueur);
      changerMoyenne(partie, indice, regle.valeur - partie.joueurs[indice].moyenne);
      break;
    }
    case 'actions':
      if (regle.joueur === 'soi' && regle.quand === 'maintenant') {
        partie.actionsRestantes = Math.max(0, partie.actionsRestantes + regle.valeur);
      } else {
        partie.joueurs[camp(regle.joueur)].actionsProchainTour += regle.valeur;
      }
      partie.journal.push(`Actions : ${regle.valeur > 0 ? '+' : ''}${regle.valeur} ${regle.quand === 'maintenant' && regle.joueur === 'soi' ? 'ce tour-ci' : 'au prochain tour'}.`);
      break;
    case 'degats':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        carte.vie -= regle.valeur;
        partie.journal.push(`${carte.nom} perd ${regle.valeur} de vie.`);
      }
      break;
    case 'tuer':
      for (const carte of touchees(partie, regle.cible, source, choix)) carte.vie = 0;
      break;
    case 'stats':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        carte.vie += regle.vie;
        carte.attaque = Math.max(0, carte.attaque + regle.attaque);
        partie.journal.push(`${carte.nom} : ${carte.vie} de vie, ${carte.attaque} d'attaque.`);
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
        const place = autre.salleDeClasse.findIndex((c) => c?.uid === carte.uid);
        const remplacante = autre.salleDesProfs.shift();
        if (place < 0 || !remplacante) continue;
        autre.salleDeClasse[place] = remplacante;
        autre.salleDesProfs.push(carte);
        partie.journal.push(`${carte.nom} retourne en salle des profs, ${remplacante.nom} prend sa place.`);
      }
      break;
    case 'copier':
      for (const carte of touchees(partie, regle.cible, source, choix)) {
        partie.copies += 1;
        const copie: CarteEnJeu = JSON.parse(JSON.stringify(carte));
        copie.uid = `copie-${partie.copies}-${carte.uid}`;
        copie.effetUtilise = false;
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
    case 'hasard': {
      const option = regle.options[Math.floor(tirerHasard(partie) * regle.options.length)];
      appliquerEffet(partie, option, source, choix);
      break;
    }
    case 'plusieurs':
      for (const effet of regle.effets) appliquerEffet(partie, effet, source, choix);
      break;
  }
}
