// Règles du semestre (demande de GornSoup, 2026-10-05) : partiels, calendrier universitaire,
// machine à café, heures sup, premier tour du second joueur sans attaque, matières.
import { aleatoireAvecGraine } from '../../boosters/tirage';
import { donnees, type Evenement, type Regles } from '../../donnees';
import {
  Action,
  actionsPossibles,
  CarteEnJeu,
  creerPartie,
  enMortSubite,
  evenementEnCours,
  jouer,
  mainAdverseVisible,
  Partie,
  prochainEvenement,
  reglesDeBase,
  semaineDuTour,
  tirerCalendrier,
} from '../partie';
import { construirePlateau, CotePlateau } from '../plateauDeTest';

const { personnages, sorts, regles: reglesDuJeu } = donnees();
const base = reglesDeBase(reglesDuJeu);
const MATIERES: Record<string, string> = { kamp: 'Dev', tonin: 'Dev', lolive: 'Dev', staddon: 'Maths' };
const catalogue = {
  personnages: personnages.map((p) => ({ ...p, vie: 3, attaque: 2, ...(MATIERES[p.id] ? { matiere: MATIERES[p.id] } : {}) })),
  sorts,
};

function plateau(regles: Regles, soi: CotePlateau, adverse: CotePlateau = {}): Partie {
  return construirePlateau(catalogue, regles, { pioche: ['kamp', 'kamp', 'kamp'], ...soi }, { pioche: ['kamp', 'kamp', 'kamp'], ...adverse });
}

function carte(partie: Partie, joueur: 0 | 1, idCarte: string, rang = 0): CarteEnJeu {
  const j = partie.joueurs[joueur];
  const toutes = [...j.salleDeClasse.filter((c): c is CarteEnJeu => c !== null), ...j.salleDesProfs, ...j.main];
  const trouvee = toutes.filter((c) => c.idCarte === idCarte)[rang];
  if (!trouvee) throw new Error(`${idCarte} introuvable chez le joueur ${joueur + 1}`);
  return trouvee;
}

function reussir(partie: Partie, action: Action): Partie {
  const resultat = jouer(partie, action);
  if (!resultat.ok) throw new Error(`${JSON.stringify(action)} refusée : ${resultat.erreur}`);
  return resultat.partie;
}

const finirTour = (partie: Partie) => reussir(partie, { type: 'finir_tour' });

function evenement(regle: Evenement['regle']): Evenement {
  return { id: 'essai', nom: 'Essai', texte: 'Événement d’essai.', regle };
}

// Partie dont l'événement d'essai a lieu pendant la semaine en cours (semaine 1).
function avecEvenement(regle: Evenement['regle'], soi: CotePlateau, adverse: CotePlateau = {}): Partie {
  const regles: Regles = { ...base, calendrier: { tous_les: 3, evenements: [evenement(regle)] } };
  return { ...plateau(regles, soi, adverse), calendrier: [{ semaine: 1, id: 'essai' }] };
}

describe('partiels', () => {
  const regles: Regles = { ...base, partiels: { semaines: 2 } };

  it('une semaine dure un tour de chaque joueur', () => {
    expect([1, 2, 3, 4, 19, 20].map(semaineDuTour)).toEqual([1, 1, 2, 2, 10, 10]);
  });

  it('à la fin de la dernière semaine, la meilleure moyenne gagne', () => {
    let partie = plateau(regles, { moyenne: 12 }, { moyenne: 15 });
    for (let i = 0; i < 3; i++) partie = finirTour(partie);
    expect(partie.vainqueur).toBeNull();
    partie = finirTour(partie);
    expect(partie.vainqueur).toBe(1);
    expect(partie.finAuxPartiels).toBe(true);
    expect(partie.journal.at(-1)).toContain('Partiels');
    expect(actionsPossibles(partie)).toEqual([]);
  });

  it('à égalité de moyenne, le plus de profs en salle de classe gagne, puis celui qui a commencé en second', () => {
    let partie = plateau(regles, { classe: ['kamp'] }, { profs: ['kamp', 'kamp'] });
    for (let i = 0; i < 4; i++) partie = finirTour(partie);
    expect(partie.vainqueur).toBe(0);
    let egal: Partie = { ...plateau(regles, {}, {}), premier: 0 };
    for (let i = 0; i < 4; i++) egal = finirTour(egal);
    expect(egal.vainqueur).toBe(1);
  });
});

