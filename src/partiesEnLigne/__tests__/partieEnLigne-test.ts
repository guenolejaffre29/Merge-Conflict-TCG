import { aleatoireAvecGraine } from '../../boosters/tirage';
import { Action, jouer, joueurQuiJoue, Partie } from '../../combat/partie';
import { catalogueDePartie, deckAuHasard } from '../../combat/preparation';
import { donnees } from '../../donnees';
import { choisirAction } from '../../ordinateur/ordinateur';
import {
  aQuiApres,
  attenteDeLAutre,
  avecPseudos,
  COUPS_MAX,
  CoupLu,
  coupAEnvoyer,
  erreurDeckRecu,
  lireAction,
  lirePartieEnLigne,
  MINUTES_SANS_JOUER,
  partieDeDepart,
  PartieEnLigne,
  peutReclamerLaVictoire,
  pointsApres,
  POINTS_DEFAITE,
  POINTS_VICTOIRE,
  rejouer,
  verifierCoup,
  versionDuJeu,
} from '../partieEnLigne';

const { personnages, sorts, regles } = donnees();
const catalogue = catalogueDePartie({ personnages, sorts }, regles);

function nouvelle(graine = 7): PartieEnLigne {
  const aleatoire = aleatoireAvecGraine(graine);
  return {
    id: 'p1',
    joueurs: ['lea', 'max'],
    pseudos: ['Léa', 'Max'],
    decks: [deckAuHasard(catalogue, regles, aleatoire), deckAuHasard(catalogue, regles, aleatoire)],
    graine,
    version: versionDuJeu(catalogue, regles),
    coups: [],
    coupsBruts: [],
    aQui: 0,
    dernierCoup: 0,
    statut: 'en_cours',
    vainqueur: null,
    raison: null,
    aCompter: [],
  };
}

// Joue `nombre` coups comme le ferait l'ordinateur des deux côtés, en les notant.
function jouerDesCoups(p: PartieEnLigne, nombre: number): { p: PartieEnLigne; partie: Partie } {
  let partie = partieDeDepart(p, catalogue, regles);
  const coups: CoupLu[] = [];
  while (coups.length < nombre && partie.vainqueur === null) {
    const action = choisirAction(partie)!;
    coups.push(coupAEnvoyer(joueurQuiJoue(partie), action));
    const resultat = jouer(partie, action);
    if (!resultat.ok) throw new Error(resultat.erreur);
    partie = resultat.partie;
  }
  return { p: { ...p, coups, coupsBruts: coups, aQui: aQuiApres(partie) }, partie };
}

describe('rejouer une partie en ligne', () => {
  it('donne la même partie sur les deux appareils, coup après coup', () => {
    for (const graine of [1, 2, 3]) {
      const depart = nouvelle(graine);
      depart.aQui = aQuiApres(partieDeDepart(depart, catalogue, regles));
      expect(rejouer(depart, catalogue, regles).refus).toBeNull();
      const { p, partie } = jouerDesCoups(depart, 400);
      const rejouee = rejouer(p, catalogue, regles);
      expect(rejouee.refus).toBeNull();
      expect(rejouee.partie).toEqual(partie);
    }
  });

  it('refuse un coup joué à la place de l’autre', () => {
    const { p, partie } = jouerDesCoups(nouvelle(), 5);
    const autre = joueurQuiJoue(partie) === 0 ? 1 : 0;
    const triche = { ...p, coups: [...p.coups, { par: autre, action: { type: 'piocher' } } as CoupLu] };
    const { refus, partie: arretee } = rejouer(triche, catalogue, regles);
    expect(refus).toEqual({ coup: 5, raison: `ce n’était pas au joueur ${autre + 1} de jouer` });
    expect(arretee).toEqual(partie);
  });

  it('refuse une action que le moteur refuse, ou illisible', () => {
    const { p, partie } = jouerDesCoups(nouvelle(), 3);
    const qui = joueurQuiJoue(partie);
    const interdite: Action = { type: 'attaquer', carte: 'j0-0', cible: 'moyenne' };
    expect(rejouer({ ...p, coups: [...p.coups, { par: qui, action: interdite }] }, catalogue, regles).refus?.coup).toBe(3);
    expect(verifierCoup(partie, { par: qui, action: null })).toEqual({ ok: false, raison: 'coup illisible' });
  });

  it('refuse un dernier coup qui donne la main au mauvais joueur', () => {
    const { p } = jouerDesCoups(nouvelle(), 4);
    const faux = { ...p, aQui: p.aQui === 0 ? 1 : 0 } as PartieEnLigne;
    expect(rejouer(faux, catalogue, regles).refus?.coup).toBe(3);
    // Une partie finie ne se vérifie plus sur ce point.
    expect(rejouer({ ...faux, statut: 'terminee' }, catalogue, regles).refus).toBeNull();
  });

  it('donne la main au perdant une fois la partie gagnée', () => {
    const { partie } = jouerDesCoups(nouvelle(), 2000);
    expect(partie.vainqueur).not.toBeNull();
    expect(aQuiApres(partie)).toBe(partie.vainqueur === 0 ? 1 : 0);
  });
});

