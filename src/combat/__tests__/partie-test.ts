import type { Personnage, Regles, Sort } from '../../donnees';
import { Action, actionsPossibles, creerPartie, jouer, Partie } from '../partie';
import { aleatoireAvecGraine } from '../../boosters/tirage';

const regles: Regles = {
  moyenne_depart: 20,
  places_salle_de_classe: 3,
  actions_par_tour: 3,
  main_depart: 5,
  pioche_debut_tour: 1,
  taille_deck: 20,
  exemplaires_max_par_carte: 2,
  premier_joueur: 'hasard',
};

function personnage(id: string, vie: number | null, attaque: number | null): Personnage {
  return { id, nom: id, vie, attaque, effet: null, secrete: false, description: null };
}

const catalogue = {
  personnages: [
    personnage('fort', 4, 3),
    personnage('faible', 2, 1),
    personnage('pacifiste', 3, 0),
    personnage('inconnu', null, null),
  ],
  sorts: [{ id: 'ru', nom: 'RU', categorie: 'ses_bancs', effet: '+1 vie', type: 'bonus' } as Sort],
};

const deckFort = Array.from({ length: 20 }, (_, i) => (i % 2 ? 'fort' : 'faible'));

function nouvellePartie(graine = 1, decks: [string[], string[]] = [deckFort, deckFort]): Partie {
  return creerPartie({ decks, catalogue, regles, aleatoire: aleatoireAvecGraine(graine) });
}

function appliquer(partie: Partie, ...actions: Action[]): Partie {
  return actions.reduce((p, action) => {
    const resultat = jouer(p, action);
    if (!resultat.ok) throw new Error(`${JSON.stringify(action)} refusée : ${resultat.erreur}`);
    return resultat.partie;
  }, partie);
}

function erreur(partie: Partie, action: Action): string {
  const resultat = jouer(partie, action);
  if (resultat.ok) throw new Error(`${JSON.stringify(action)} aurait dû être refusée`);
  return resultat.erreur;
}

// Construit directement un état de test : le joueur actif est le joueur 1.
function plateau(options: {
  main?: string[];
  profs?: string[];
  classe?: (string | null)[];
  classeAdverse?: (string | null)[];
  profsAdverses?: string[];
  pioche?: string[];
  moyenneAdverse?: number;
}): Partie {
  let compteur = 0;
  const carte = (idCarte: string) => {
    const def = catalogue.personnages.find((p) => p.id === idCarte);
    return def
      ? { uid: `${idCarte}-${compteur++}`, idCarte, nom: idCarte, genre: 'personnage' as const, vie: def.vie!, attaque: def.attaque!, aAttaque: false }
      : { uid: `${idCarte}-${compteur++}`, idCarte, nom: idCarte, genre: 'sort' as const, vie: 0, attaque: 0, aAttaque: false };
  };
  const classe = (ids: (string | null)[] = []) =>
    Array.from({ length: 3 }, (_, i) => (ids[i] ? carte(ids[i]!) : null));
  const partie = nouvellePartie();
  partie.actif = 0;
  partie.joueurs[0] = {
    ...partie.joueurs[0],
    main: (options.main ?? []).map(carte),
    salleDesProfs: (options.profs ?? []).map(carte),
    salleDeClasse: classe(options.classe),
    pioche: (options.pioche ?? ['faible']).map(carte),
    premierePoseGratuite: false,
  };
  partie.joueurs[1] = {
    ...partie.joueurs[1],
    salleDesProfs: (options.profsAdverses ?? []).map(carte),
    salleDeClasse: classe(options.classeAdverse),
    moyenne: options.moyenneAdverse ?? 20,
  };
  return partie;
}

const uid = (partie: Partie, zone: 'main' | 'salleDesProfs' | 'salleDeClasse', joueur: 0 | 1 = 0, index = 0) =>
  (partie.joueurs[joueur][zone] as ({ uid: string } | null)[]).filter(Boolean)[index]!.uid;

describe('mise en place', () => {
  it('distribue la main de départ et garde le reste en pioche', () => {
    const partie = nouvellePartie();
    for (const joueur of partie.joueurs) {
      expect(joueur.main).toHaveLength(5);
      expect(joueur.pioche).toHaveLength(15);
      expect(joueur.moyenne).toBe(20);
      expect(joueur.salleDeClasse).toEqual([null, null, null]);
    }
    expect(partie.actionsRestantes).toBe(3);
  });

  it('est reproductible avec la même graine', () => {
    expect(nouvellePartie(42)).toEqual(nouvellePartie(42));
  });

  it('tire le premier joueur au sort', () => {
    const premiers = new Set(Array.from({ length: 20 }, (_, g) => nouvellePartie(g).actif));
    expect(premiers).toEqual(new Set([0, 1]));
  });

  it('refuse une carte sans vie ni attaque', () => {
    expect(() => nouvellePartie(1, [['inconnu'], deckFort])).toThrow("inconnu n'a pas encore de vie et d'attaque");
  });
});