describe('mort subite', () => {
  const regles: Regles = { ...base, partiels: { semaines: 2, mort_subite: true } };
  const attaque = (partie: Partie) =>
    reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'kamp').uid, cible: carte(partie, 1, 'tonin').uid });

  it('avant la dernière semaine, une attaque fait ses dégâts habituels', () => {
    const partie = attaque({ ...plateau(regles, { classe: ['kamp'] }, { classe: ['tonin'] }), tour: 1 });
    expect(enMortSubite(partie)).toBe(false);
    expect(carte(partie, 1, 'tonin').vie).toBe(1);
  });

  it('à partir de la dernière semaine, chaque attaque licencie la carte visée', () => {
    const partie = attaque({ ...plateau(regles, { classe: ['kamp'] }, { classe: ['tonin'] }), tour: 3 });
    expect(enMortSubite(partie)).toBe(true);
    expect(partie.joueurs[1].salleDeClasse.every((c) => c === null)).toBe(true);
    expect(partie.journal.some((l) => l.startsWith('Mort subite'))).toBe(true);
  });

  it('pas de verdict aux partiels : la partie continue, annoncée une seule fois', () => {
    let partie = plateau(regles, { moyenne: 12 }, { moyenne: 15 });
    for (let i = 0; i < 8; i++) partie = finirTour(partie);
    expect(partie.vainqueur).toBeNull();
    expect(partie.finAuxPartiels).toBeUndefined();
    expect(partie.journal.filter((l) => l.includes('mort subite')).length).toBe(1);
  });
});

describe('coût du licenciement', () => {
  it('un prof licencié fait perdre `cout_licenciement` de moyenne à son joueur', () => {
    const regles: Regles = { ...base, cout_licenciement: 3 };
    let partie = { ...plateau(regles, { classe: ['kamp'] }, { classe: ['tonin'], moyenne: 15 }), tour: 3 };
    carte(partie, 1, 'tonin').vie = 1;
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'kamp').uid, cible: carte(partie, 1, 'tonin').uid });
    expect(partie.joueurs[1].moyenne).toBe(12);
    expect(partie.joueurs[0].moyenne).toBe(regles.moyenne_depart);
  });
});

describe('fin de la mort subite et second joueur', () => {
  it('en mort subite, chaque joueur perd `perte_par_tour` de moyenne à chacun de ses tours', () => {
    const regles: Regles = { ...base, partiels: { semaines: 2, mort_subite: true, perte_par_tour: 2 } };
    let partie = plateau(regles, { moyenne: 12 }, { moyenne: 5 });
    partie = finirTour(partie);
    expect(partie.joueurs[1].moyenne).toBe(5);
    partie = finirTour(partie);
    expect(partie.joueurs[0].moyenne).toBe(10);
    partie = finirTour(partie);
    expect(partie.joueurs[1].moyenne).toBe(3);
    partie = finirTour(partie);
    partie = finirTour(partie);
    expect(partie.joueurs[1].moyenne).toBe(1);
    expect(partie.vainqueur).toBeNull();
    partie = finirTour(partie);
    partie = finirTour(partie);
    expect(partie.vainqueur).toBe(0);
  });

  it('le joueur qui commence en second a ses actions en plus à son premier tour', () => {
    const regles: Regles = { ...base, second_joueur: { actions: 1 } };
    const ids = catalogue.personnages.slice(0, 20).map((p) => p.id);
    let partie = creerPartie({ decks: [ids, ids], catalogue, regles, aleatoire: aleatoireAvecGraine(1) });
    expect(partie.actionsRestantes).toBe(regles.actions_par_tour);
    partie = finirTour(partie);
    expect(partie.actionsRestantes).toBe(regles.actions_par_tour + 1);
    partie = finirTour(partie);
    partie = finirTour(partie);
    expect(partie.actionsRestantes).toBe(regles.actions_par_tour);
  });
});