describe('lecture des documents', () => {
  it('ne garde que les champs connus des actions', () => {
    expect(lireAction({ type: 'poser', carte: 'j0-1', triche: 1 })).toEqual({ type: 'poser', carte: 'j0-1' });
    expect(lireAction({ type: 'effet', carte: 'j0-1', option: 1 })).toEqual({ type: 'effet', carte: 'j0-1', option: 1 });
    expect(lireAction({ type: 'avancer', carte: 'j0-1', place: '2' })).toBeNull();
    expect(lireAction({ type: 'gagner' })).toBeNull();
    expect(lireAction('piocher')).toBeNull();
    expect(coupAEnvoyer(1, { type: 'effet', carte: 'x', cible: undefined })).toEqual({ par: 1, action: { type: 'effet', carte: 'x' } });
  });

  it('relit une partie et refuse un document abîmé', () => {
    const { p } = jouerDesCoups(nouvelle(), 3);
    const { id, decks, coupsBruts, ...reste } = { ...p, dernierCoup: { toMillis: () => 1234 } };
    const brut = { ...reste, deck0: decks[0], deck1: decks[1] };
    expect(lirePartieEnLigne(id, brut)).toEqual({ ...p, dernierCoup: 1234 });
    expect(lirePartieEnLigne(id, { ...brut, joueurs: ['seul'] })).toBeNull();
    expect(lirePartieEnLigne(id, { ...brut, statut: 'gagnee' })).toBeNull();
    const triche = [{ par: 0, action: { type: 'tricher' } }];
    const abime = lirePartieEnLigne(id, { ...brut, coups: triche })!;
    expect(abime.coups).toEqual([{ par: 0, action: null }]);
    expect(abime.coupsBruts).toBe(triche);
  });
});

describe('journal', () => {
  it('nomme les joueurs par leur pseudo', () => {
    const pseudos: [string, string] = ['Max', 'Alice'];
    expect(avecPseudos('Le joueur 2 pose Kamp en salle des profs.', pseudos)).toBe('Alice pose Kamp en salle des profs.');
    expect(avecPseudos('Tour 3 : au joueur 1 (pioche 1 carte).', pseudos)).toBe('Tour 3 : à Max (pioche 1 carte).');
    expect(avecPseudos('Moyenne du joueur 2 : -2 (18).', pseudos)).toBe('Moyenne d’Alice : -2 (18).');
    expect(avecPseudos('Kamp attaque la moyenne du joueur 1.', pseudos)).toBe('Kamp attaque la moyenne de Max.');
  });
});

describe('avant la partie', () => {
  it('a la même version tant que les cartes et les règles ne changent pas', () => {
    expect(versionDuJeu(catalogue, regles)).toBe(versionDuJeu(catalogueDePartie({ personnages, sorts }, regles), regles));
    const modifie = { ...catalogue, personnages: catalogue.personnages.map((c, i) => (i === 0 ? { ...c, vie: 99 } : c)) };
    expect(versionDuJeu(modifie, regles)).not.toBe(versionDuJeu(catalogue, regles));
    expect(versionDuJeu(catalogue, { ...regles, actions_par_tour: 4 })).not.toBe(versionDuJeu(catalogue, regles));
  });

  it('vérifie le deck adverse', () => {
    const deck = nouvelle().decks[1];
    expect(erreurDeckRecu(deck, catalogue, regles)).toBeNull();
    expect(erreurDeckRecu(deck.slice(1), catalogue, regles)).toMatch(/19 cartes/);
    expect(erreurDeckRecu([...deck.slice(1), 'carte-inventee'], catalogue, regles)).toMatch(/inconnue/);
    expect(erreurDeckRecu([...deck.slice(3), deck[0], deck[0], deck[0]], catalogue, regles)).toMatch(/exemplaires/);
  });
});

describe('fin de partie et classement', () => {
  it('laisse réclamer la victoire quand l’autre ne joue plus', () => {
    const p = { ...nouvelle(), aQui: 1 as const, dernierCoup: 0 };
    const limite = MINUTES_SANS_JOUER * 60000 + 10000;
    expect(attenteDeLAutre(p, 0, 90000)).toBe(90000);
    expect(peutReclamerLaVictoire(p, 0, limite)).toBe(false);
    expect(peutReclamerLaVictoire(p, 0, limite + 1)).toBe(true);
    // Celui qui doit jouer ne réclame rien, ni personne une fois la partie finie.
    expect(peutReclamerLaVictoire(p, 1, limite + 1)).toBe(false);
    expect(peutReclamerLaVictoire({ ...p, statut: 'terminee' }, 0, limite + 1)).toBe(false);
  });

  it('ne descend pas sous zéro point', () => {
    expect(pointsApres(0, true)).toBe(POINTS_VICTOIRE);
    expect(pointsApres(100, false)).toBe(100 - POINTS_DEFAITE);
    expect(pointsApres(POINTS_DEFAITE - 1, false)).toBe(0);
  });

  it('a les mêmes valeurs que les règles Firestore', () => {
    // Jest se lance depuis la racine du dépôt.
    const fs = jest.requireActual<{ readFileSync: (chemin: string, codage: string) => string }>('fs');
    const texte = fs.readFileSync('firestore.rules', 'utf8');
    expect(texte).toContain(`resource.data.points + ${POINTS_VICTOIRE}`);
    expect(texte).toContain(`resource.data.points > ${POINTS_DEFAITE} ? resource.data.points - ${POINTS_DEFAITE} : 0`);
    expect(texte).toContain(`duration.value(${MINUTES_SANS_JOUER}, 'm')`);
    expect(texte).toContain(`coups.size() <= ${COUPS_MAX}`);
  });
});
