// Réactions (Fleurquin, Godin corrige l'évaluation, Général Kamp) et effets « choix » (Barème révisé),
// avec les vraies règles de data/cartes/ (vie 3 et attaque 2 pour tous les personnages).
import { donnees } from '../../donnees';
import { jouerTourOrdinateur } from '../../ordinateur/ordinateur';
import { Action, actionsPossibles, CarteEnJeu, jouer, joueurQuiJoue, Partie, reglesDeBase } from '../partie';
import { construirePlateau, CotePlateau } from '../plateauDeTest';

// Règles de base : les nouveautés (calendrier, heures sup…) ont leurs propres tests.
const { personnages, sorts, regles: reglesDuJeu } = donnees();
const regles = reglesDeBase(reglesDuJeu);
const catalogue = { personnages: personnages.map((p) => ({ ...p, vie: 3, attaque: 2 })), sorts };

function plateau(soi: CotePlateau, adverse: CotePlateau = {}): Partie {
  return construirePlateau(catalogue, regles, { pioche: ['kamp', 'staddon'], ...soi }, { pioche: ['kamp'], ...adverse });
}

function carte(partie: Partie, joueur: 0 | 1, idCarte: string): CarteEnJeu {
  const j = partie.joueurs[joueur];
  const trouvee = [...j.salleDeClasse, ...j.salleDesProfs, ...j.main, ...j.licenciement].find((c) => c?.idCarte === idCarte);
  if (!trouvee) throw new Error(`${idCarte} introuvable chez le joueur ${joueur + 1}`);
  return trouvee;
}

function reussir(partie: Partie, action: Action): Partie {
  const resultat = jouer(partie, action);
  if (!resultat.ok) throw new Error(`${JSON.stringify(action)} refusée : ${resultat.erreur}`);
  return resultat.partie;
}

// Le joueur 1 joue l'effet de `idCarte` (personnage posé ou sort en main).
function lancer(partie: Partie, idCarte: string, cible?: CarteEnJeu): Partie {
  const source = carte(partie, 0, idCarte);
  return reussir(partie, { type: source.genre === 'sort' ? 'sort' : 'effet', carte: source.uid, cible: cible?.uid });
}

const reagir = (partie: Partie, idCarte: string) => reussir(partie, { type: 'reagir', carte: carte(partie, 1, idCarte).uid });
const laisserPasser = (partie: Partie) => reussir(partie, { type: 'laisser_passer' });