describe('circulation des cartes', () => {
  it('pose une carte de la main en salle des profs, la première gratuitement', () => {
    let partie = nouvellePartie();
    const actif = partie.actif;
    partie = appliquer(partie, { type: 'poser', carte: uid(partie, 'main', actif) });
    expect(partie.joueurs[actif].salleDesProfs).toHaveLength(1);
    expect(partie.actionsRestantes).toBe(3);
    partie = appliquer(partie, { type: 'poser', carte: uid(partie, 'main', actif) });
    expect(partie.actionsRestantes).toBe(2);
  });

  it('refuse de poser un sort pour l’instant', () => {
    const partie = plateau({ main: ['ru'] });
    expect(erreur(partie, { type: 'poser', carte: uid(partie, 'main') })).toContain('sorts');
  });

  it('avance une carte de la salle des profs en salle de classe pour 1 action', () => {
    let partie = plateau({ profs: ['fort'] });
    partie = appliquer(partie, { type: 'avancer', carte: uid(partie, 'salleDesProfs'), place: 1 });
    expect(partie.joueurs[0].salleDeClasse[1]?.idCarte).toBe('fort');
    expect(partie.joueurs[0].salleDesProfs).toHaveLength(0);
    expect(partie.actionsRestantes).toBe(2);
  });

  it('interdit de sauter la salle des profs', () => {
    const partie = plateau({ main: ['fort'] });
    expect(erreur(partie, { type: 'avancer', carte: uid(partie, 'main'), place: 0 })).toContain('salle des profs');
  });

  it('interdit une place prise ou inexistante', () => {
    const partie = plateau({ profs: ['fort'], classe: ['faible'] });
    const carte = uid(partie, 'salleDesProfs');
    expect(erreur(partie, { type: 'avancer', carte, place: 0 })).toBe('Cette place est déjà prise.');
    expect(erreur(partie, { type: 'avancer', carte, place: 3 })).toBe("Cette place n'existe pas.");
  });

  it('remplace gratuitement une carte morte par la première de la salle des profs', () => {
    let partie = plateau({ classe: ['fort'], classeAdverse: [null, 'faible'], profsAdverses: ['fort', 'faible'] });
    partie = appliquer(partie, { type: 'attaquer', carte: uid(partie, 'salleDeClasse'), cible: uid(partie, 'salleDeClasse', 1) });
    const adverse = partie.joueurs[1];
    expect(adverse.licenciement.map((c) => c.idCarte)).toEqual(['faible']);
    expect(adverse.salleDeClasse[1]?.idCarte).toBe('fort');
    expect(adverse.salleDesProfs.map((c) => c.idCarte)).toEqual(['faible']);
    expect(partie.actionsRestantes).toBe(2);
  });
});

describe('attaques', () => {
  it('blesse sans tuer', () => {
    let partie = plateau({ classe: ['faible'], classeAdverse: ['fort'] });
    partie = appliquer(partie, { type: 'attaquer', carte: uid(partie, 'salleDeClasse'), cible: uid(partie, 'salleDeClasse', 1) });
    expect(partie.joueurs[1].salleDeClasse[0]?.vie).toBe(3);
  });

  it('protège la moyenne tant que la salle de classe adverse n’est pas vide', () => {
    const partie = plateau({ classe: ['fort'], classeAdverse: ['faible'] });
    expect(erreur(partie, { type: 'attaquer', carte: uid(partie, 'salleDeClasse'), cible: 'moyenne' })).toContain('vider');
  });

  it('baisse la moyenne adverse', () => {
    let partie = plateau({ classe: ['fort'] });
    partie = appliquer(partie, { type: 'attaquer', carte: uid(partie, 'salleDeClasse'), cible: 'moyenne' });
    expect(partie.joueurs[1].moyenne).toBe(17);
    expect(partie.vainqueur).toBeNull();
  });

  it('une carte attaque une seule fois par tour, et de nouveau au tour suivant', () => {
    let partie = plateau({ classe: ['fort'] });
    const carte = uid(partie, 'salleDeClasse');
    partie = appliquer(partie, { type: 'attaquer', carte, cible: 'moyenne' });
    expect(erreur(partie, { type: 'attaquer', carte, cible: 'moyenne' })).toContain('déjà attaqué');
    partie = appliquer(partie, { type: 'finir_tour' }, { type: 'finir_tour' });
    appliquer(partie, { type: 'attaquer', carte, cible: 'moyenne' });
  });

  it('refuse une carte sans attaque ou hors de la salle de classe', () => {
    const partie = plateau({ classe: ['pacifiste'], profs: ['fort'] });
    expect(erreur(partie, { type: 'attaquer', carte: uid(partie, 'salleDeClasse'), cible: 'moyenne' })).toContain("pas d'attaque");
    expect(erreur(partie, { type: 'attaquer', carte: uid(partie, 'salleDesProfs'), cible: 'moyenne' })).toContain('salle de classe');
  });

  it('donne la victoire quand la moyenne passe sous 1, puis plus rien n’est jouable', () => {
    let partie = plateau({ classe: ['fort'], moyenneAdverse: 3 });
    partie = appliquer(partie, { type: 'attaquer', carte: uid(partie, 'salleDeClasse'), cible: 'moyenne' });
    expect(partie.vainqueur).toBe(0);
    expect(actionsPossibles(partie)).toEqual([]);
    expect(erreur(partie, { type: 'finir_tour' })).toBe('La partie est terminée.');
  });

  it('ne gagne pas à 1 de moyenne', () => {
    let partie = plateau({ classe: ['fort'], moyenneAdverse: 4 });
    partie = appliquer(partie, { type: 'attaquer', carte: uid(partie, 'salleDeClasse'), cible: 'moyenne' });
    expect(partie.vainqueur).toBeNull();
  });
});

