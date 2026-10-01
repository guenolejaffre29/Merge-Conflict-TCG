// Un test par effet programmé, avec les vraies règles de data/cartes/ (vie 3 et attaque 2
// pour tous les personnages, puisque la plupart n'ont pas encore leurs valeurs).
import { aleatoireAvecGraine } from '../../boosters/tirage';
import { donnees } from '../../donnees';
import { Action, actionsPossibles, CarteEnJeu, creerPartie, jouer, Partie } from '../partie';
import { construirePlateau, CotePlateau } from '../plateauDeTest';

const { personnages, sorts, regles } = donnees();
const catalogue = { personnages: personnages.map((p) => ({ ...p, vie: 3, attaque: 2 })), sorts };

function plateau(soi: CotePlateau, adverse: CotePlateau = {}): Partie {
  return construirePlateau(catalogue, regles, { pioche: ['kamp', 'staddon'], ...soi }, { pioche: ['kamp'], ...adverse });
}

function cartes(partie: Partie, joueur: 0 | 1): CarteEnJeu[] {
  const j = partie.joueurs[joueur];
  return [...j.salleDeClasse.filter((c): c is CarteEnJeu => c !== null), ...j.salleDesProfs, ...j.main];
}

function carte(partie: Partie, joueur: 0 | 1, idCarte: string, rang = 0): CarteEnJeu {
  const trouvee = cartes(partie, joueur).filter((c) => c.idCarte === idCarte)[rang];
  if (!trouvee) throw new Error(`${idCarte} introuvable chez le joueur ${joueur + 1}`);
  return trouvee;
}

function reussir(partie: Partie, action: Action): Partie {
  const resultat = jouer(partie, action);
  if (!resultat.ok) throw new Error(`${JSON.stringify(action)} refusée : ${resultat.erreur}`);
  return resultat.partie;
}

// Joue l'effet de la carte `idCarte` du joueur 1 (personnage posé ou sort en main).
function effet(partie: Partie, idCarte: string, cible?: CarteEnJeu): Partie {
  const source = carte(partie, 0, idCarte);
  const type = source.genre === 'sort' ? 'sort' : 'effet';
  return reussir(partie, { type, carte: source.uid, cible: cible?.uid });
}

const finirTour = (partie: Partie) => reussir(partie, { type: 'finir_tour' });

describe('règles générales des effets', () => {
  it('un effet de personnage ne sert qu’une fois par partie', () => {
    let partie = plateau({ classe: ['bouchelaghem'] });
    partie = effet(partie, 'bouchelaghem');
    expect(jouer(partie, { type: 'effet', carte: carte(partie, 0, 'bouchelaghem').uid })).toEqual({
      ok: false,
      erreur: "L'effet de Bouchelaghem a déjà servi pendant cette partie.",
    });
  });

  it('un effet non programmé ne se joue pas', () => {
    const partie = plateau({ classe: ['fleurquin'] });
    expect(jouer(partie, { type: 'effet', carte: carte(partie, 0, 'fleurquin').uid })).toMatchObject({ ok: false });
  });

  it('un sort part au licenciement après usage', () => {
    const partie = effet(plateau({ main: ['alternance'] }), 'alternance');
    expect(partie.joueurs[0].main).toHaveLength(0);
    expect(partie.joueurs[0].licenciement.map((c) => c.idCarte)).toEqual(['alternance']);
  });

  it('les actions proposées pour un effet à cible sont une par cible possible', () => {
    const partie = plateau({ classe: ['staddon'] }, { classe: ['kamp', 'tonin'], profs: ['godin'] });
    const effets = actionsPossibles(partie).filter((a) => a.type === 'effet');
    expect(effets).toHaveLength(3);
  });

  it('refuse un effet à cible sans cible, ou avec une cible interdite', () => {
    const partie = plateau({ classe: ['staddon', 'tonin'] }, { classe: ['kamp'] });
    const staddon = carte(partie, 0, 'staddon').uid;
    expect(jouer(partie, { type: 'effet', carte: staddon })).toMatchObject({ erreur: 'Choisis une carte à viser.' });
    expect(jouer(partie, { type: 'effet', carte: staddon, cible: carte(partie, 0, 'tonin').uid })).toMatchObject({ ok: false });
  });

  it('les états posés par une carte s’arrêtent quand elle part au licenciement', () => {
    let partie = plateau({ classe: ['le-sommier', 'staddon'] }, { classe: ['kamp'] });
    partie = effet(partie, 'le-sommier', carte(partie, 1, 'kamp'));
    expect(carte(partie, 1, 'kamp').etats).toHaveLength(1);
    partie.joueurs[0].salleDeClasse[0]!.vie = 0;
    partie = reussir(partie, { type: 'piocher' });
    expect(carte(partie, 1, 'kamp').etats).toHaveLength(0);
  });

  it('un effet peut faire gagner la partie', () => {
    const partie = effet(plateau({ classe: ['edward-torvalds'] }, { moyenne: 3 }), 'edward-torvalds');
    expect(partie.vainqueur).toBe(0);
  });
});