describe('réactions', () => {
  it('sans réaction possible, l’effet s’applique tout de suite', () => {
    const partie = lancer(plateau({ classe: ['edward-torvalds'] }, { classe: ['kamp'] }), 'edward-torvalds');
    expect(partie.reaction).toBeNull();
    expect(partie.joueurs[1].moyenne).toBe(17);
  });

  it('un effet adverse attend la réponse du joueur qui peut réagir', () => {
    const partie = lancer(plateau({ classe: ['edward-torvalds'] }, { profs: ['fleurquin'] }), 'edward-torvalds');
    expect(partie.reaction?.joueur).toBe(1);
    expect(joueurQuiJoue(partie)).toBe(1);
    expect(partie.joueurs[1].moyenne).toBe(20);
    expect(partie.actionsRestantes).toBe(regles.actions_par_tour - 1);
    expect(actionsPossibles(partie)).toEqual([
      { type: 'reagir', carte: carte(partie, 1, 'fleurquin').uid },
      { type: 'laisser_passer' },
    ]);
    expect(jouer(partie, { type: 'finir_tour' })).toMatchObject({ ok: false });
  });

  it('laisser passer applique l’effet et rend la main au joueur actif', () => {
    const partie = laisserPasser(lancer(plateau({ classe: ['edward-torvalds'] }, { profs: ['fleurquin'] }), 'edward-torvalds'));
    expect(partie.reaction).toBeNull();
    expect(joueurQuiJoue(partie)).toBe(0);
    expect(partie.joueurs[1].moyenne).toBe(17);
    expect(carte(partie, 1, 'fleurquin').effetUtilise).toBe(false);
  });

  it('on ne peut pas réagir sans effet adverse en attente', () => {
    const partie = plateau({}, { profs: ['fleurquin'] });
    expect(jouer(partie, { type: 'laisser_passer' })).toMatchObject({ ok: false });
  });

  it('une réaction ne se joue pas comme un effet normal', () => {
    const partie = plateau({ classe: ['fleurquin'], main: ['godin-corrige-levaluation'] });
    expect(jouer(partie, { type: 'effet', carte: carte(partie, 0, 'fleurquin').uid })).toEqual({
      ok: false,
      erreur: 'Fleurquin se joue en réaction à un effet adverse.',
    });
    expect(actionsPossibles(partie).some((a) => a.type === 'effet' || a.type === 'sort')).toBe(false);
  });

  it('Fleurquin annule un effet adverse, une fois par partie', () => {
    let partie = lancer(plateau({ classe: ['edward-torvalds'], main: ['nuit-blanche'] }, { profs: ['fleurquin'] }), 'edward-torvalds');
    partie = reagir(partie, 'fleurquin');
    expect(partie.joueurs[1].moyenne).toBe(20);
    expect(carte(partie, 0, 'edward-torvalds').effetUtilise).toBe(true);
    expect(carte(partie, 1, 'fleurquin').effetUtilise).toBe(true);
    partie = lancer(partie, 'nuit-blanche');
    expect(partie.reaction).toBeNull();
    expect(partie.joueurs[1].moyenne).toBe(19);
  });

  it('Fleurquin annule aussi un sort', () => {
    const partie = reagir(lancer(plateau({ main: ['lendemain-de-soiree'] }, { classe: ['fleurquin'] }), 'lendemain-de-soiree'), 'fleurquin');
    expect(partie.joueurs[1].moyenne).toBe(20);
    expect(partie.joueurs[0].licenciement.map((c) => c.idCarte)).toEqual(['lendemain-de-soiree']);
  });

  it('Godin corrige l’évaluation : -1 sur une perte de moyenne', () => {
    let partie = lancer(plateau({ classe: ['edward-torvalds'] }, { main: ['godin-corrige-levaluation'] }), 'edward-torvalds');
    partie = reagir(partie, 'godin-corrige-levaluation');
    expect(partie.joueurs[1].moyenne).toBe(18);
    expect(partie.joueurs[1].main).toHaveLength(0);
    expect(partie.joueurs[1].licenciement.map((c) => c.idCarte)).toEqual(['godin-corrige-levaluation']);
  });

  it('Godin corrige l’évaluation : -1 sur une perte d’actions', () => {
    const partie = reagir(lancer(plateau({ main: ['panne-de-claude'] }, { main: ['godin-corrige-levaluation'] }), 'panne-de-claude'), 'godin-corrige-levaluation');
    expect(partie.joueurs[1].actionsProchainTour).toBe(0);
  });

  it('Godin corrige l’évaluation : -2 sur des dégâts aux cartes', () => {
    let partie = plateau({ main: ['greve-de-ru'] }, { classe: ['kamp'], main: ['godin-corrige-levaluation'] });
    partie = reagir(lancer(partie, 'greve-de-ru', carte(partie, 1, 'kamp')), 'godin-corrige-levaluation');
    expect(carte(partie, 1, 'kamp').vie).toBe(3);
  });

  it('Godin corrige l’évaluation n’est pas proposé contre un effet qui ne fait rien perdre', () => {
    const partie = lancer(plateau({ main: ['alternance'] }, { main: ['godin-corrige-levaluation'] }), 'alternance');
    expect(partie.reaction).toBeNull();
    expect(partie.joueurs[0].moyenne).toBe(22);
  });

  it('Général Kamp condamne la carte qui a visé sa salle de classe : elle meurt à la première attaque', () => {
    let partie = plateau({ classe: ['staddon'] }, { classe: ['kamp', 'tonin'], profs: ['general-kamp'] });
    partie = lancer(partie, 'staddon', carte(partie, 1, 'kamp'));
    partie = reagir(partie, 'general-kamp');
    expect(carte(partie, 1, 'kamp').vie).toBe(0);
    expect(carte(partie, 0, 'staddon').etats.map((e) => e.genre)).toEqual(['condamnee']);
    partie = reussir(partie, { type: 'finir_tour' });
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 1, 'tonin').uid, cible: carte(partie, 0, 'staddon').uid });
    expect(partie.joueurs[0].licenciement.map((c) => c.idCarte)).toEqual(['staddon']);
  });

  it('la condamnation s’arrête après le tour suivant', () => {
    let partie = plateau({ classe: ['staddon'] }, { classe: ['kamp', 'tonin'], profs: ['general-kamp'] });
    partie = reagir(lancer(partie, 'staddon', carte(partie, 1, 'kamp')), 'general-kamp');
    partie = reussir(reussir(partie, { type: 'finir_tour' }), { type: 'finir_tour' });
    expect(partie.actif).toBe(0);
    partie = reussir(partie, { type: 'finir_tour' });
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 1, 'tonin').uid, cible: carte(partie, 0, 'staddon').uid });
    expect(carte(partie, 0, 'staddon').vie).toBe(1);
  });

  it('Général Kamp condamne toute la salle de classe de celui qui lance un sort sur la sienne', () => {
    let partie = plateau({ classe: ['staddon', 'tonin'], main: ['enceinte-dans-lamphi'] }, { classe: ['kamp'], profs: ['general-kamp'] });
    partie = reagir(lancer(partie, 'enceinte-dans-lamphi', carte(partie, 1, 'kamp')), 'general-kamp');
    expect(carte(partie, 0, 'staddon').etats.map((e) => e.genre)).toEqual(['condamnee']);
    expect(carte(partie, 0, 'tonin').etats.map((e) => e.genre)).toEqual(['condamnee']);
  });

  it('Général Kamp n’est pas proposé si sa salle de classe n’est pas visée', () => {
    const partie = lancer(plateau({ classe: ['edward-torvalds'] }, { classe: ['kamp'], profs: ['general-kamp'] }), 'edward-torvalds');
    expect(partie.reaction).toBeNull();
  });
});