describe('tours et actions', () => {
  it('limite le nombre d’actions par tour', () => {
    let partie = plateau({ pioche: ['faible', 'faible', 'faible', 'faible'] });
    partie = appliquer(partie, { type: 'piocher' }, { type: 'piocher' }, { type: 'piocher' });
    expect(erreur(partie, { type: 'piocher' })).toBe('Plus aucune action ce tour-ci.');
    expect(actionsPossibles(partie)).toEqual([{ type: 'finir_tour' }]);
  });

  it('refuse de piocher dans une pioche vide', () => {
    const partie = plateau({ pioche: [] });
    expect(erreur(partie, { type: 'piocher' })).toBe('La pioche est vide.');
  });

  it('passe la main à l’adversaire, qui pioche et retrouve ses actions', () => {
    let partie = plateau({});
    const mainAvant = partie.joueurs[1].main.length;
    partie = appliquer(partie, { type: 'piocher' }, { type: 'finir_tour' });
    expect(partie.actif).toBe(1);
    expect(partie.actionsRestantes).toBe(3);
    expect(partie.joueurs[1].main).toHaveLength(mainAvant + 1);
  });

  it('ne modifie pas la partie d’origine', () => {
    const partie = plateau({ classe: ['fort'] });
    const copie = JSON.parse(JSON.stringify(partie));
    appliquer(partie, { type: 'attaquer', carte: uid(partie, 'salleDeClasse'), cible: 'moyenne' });
    expect(partie).toEqual(copie);
  });
});

describe('parties complètes', () => {
  // Stratégie simple : attaquer, sinon avancer, sinon poser, sinon finir le tour.
  function choisir(actions: Action[]): Action {
    const ordre: Action['type'][] = ['attaquer', 'avancer', 'poser', 'finir_tour'];
    for (const type of ordre) {
      const action = actions.find((a) => a.type === type);
      if (action) return action;
    }
    return actions[0];
  }

  it('une partie jouée jusqu’au bout désigne un vainqueur', () => {
    let partie = nouvellePartie(7);
    for (let coup = 0; coup < 2000 && partie.vainqueur === null; coup++) {
      partie = appliquer(partie, choisir(actionsPossibles(partie)));
    }
    expect(partie.vainqueur).not.toBeNull();
    expect(partie.joueurs[1 - partie.vainqueur!].moyenne).toBeLessThan(1);
  });

  it('toutes les actions proposées sont acceptées, sur des parties au hasard', () => {
    for (let graine = 0; graine < 30; graine++) {
      const hasard = aleatoireAvecGraine(graine + 1000);
      let partie = nouvellePartie(graine);
      for (let coup = 0; coup < 500 && partie.vainqueur === null; coup++) {
        const actions = actionsPossibles(partie);
        expect(actions.length).toBeGreaterThan(0);
        partie = appliquer(partie, actions[Math.floor(hasard() * actions.length)]);
        const cartes = partie.joueurs.flatMap((j) => [...j.pioche, ...j.main, ...j.salleDesProfs, ...j.salleDeClasse.filter(Boolean), ...j.licenciement]);
        expect(cartes).toHaveLength(40);
      }
    }
  });
});