describe('effets des personnages', () => {
  it('Kamp et Baudont renvoient une carte adverse en salle des profs', () => {
    for (const id of ['kamp', 'baudont']) {
      let partie = plateau({ classe: [id] }, { classe: ['tonin'], profs: ['godin'] });
      partie = effet(partie, id, carte(partie, 1, 'tonin'));
      expect(partie.joueurs[1].salleDeClasse[0]?.idCarte).toBe('godin');
      expect(partie.joueurs[1].salleDesProfs.map((c) => c.idCarte)).toEqual(['tonin']);
    }
  });

  it('Kamp ne peut rien échanger si la salle des profs adverse est vide', () => {
    const partie = plateau({ classe: ['kamp'] }, { classe: ['tonin'] });
    expect(actionsPossibles(partie).some((a) => a.type === 'effet')).toBe(false);
  });

  it('Staddon tue une carte adverse', () => {
    let partie = plateau({ classe: ['staddon'] }, { classe: ['tonin'] });
    partie = effet(partie, 'staddon', carte(partie, 1, 'tonin'));
    expect(partie.joueurs[1].licenciement.map((c) => c.idCarte)).toEqual(['tonin']);
  });

  it('Edward Torvalds : -3 de moyenne adverse', () => {
    expect(effet(plateau({ classe: ['edward-torvalds'] }), 'edward-torvalds').joueurs[1].moyenne).toBe(17);
  });

  it('Le Sommer : +2 d’attaque à une carte alliée', () => {
    let partie = plateau({ classe: ['le-sommer', 'tonin'] });
    partie = effet(partie, 'le-sommer', carte(partie, 0, 'tonin'));
    expect(carte(partie, 0, 'tonin').attaque).toBe(4);
  });

  it('Le Sommier endort une carte adverse pendant 2 de ses tours', () => {
    let partie = plateau({ classe: ['le-sommier'] }, { classe: ['tonin'] });
    const tonin = carte(partie, 1, 'tonin').uid;
    const attaque = (p: Partie) => jouer(p, { type: 'attaquer', carte: tonin, cible: carte(p, 0, 'le-sommier').uid });
    partie = finirTour(effet(partie, 'le-sommier', carte(partie, 1, 'tonin')));
    expect(attaque(partie)).toMatchObject({ ok: false });
    partie = finirTour(finirTour(partie));
    expect(attaque(partie)).toMatchObject({ ok: false });
    partie = finirTour(finirTour(partie));
    expect(attaque(partie)).toMatchObject({ ok: true });
  });

  it('Maire de ScrumCity retire les malus d’une carte alliée', () => {
    let partie = plateau({ classe: ['maire-de-scrumcity', 'tonin'] });
    const tonin = carte(partie, 0, 'tonin');
    tonin.attaque = 0;
    tonin.etats.push({ genre: 'endormie', jusquAuTour: 99, source: null });
    partie = effet(partie, 'maire-de-scrumcity', tonin);
    expect(carte(partie, 0, 'tonin')).toMatchObject({ attaque: 2, etats: [] });
  });

  it('Lolive : +1 action au prochain tour', () => {
    const partie = finirTour(finirTour(effet(plateau({ classe: ['lolive'] }), 'lolive')));
    expect(partie.actionsRestantes).toBe(4);
  });

  it('Tonin : une carte adverse ne peut pas attaquer à son prochain tour', () => {
    let partie = plateau({ classe: ['tonin'] }, { classe: ['kamp'] });
    const kamp = carte(partie, 1, 'kamp').uid;
    const attaque = (p: Partie) => jouer(p, { type: 'attaquer', carte: kamp, cible: carte(p, 0, 'tonin').uid });
    partie = finirTour(effet(partie, 'tonin', carte(partie, 1, 'kamp')));
    expect(attaque(partie)).toMatchObject({ ok: false });
    partie = finirTour(finirTour(partie));
    expect(attaque(partie)).toMatchObject({ ok: true });
  });

  it('Tonin Aviateur : -1 de vie à toutes les cartes des salles, des deux côtés', () => {
    const partie = effet(plateau({ classe: ['tonin-aviateur'], profs: ['godin'] }, { classe: ['kamp'] }), 'tonin-aviateur');
    expect([carte(partie, 0, 'tonin-aviateur').vie, carte(partie, 0, 'godin').vie, carte(partie, 1, 'kamp').vie]).toEqual([2, 2, 2]);
  });

  it('Tonin Conteur : -2 d’attaque à une carte adverse', () => {
    let partie = plateau({ classe: ['tonin-conteur'] }, { classe: ['kamp'] });
    partie = effet(partie, 'tonin-conteur', carte(partie, 1, 'kamp'));
    expect(carte(partie, 1, 'kamp').attaque).toBe(0);
  });

  it('Tonin DE : +1 de vie et +1 d’attaque à une carte alliée', () => {
    let partie = plateau({ classe: ['tonin-de', 'kamp'] });
    partie = effet(partie, 'tonin-de', carte(partie, 0, 'kamp'));
    expect(carte(partie, 0, 'kamp')).toMatchObject({ vie: 4, attaque: 3 });
  });

  it('Godin immunise une carte alliée pendant le tour adverse', () => {
    let partie = plateau({ classe: ['godin'] }, { classe: ['staddon'] });
    partie = finirTour(effet(partie, 'godin', carte(partie, 0, 'godin')));
    expect(jouer(partie, { type: 'attaquer', carte: carte(partie, 1, 'staddon').uid, cible: carte(partie, 0, 'godin').uid })).toMatchObject({ ok: false });
    expect(actionsPossibles(partie).some((a) => a.type === 'effet')).toBe(false);
    partie = finirTour(finirTour(partie));
    expect(jouer(partie, { type: 'attaquer', carte: carte(partie, 1, 'staddon').uid, cible: carte(partie, 0, 'godin').uid })).toMatchObject({ ok: true });
  });

  it('Godeux (ex-Paf Godin) duplique une carte alliée en salle des profs', () => {
    let partie = plateau({ classe: ['paf-godin', 'kamp'] });
    partie = effet(partie, 'paf-godin', carte(partie, 0, 'kamp'));
    expect(partie.joueurs[0].salleDesProfs.map((c) => c.idCarte)).toEqual(['kamp']);
  });

  it('Naert : +1 de moyenne ou -1 à l’adversaire, au hasard', () => {
    const partie = effet(plateau({ classe: ['naert'] }), 'naert');
    expect(partie.joueurs[0].moyenne + (20 - partie.joueurs[1].moyenne)).toBe(21);
  });

  it('Roirand : 1 à 4 dégâts (dé 4) à une carte adverse, à chaque tour', () => {
    const vies = new Set<number>();
    for (let graine = 1; graine <= 40; graine++) {
      let partie = plateau({ classe: ['roirand'] }, { classe: ['kamp'] });
      partie.hasard = graine;
      partie.joueurs[1].salleDeClasse[0]!.vie = 10;
      partie = effet(partie, 'roirand', carte(partie, 1, 'kamp'));
      vies.add(carte(partie, 1, 'kamp').vie);
    }
    expect([...vies].sort()).toEqual([6, 7, 8, 9]);

    let partie = plateau({ classe: ['roirand'] }, { classe: ['kamp'] });
    partie.joueurs[1].salleDeClasse[0]!.vie = 20;
    partie = effet(partie, 'roirand', carte(partie, 1, 'kamp'));
    expect(jouer(partie, { type: 'effet', carte: carte(partie, 0, 'roirand').uid, cible: carte(partie, 1, 'kamp').uid })).toMatchObject({
      ok: false,
    });
    partie = finirTour(finirTour(partie));
    partie = effet(partie, 'roirand', carte(partie, 1, 'kamp'));
    expect(carte(partie, 1, 'kamp').vie).toBeLessThanOrEqual(18);
  });

  it('T-shirt de Roirand joue l’effet d’un personnage de son deck, au hasard', () => {
    // Seul autre effet du deck : Edward Torvalds, dans la pioche.
    const partie = effet(plateau({ classe: ['t-shirt-de-roirand'], pioche: ['edward-torvalds', 'merciol'] }), 't-shirt-de-roirand');
    expect(partie.joueurs[1].moyenne).toBe(17);
    // Effet à cible : la cible est tirée au hasard.
    const autre = effet(plateau({ classe: ['t-shirt-de-roirand'], licenciement: ['staddon'], pioche: [] }, { classe: ['kamp'] }), 't-shirt-de-roirand');
    expect(autre.joueurs[1].licenciement.map((c) => c.idCarte)).toEqual(['kamp']);
  });

  it('Bouchelaghem : -1 de moyenne adverse', () => {
    expect(effet(plateau({ classe: ['bouchelaghem'] }), 'bouchelaghem').joueurs[1].moyenne).toBe(19);
  });

  it('Kerbellec : l’adversaire ne peut pas augmenter sa moyenne à son prochain tour', () => {
    let partie = finirTour(effet(plateau({ classe: ['kerbellec'] }, { main: ['alternance'] }), 'kerbellec'));
    partie = reussir(partie, { type: 'sort', carte: carte(partie, 1, 'alternance').uid });
    expect(partie.joueurs[1].moyenne).toBe(20);
  });

  it('Kerballec : pioche 2 cartes', () => {
    expect(effet(plateau({ classe: ['kerballec'] }), 'kerballec').joueurs[0].main).toHaveLength(2);
  });

  it('Tuffigo : -2 de vie à une carte adverse', () => {
    let partie = plateau({ classe: ['tuffigo'] }, { profs: ['kamp'] });
    partie = effet(partie, 'tuffigo', carte(partie, 1, 'kamp'));
    expect(carte(partie, 1, 'kamp').vie).toBe(1);
  });

  it('Tuffigo en arrêt tue une carte adverse puis part au licenciement', () => {
    let partie = plateau({ classe: ['tuffigo-en-arret'] }, { classe: ['kamp'] });
    partie = effet(partie, 'tuffigo-en-arret', carte(partie, 1, 'kamp'));
    expect(partie.joueurs[1].licenciement.map((c) => c.idCarte)).toEqual(['kamp']);
    expect(partie.joueurs[0].licenciement.map((c) => c.idCarte)).toEqual(['tuffigo-en-arret']);
  });

  it('Raut ramène la moyenne adverse à 15', () => {
    expect(effet(plateau({ classe: ['raut'] }), 'raut').joueurs[1].moyenne).toBe(15);
  });

  it('Evenas : +1 d’attaque à la salle des profs', () => {
    const partie = effet(plateau({ classe: ['evenas'], profs: ['kamp', 'tonin'] }), 'evenas');
    expect(partie.joueurs[0].salleDesProfs.map((c) => c.attaque)).toEqual([3, 3]);
  });

  it('Lalande : -1 d’attaque à la salle de classe adverse', () => {
    const partie = effet(plateau({ classe: ['lalande'] }, { classe: ['kamp', 'tonin'] }), 'lalande');
    expect(partie.joueurs[1].salleDeClasse.filter(Boolean).map((c) => c!.attaque)).toEqual([1, 1]);
  });

  it('Lemonnier ramène une carte de la salle des profs dans la main', () => {
    let partie = plateau({ classe: ['lemonnier'], profs: ['kamp'] });
    partie = effet(partie, 'lemonnier', carte(partie, 0, 'kamp'));
    expect(partie.joueurs[0].main.map((c) => c.idCarte)).toEqual(['kamp']);
  });

  it('Lemaître : +1 d’attaque aux cartes voisines', () => {
    const partie = effet(plateau({ classe: ['kamp', 'lemaitre', 'tonin'] }), 'lemaitre');
    expect(partie.joueurs[0].salleDeClasse.map((c) => c!.attaque)).toEqual([3, 2, 3]);
  });

  it('LA Maître : +1 d’attaque à toute la salle de classe', () => {
    const partie = effet(plateau({ classe: ['la-maitre', 'kamp'] }), 'la-maitre');
    expect(partie.joueurs[0].salleDeClasse.filter(Boolean).map((c) => c!.attaque)).toEqual([3, 3]);
  });

  it('Lamari : l’adversaire défausse une carte de sa main et une de son plateau', () => {
    let partie = plateau({ classe: ['lamari'] }, { main: ['godin'], classe: ['kamp'] });
    partie = effet(partie, 'lamari', carte(partie, 1, 'kamp'));
    expect(partie.joueurs[1].licenciement.map((c) => c.idCarte).sort()).toEqual(['godin', 'kamp']);
  });

  it('Quilan : la salle de classe adverse ne peut pas attaquer à son prochain tour', () => {
    let partie = plateau({ classe: ['quilan'] }, { classe: ['kamp'] });
    partie = finirTour(effet(partie, 'quilan'));
    expect(actionsPossibles(partie).some((a) => a.type === 'attaquer')).toBe(false);
  });

  it('Samuel copie une carte adverse dans sa salle des profs', () => {
    let partie = plateau({ classe: ['samuel'] }, { classe: ['kamp'] });
    partie = effet(partie, 'samuel', carte(partie, 1, 'kamp'));
    expect(partie.joueurs[0].salleDesProfs.map((c) => c.idCarte)).toEqual(['kamp']);
  });

  it('Pham enlève les doublons du plateau adverse', () => {
    const partie = effet(plateau({ classe: ['pham'] }, { classe: ['kamp', 'kamp'], profs: ['kamp', 'tonin'] }), 'pham');
    expect(partie.joueurs[1].licenciement).toHaveLength(2);
    expect(partie.joueurs[1].salleDeClasse.filter(Boolean).map((c) => c!.idCarte)).toEqual(['kamp', 'tonin']);
  });

  it('Raut en CDI licencie une carte adverse au hasard', () => {
    const partie = effet(plateau({ classe: ['raut-en-cdi'] }, { classe: ['kamp', 'tonin'], profs: ['godin'] }), 'raut-en-cdi');
    expect(partie.joueurs[1].licenciement).toHaveLength(1);
  });

  it('Lalande DE : -1 action à l’adversaire à son prochain tour', () => {
    const partie = finirTour(effet(plateau({ classe: ['lalande-de'] }), 'lalande-de'));
    expect(partie.actionsRestantes).toBe(regles.actions_par_tour - 1);
  });

  it('Sixteven : une carte alliée passe à 6 d’attaque et 7 de vie', () => {
    let partie = plateau({ classe: ['sixteven', 'kamp'] });
    partie = effet(partie, 'sixteven', carte(partie, 0, 'kamp'));
    expect([carte(partie, 0, 'kamp').attaque, carte(partie, 0, 'kamp').vie]).toEqual([6, 7]);
  });

  it('Pham à Chypre revient dans la main, avec toute sa vie', () => {
    let partie = plateau({ classe: ['pham-a-chypre'] });
    partie.joueurs[0].salleDeClasse[0]!.vie = 1;
    partie = effet(partie, 'pham-a-chypre');
    expect(partie.joueurs[0].main.map((c) => [c.idCarte, c.vie])).toEqual([['pham-a-chypre', 3]]);
  });
});