describe('Barème révisé', () => {
  it('propose ses deux effets au choix', () => {
    const partie = plateau({ main: ['bareme-revise'] });
    const uid = carte(partie, 0, 'bareme-revise').uid;
    expect(actionsPossibles(partie).filter((a) => a.type === 'sort')).toEqual([
      { type: 'sort', carte: uid, option: 0 },
      { type: 'sort', carte: uid, option: 1 },
    ]);
    expect(jouer(partie, { type: 'sort', carte: uid })).toMatchObject({ erreur: "Choisis l'effet à appliquer." });
    expect(jouer(partie, { type: 'sort', carte: uid, option: 2 })).toMatchObject({ ok: false });
  });

  it('+1 action ce tour-ci, ou -1 action à l’adversaire', () => {
    const partie = plateau({ main: ['bareme-revise'] });
    const uid = carte(partie, 0, 'bareme-revise').uid;
    // Le sort coûte 1 action et en rend 1.
    expect(reussir(partie, { type: 'sort', carte: uid, option: 0 }).actionsRestantes).toBe(regles.actions_par_tour);
    expect(reussir(partie, { type: 'sort', carte: uid, option: 1 }).joueurs[1].actionsProchainTour).toBe(-1);
  });

  it('Godin corrige l’évaluation atténue l’option choisie', () => {
    const partie = plateau({ main: ['bareme-revise'] }, { main: ['godin-corrige-levaluation'] });
    const uid = carte(partie, 0, 'bareme-revise').uid;
    expect(reussir(partie, { type: 'sort', carte: uid, option: 0 }).reaction).toBeNull();
    const suite = reagir(reussir(partie, { type: 'sort', carte: uid, option: 1 }), 'godin-corrige-levaluation');
    expect(suite.joueurs[1].actionsProchainTour).toBe(0);
  });
});

describe('ordinateur et réactions', () => {
  it('l’ordinateur réagit à un effet du joueur', () => {
    const partie = lancer(plateau({ classe: ['edward-torvalds'] }, { profs: ['fleurquin'] }), 'edward-torvalds');
    const { partie: apres, actions } = jouerTourOrdinateur(partie);
    expect(actions).toEqual([{ type: 'reagir', carte: carte(partie, 1, 'fleurquin').uid }]);
    expect(apres.joueurs[1].moyenne).toBe(20);
    expect(joueurQuiJoue(apres)).toBe(0);
  });

  it('le tour de l’ordinateur s’arrête quand le joueur peut réagir', () => {
    // L'ordinateur est le joueur 1 ici : son effet attend la réponse du joueur 2.
    const partie = plateau({ classe: ['edward-torvalds'] }, { profs: ['fleurquin'] });
    const { partie: apres } = jouerTourOrdinateur(partie);
    expect(apres.reaction?.joueur).toBe(1);
  });
});