describe('calendrier universitaire', () => {
  it('tire un événement toutes les 3 semaines avant les partiels, sans répétition tant qu’il en reste', () => {
    const prevus = tirerCalendrier(reglesDuJeu, aleatoireAvecGraine(3));
    expect(prevus.map((e) => e.semaine)).toEqual([3, 6, 9]);
    expect(new Set(prevus.map((e) => e.id)).size).toBe(3);
    expect(tirerCalendrier(base, aleatoireAvecGraine(3))).toEqual([]);
  });

  it('annonce le prochain événement et le fait durer une semaine', () => {
    const partie = creerPartie({
      decks: [Array(20).fill('kamp'), Array(20).fill('kamp')],
      catalogue,
      regles: reglesDuJeu,
      aleatoire: aleatoireAvecGraine(1),
    });
    expect(evenementEnCours(partie)).toBeNull();
    expect(prochainEvenement(partie)?.semaine).toBe(3);
    const semaine3 = { ...partie, tour: 5 };
    expect(evenementEnCours(semaine3)?.id).toBe(partie.calendrier![0].id);
    expect(evenementEnCours({ ...partie, tour: 7 })).toBeNull();
  });

  it('attaques interdites', () => {
    const partie = avecEvenement({ attaques_interdites: true }, { classe: ['kamp'] }, { classe: ['kamp'] });
    expect(actionsPossibles(partie).some((a) => a.type === 'attaquer')).toBe(false);
  });

  it('attaques plus fortes', () => {
    let partie = avecEvenement({ attaque_bonus: 1 }, { classe: ['kamp'] }, { classe: ['kamp'] });
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'kamp').uid, cible: carte(partie, 1, 'kamp').uid });
    expect(partie.joueurs[1].salleDeClasse[0]).toBeNull();
  });

  it('actions en moins, sorts interdits, mains visibles', () => {
    let partie = avecEvenement({ actions: -1, sorts_interdits: true, mains_visibles: true }, { main: ['alternance'] });
    expect(actionsPossibles(partie).some((a) => a.type === 'sort')).toBe(false);
    expect(mainAdverseVisible(partie, 0)).toBe(true);
    partie = finirTour(partie);
    expect(partie.actionsRestantes).toBe(base.actions_par_tour - 1);
  });

  it('soin des profs, sans dépasser leur vie d’origine', () => {
    let partie = avecEvenement({ soin: 1 }, {}, { classe: ['kamp', 'tonin'] });
    partie.joueurs[1].salleDeClasse[0]!.vie = 1;
    partie = finirTour(partie);
    expect(partie.joueurs[1].salleDeClasse.map((c) => c?.vie)).toEqual([2, 3, undefined]);
  });

  it('le joueur qui a la moyenne la plus basse pioche', () => {
    let partie = avecEvenement({ pioche_moyenne_basse: 2 }, { moyenne: 20 }, { moyenne: 10 });
    const main = partie.joueurs[1].main.length;
    partie = finirTour(partie);
    expect(partie.joueurs[1].main.length).toBe(main + base.pioche_debut_tour + 2);
  });
});

describe('machine à café', () => {
  const regles: Regles = { ...base, cafe: { max: 2, tous_les: 1 } };

  it('un prof licencié donne une tasse, sans dépasser le maximum', () => {
    let partie = plateau({ ...base, cafe: { max: 1, tous_les: 9 } }, { classe: ['kamp'] }, { classe: ['tonin', 'lolive'] });
    partie.joueurs[1].salleDeClasse.forEach((c) => c && (c.vie = 1));
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'kamp').uid, cible: carte(partie, 1, 'tonin').uid });
    expect(partie.joueurs[1].cafe).toBe(1);
    partie = finirTour(finirTour(partie));
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'kamp').uid, cible: carte(partie, 1, 'lolive').uid });
    expect(partie.joueurs[1].cafe).toBe(1);
  });

  it('une tasse au début de son tour toutes les `tous_les` semaines, une fois par semaine', () => {
    let partie = plateau(regles, {});
    partie = finirTour(partie);
    expect(partie.joueurs[1].cafe).toBe(1);
    partie = finirTour(partie);
    expect(partie.joueurs[0].cafe).toBe(1);
  });

  it('une tasse paie l’effet d’un prof à la place d’une action', () => {
    let partie = plateau(regles, { classe: ['bouchelaghem'] });
    partie.joueurs[0].cafe = 1;
    partie = reussir(partie, { type: 'effet', carte: carte(partie, 0, 'bouchelaghem').uid });
    expect(partie.actionsRestantes).toBe(base.actions_par_tour);
    expect(partie.joueurs[0].cafe).toBe(0);
  });

  it('sans tasse ni action, l’effet ne se joue pas', () => {
    const partie = { ...plateau(regles, { classe: ['bouchelaghem'] }), actionsRestantes: 0 };
    expect(actionsPossibles(partie).some((a) => a.type === 'effet')).toBe(false);
    partie.joueurs[0].cafe = 1;
    expect(actionsPossibles(partie).some((a) => a.type === 'effet')).toBe(true);
  });
});

describe('heures sup', () => {
  it('garde une action pas utilisée pour le tour suivant, une au plus', () => {
    let partie = plateau({ ...base, heures_sup: 1 }, {});
    partie = finirTour(partie);
    expect(partie.joueurs[0].heuresSup).toBe(1);
    partie = finirTour(partie);
    expect(partie.actionsRestantes).toBe(base.actions_par_tour + 1);
    expect(partie.joueurs[0].heuresSup).toBe(0);
  });

  it('sans le réglage, rien n’est gardé', () => {
    const partie = finirTour(finirTour(plateau(base, {})));
    expect(partie.actionsRestantes).toBe(base.actions_par_tour);
  });
});