describe('sorts', () => {
  it.each([
    ['alternance', 22, 20],
    ['stage', 21, 20],
    ['absence-justifiee', 21, 20],
    ['meilleur-cv-toton', 21, 20],
    ['absence-injustifiee', 20, 19],
    ['lendemain-de-soiree', 20, 18],
    ['conseil-de-discipline', 20, 19],
    ['nuit-blanche', 20, 19],
  ])('%s change les moyennes', (id, soi, adverse) => {
    const partie = effet(plateau({ main: [id] }), id);
    expect([partie.joueurs[0].moyenne, partie.joueurs[1].moyenne]).toEqual([soi, adverse]);
  });

  it.each(['multiprise', 'token-claude', 'twix-au-distrib'])('%s donne +1 action tout de suite', (id) => {
    expect(effet(plateau({ main: [id] }), id).actionsRestantes).toBe(3);
  });

  it.each(['panne-de-claude', 'fin-des-cours-a-19h', 'revision-le-matin-meme', '3-sae-a-rendre-dans-la-semaine'])(
    '%s enlève 1 action au prochain tour adverse',
    (id) => {
      expect(finirTour(effet(plateau({ main: [id] }), id)).actionsRestantes).toBe(2);
    },
  );

  it('Grève de RU : -1 de vie à une carte adverse', () => {
    let partie = plateau({ main: ['greve-de-ru'] }, { classe: ['kamp'] });
    partie = effet(partie, 'greve-de-ru', carte(partie, 1, 'kamp'));
    expect(carte(partie, 1, 'kamp').vie).toBe(2);
  });

  it.each(['enceinte-dans-lamphi', 'travaux-a-liut'])('%s : -1 d’attaque à une carte adverse', (id) => {
    let partie = plateau({ main: [id] }, { classe: ['kamp'] });
    partie = effet(partie, id, carte(partie, 1, 'kamp'));
    expect(carte(partie, 1, 'kamp').attaque).toBe(1);
  });

  it('SoWeSign défausse une carte de la salle des profs adverse', () => {
    let partie = plateau({ main: ['sowesign'] }, { classe: ['tonin'], profs: ['kamp'] });
    expect(jouer(partie, { type: 'sort', carte: carte(partie, 0, 'sowesign').uid, cible: carte(partie, 1, 'tonin').uid })).toMatchObject({ ok: false });
    partie = effet(partie, 'sowesign', carte(partie, 1, 'kamp'));
    expect(partie.joueurs[1].licenciement.map((c) => c.idCarte)).toEqual(['kamp']);
  });

  it('Moins de budget pour l’éducation défausse une carte du plateau adverse', () => {
    let partie = plateau({ main: ['moins-de-budget-pour-leducation'] }, { classe: ['tonin'] });
    partie = effet(partie, 'moins-de-budget-pour-leducation', carte(partie, 1, 'tonin'));
    expect(partie.joueurs[1].licenciement).toHaveLength(1);
  });

  it('Plus de café en salle des profs bloque les effets de la salle des profs adverse', () => {
    let partie = plateau({ main: ['plus-de-cafe-en-salle-des-profs'] }, { profs: ['bouchelaghem'], classe: ['edward-torvalds'] });
    partie = finirTour(effet(partie, 'plus-de-cafe-en-salle-des-profs'));
    const effets = actionsPossibles(partie).filter((a) => a.type === 'effet');
    expect(effets).toEqual([{ type: 'effet', carte: carte(partie, 1, 'edward-torvalds').uid }]);
  });

  it('Encore une question en amphi ne se joue que contre une salle de classe pleine', () => {
    let partie = plateau({ main: ['encore-une-question-en-amphi'] }, { classe: ['kamp', 'tonin'] });
    expect(actionsPossibles(partie).some((a) => a.type === 'sort')).toBe(false);
    partie = plateau({ main: ['encore-une-question-en-amphi'] }, { classe: ['kamp', 'tonin', 'godin'] });
    partie = effet(partie, 'encore-une-question-en-amphi', carte(partie, 1, 'kamp'));
    expect(carte(partie, 1, 'kamp').vie).toBe(1);
  });

  it.each(['ru', 'partage-de-co'])('%s : +1 de vie à une carte alliée', (id) => {
    let partie = plateau({ main: [id], classe: ['kamp'] });
    partie = effet(partie, id, carte(partie, 0, 'kamp'));
    expect(carte(partie, 0, 'kamp').vie).toBe(4);
  });

  it('Intervenant de com : +1 d’attaque à sa salle de classe', () => {
    const partie = effet(plateau({ main: ['intervenant-de-com'], classe: ['kamp', 'tonin'] }), 'intervenant-de-com');
    expect(partie.joueurs[0].salleDeClasse.filter(Boolean).map((c) => c!.attaque)).toEqual([3, 3]);
  });

  it('ESP 32 va chercher un personnage dans la pioche', () => {
    const partie = effet(plateau({ main: ['esp-32'], pioche: ['ru', 'godin'] }), 'esp-32');
    expect(partie.joueurs[0].main.map((c) => c.idCarte)).toEqual(['godin']);
  });

  it('Kiosque pour Florence Henry coûte 2 actions et fait sauter le tour adverse', () => {
    let partie = effet(plateau({ main: ['kiosque-pour-florence-henry'] }), 'kiosque-pour-florence-henry');
    expect(partie.actionsRestantes).toBe(1);
    partie = finirTour(partie);
    expect(partie.actif).toBe(0);
    expect(partie.tour).toBe(3);
  });

  it('Rattrapage reprend une carte du licenciement', () => {
    const partie = effet(plateau({ main: ['rattrapage'], licenciement: ['kamp'] }), 'rattrapage');
    expect(partie.joueurs[0].main.map((c) => c.idCarte)).toEqual(['kamp']);
  });

  it('Queue du RU empêche une carte adverse d’utiliser son effet pendant 3 tours', () => {
    let partie = plateau({ main: ['queue-du-ru'] }, { classe: ['bouchelaghem'] });
    partie = finirTour(effet(partie, 'queue-du-ru', carte(partie, 1, 'bouchelaghem')));
    expect(actionsPossibles(partie).some((a) => a.type === 'effet')).toBe(false);
  });
});

describe('parties au hasard avec toutes les cartes', () => {
  it('toutes les actions proposées, effets et sorts compris, sont acceptées', () => {
    const ids = [...catalogue.personnages.map((p) => p.id), ...sorts.map((s) => s.id)];
    for (let graine = 0; graine < 20; graine++) {
      const hasard = aleatoireAvecGraine(graine);
      const deck = () => Array.from({ length: 20 }, () => ids[Math.floor(hasard() * ids.length)]);
      let partie = creerPartie({ decks: [deck(), deck()], catalogue, regles, aleatoire: hasard });
      for (let coup = 0; coup < 400 && partie.vainqueur === null; coup++) {
        const actions = actionsPossibles(partie);
        partie = reussir(partie, actions[Math.floor(hasard() * actions.length)]);
      }
    }
  });
});