describe('tours sans attaque', () => {
  it('personne n’attaque pendant les tours listés, puis normalement', () => {
    let partie = plateau({ ...base, tours_sans_attaque: [1] }, { classe: ['kamp'] }, { classe: ['kamp'] });
    expect(jouer(partie, { type: 'attaquer', carte: carte(partie, 0, 'kamp').uid, cible: carte(partie, 1, 'kamp').uid })).toEqual({
      ok: false,
      erreur: "Pas d'attaque à son premier tour.",
    });
    partie = finirTour(partie);
    expect(partie.tour).toBe(2);
    expect(actionsPossibles(partie).some((a) => a.type === 'attaquer')).toBe(true);
  });
});

describe('matières', () => {
  const regles: Regles = { ...base, matieres: { liste: ['Dev', 'Maths'], bonus_attaque: 1, ue_validee: 2 } };

  it('deux profs de la même matière côte à côte frappent plus fort', () => {
    let partie = plateau(regles, { classe: ['kamp', 'tonin', null] }, { classe: ['lolive'] });
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'kamp').uid, cible: carte(partie, 1, 'lolive').uid });
    expect(partie.joueurs[1].salleDeClasse[0]).toBeNull();
  });

  it('pas de bonus sans voisin de la même matière', () => {
    let partie = plateau(regles, { classe: ['kamp', null, 'tonin'] }, { classe: ['lolive'] });
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'kamp').uid, cible: carte(partie, 1, 'lolive').uid });
    expect(partie.joueurs[1].salleDeClasse[0]?.vie).toBe(1);
  });

  it('une salle de classe d’une seule matière valide l’UE, une fois par partie', () => {
    let partie = plateau(regles, { classe: ['kamp', 'tonin', null], profs: ['lolive'], moyenne: 10 });
    partie = reussir(partie, { type: 'avancer', carte: carte(partie, 0, 'lolive').uid, place: 2 });
    expect(partie.joueurs[0].moyenne).toBe(12);
    expect(partie.joueurs[0].ueValidee).toBe(true);
    partie = finirTour(partie);
    expect(partie.joueurs[0].moyenne).toBe(12);
  });

  it('une salle de classe de matières mélangées ne valide rien', () => {
    let partie = plateau(regles, { classe: ['kamp', 'tonin', null], profs: ['staddon'], moyenne: 10 });
    partie = reussir(partie, { type: 'avancer', carte: carte(partie, 0, 'staddon').uid, place: 2 });
    expect(partie.joueurs[0].moyenne).toBe(10);
  });
});

describe('parties complètes avec toutes les règles du jeu', () => {
  it('finissent au plus tard aux partiels, sans mort subite', () => {
    const regles: Regles = { ...reglesDuJeu, partiels: { semaines: 10 } };
    const semaines = regles.partiels!.semaines;
    const ids = catalogue.personnages.map((p) => p.id);
    for (let graine = 0; graine < 20; graine++) {
      const hasard = aleatoireAvecGraine(graine);
      const deck = () => Array.from({ length: 20 }, () => ids[Math.floor(hasard() * ids.length)]);
      let partie = creerPartie({ decks: [deck(), deck()], catalogue, regles, aleatoire: hasard });
      while (partie.vainqueur === null) {
        const actions = actionsPossibles(partie);
        partie = reussir(partie, actions[Math.floor(hasard() * actions.length)]);
      }
      expect(semaineDuTour(partie.tour)).toBeLessThanOrEqual(semaines);
    }
  });

  it('se jouent en mort subite sans action refusée', () => {
    const ids = catalogue.personnages.map((p) => p.id);
    let mortsSubites = 0;
    for (let graine = 0; graine < 20; graine++) {
      const hasard = aleatoireAvecGraine(graine);
      const deck = () => Array.from({ length: 20 }, () => ids[Math.floor(hasard() * ids.length)]);
      let partie = creerPartie({ decks: [deck(), deck()], catalogue, regles: reglesDuJeu, aleatoire: hasard });
      for (let n = 0; n < 1500 && partie.vainqueur === null; n++) {
        const actions = actionsPossibles(partie);
        partie = reussir(partie, actions[Math.floor(hasard() * actions.length)]);
      }
      if (partie.journal.some((l) => l.startsWith('Mort subite'))) mortsSubites++;
    }
    expect(mortsSubites).toBeGreaterThan(0);
  });
});
