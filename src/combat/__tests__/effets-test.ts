// Un test par effet programmé, avec les vraies règles de data/cartes/ (vie 3 et attaque 2
// pour tous les personnages, puisque la plupart n'ont pas encore leurs valeurs).
import { aleatoireAvecGraine } from '../../boosters/tirage';
import { donnees } from '../../donnees';
import type { RegleEffet } from '../../donnees/effets';
import type { Personnage } from '../../donnees/types';
import { carteParUid } from '../libelles';
import { Action, actionsPossibles, CarteEnJeu, creerPartie, jouer, joueurAEtat, Partie, reglesDeBase } from '../partie';
import { construirePlateau, CotePlateau } from '../plateauDeTest';

// Règles de base : les nouveautés (calendrier, heures sup…) ont leurs propres tests.
const { personnages, sorts, regles: reglesDuJeu } = donnees();
const regles = reglesDeBase(reglesDuJeu);
// Effets qui ne sont plus portés par aucune carte du jeu depuis le retrait de 8 cartes
// (2026-12-04) : des cartes d'essai les gardent testés, pour l'éditeur de cartes.
const essai = (id: string, nom: string, regle: RegleEffet): Personnage => ({
  id,
  nom,
  description: null,
  raretes: ['Commune'],
  vie: 3,
  attaque: 2,
  effet: { nom, texte: nom, regle },
});
const CARTES_D_ESSAI: Personnage[] = [
  essai('essai-endormir', 'Endormir', { type: 'endormir', tours: 2, cible: 'carte_adverse' }),
  essai('essai-degats', 'Dégâts', { type: 'degats', valeur: 2, cible: 'carte_adverse' }),
  essai('essai-tuer-puis-meurt', 'Tuer puis mourir', { type: 'tuer', cible: 'carte_adverse', puis_meurt: true }),
  essai('essai-retour-main', 'Retour en main', { type: 'retour_main', cible: 'carte_alliee_profs' }),
  essai('essai-copier', 'Copier', { type: 'copier', cible: 'carte_adverse' }),
  essai('essai-tuer-au-hasard', 'Tuer au hasard', { type: 'tuer', cible: 'carte_adverse_au_hasard' }),
  essai('essai-voir-main', 'Voir la main', { type: 'voir_main' }),
];
const catalogue = { personnages: [...personnages.map((p) => ({ ...p, vie: 3, attaque: 2 })), ...CARTES_D_ESSAI], sorts };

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
    let partie = plateau({ classe: ['essai-endormir', 'staddon'] }, { classe: ['kamp'] });
    partie = effet(partie, 'essai-endormir', carte(partie, 1, 'kamp'));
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
  it('Kamp renvoie une carte adverse en salle des profs, la première carte de la salle des profs prend sa place', () => {
    let partie = plateau({ classe: ['kamp'] }, { classe: ['tonin'], profs: ['godin'] });
    partie = effet(partie, 'kamp', carte(partie, 1, 'tonin'));
    expect(partie.joueurs[1].salleDeClasse[0]?.idCarte).toBe('godin');
    expect(partie.joueurs[1].salleDesProfs.map((c) => c.idCarte)).toEqual(['tonin']);
  });

  it('Kamp vide la place si la salle des profs adverse est vide', () => {
    let partie = plateau({ classe: ['kamp'] }, { classe: ['tonin'] });
    partie = effet(partie, 'kamp', carte(partie, 1, 'tonin'));
    expect(partie.joueurs[1].salleDeClasse[0]).toBeNull();
    expect(partie.joueurs[1].salleDesProfs.map((c) => c.idCarte)).toEqual(['tonin']);
  });

  it('Kamp ne vise que la salle de classe adverse', () => {
    const partie = plateau({ classe: ['kamp'] }, { profs: ['tonin'] });
    expect(actionsPossibles(partie).some((a) => a.type === 'effet')).toBe(false);
  });

  it('Baudont fait changer de salle une de ses propres cartes', () => {
    // De la salle de classe : échange avec la première carte de la salle des profs.
    let partie = plateau({ classe: ['baudont', 'tonin'], profs: ['godin'] });
    partie = effet(partie, 'baudont', carte(partie, 0, 'tonin'));
    expect(partie.joueurs[0].salleDeClasse.map((c) => c?.idCarte ?? null)).toEqual(['baudont', 'godin', null]);
    expect(partie.joueurs[0].salleDesProfs.map((c) => c.idCarte)).toEqual(['tonin']);
    // De la salle des profs : première place libre de la salle de classe.
    partie = plateau({ classe: ['baudont'], profs: ['godin'] });
    partie = effet(partie, 'baudont', carte(partie, 0, 'godin'));
    expect(partie.joueurs[0].salleDeClasse.map((c) => c?.idCarte ?? null)).toEqual(['baudont', 'godin', null]);
    // Salle de classe pleine : échange avec la première carte.
    partie = plateau({ classe: ['baudont', 'tonin', 'kamp'], profs: ['godin'] });
    partie = effet(partie, 'baudont', carte(partie, 0, 'godin'));
    expect(partie.joueurs[0].salleDeClasse.map((c) => c?.idCarte ?? null)).toEqual(['godin', 'tonin', 'kamp']);
    expect(partie.joueurs[0].salleDesProfs.map((c) => c.idCarte)).toEqual(['baudont']);
  });

  it('Baudont ne vise pas les cartes adverses', () => {
    const partie = plateau({ profs: ['baudont'] }, { classe: ['tonin'], profs: ['godin'] });
    const cibles = actionsPossibles(partie).flatMap((a) => (a.type === 'effet' && a.cible ? [a.cible] : []));
    expect(cibles).toEqual([carte(partie, 0, 'baudont').uid]);
  });

  it('Staddon tue une carte adverse', () => {
    let partie = plateau({ classe: ['staddon'] }, { classe: ['tonin'] });
    partie = effet(partie, 'staddon', carte(partie, 1, 'tonin'));
    expect(partie.joueurs[1].licenciement.map((c) => c.idCarte)).toEqual(['tonin']);
  });

  it('Edward Torvalds : -3 de moyenne adverse', () => {
    expect(effet(plateau({ classe: ['edward-torvalds'] }), 'edward-torvalds').joueurs[1].moyenne).toBe(17);
  });

  it('Le Sommer : +2 d’attaque à ses cartes isolées de la salle de classe', () => {
    let partie = plateau({ classe: ['le-sommer', null, 'tonin'], profs: ['kamp'] });
    partie = effet(partie, 'le-sommer');
    expect([carte(partie, 0, 'le-sommer').attaque, carte(partie, 0, 'tonin').attaque, carte(partie, 0, 'kamp').attaque]).toEqual([4, 4, 2]);
    partie = effet(plateau({ classe: ['le-sommer', 'tonin', null] }), 'le-sommer');
    expect([carte(partie, 0, 'le-sommer').attaque, carte(partie, 0, 'tonin').attaque]).toEqual([2, 2]);
  });

  it('endormir : une carte adverse dort pendant 2 de ses tours', () => {
    let partie = plateau({ classe: ['essai-endormir'] }, { classe: ['tonin'] });
    const tonin = carte(partie, 1, 'tonin').uid;
    const attaque = (p: Partie) => jouer(p, { type: 'attaquer', carte: tonin, cible: carte(p, 0, 'essai-endormir').uid });
    partie = finirTour(effet(partie, 'essai-endormir', carte(partie, 1, 'tonin')));
    expect(attaque(partie)).toMatchObject({ ok: false });
    partie = finirTour(finirTour(partie));
    expect(attaque(partie)).toMatchObject({ ok: false });
    partie = finirTour(finirTour(partie));
    expect(attaque(partie)).toMatchObject({ ok: true });
  });

  it('endormir : la carte endormie se réveille si on l’attaque', () => {
    let partie = plateau({ classe: ['essai-endormir', 'staddon'] }, { classe: ['tonin'] });
    partie = effet(partie, 'essai-endormir', carte(partie, 1, 'tonin'));
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'staddon').uid, cible: carte(partie, 1, 'tonin').uid });
    partie = finirTour(partie);
    expect(jouer(partie, { type: 'attaquer', carte: carte(partie, 1, 'tonin').uid, cible: carte(partie, 0, 'staddon').uid })).toMatchObject({
      ok: true,
    });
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
    expect(partie.joueurs[0].salleDesProfs[0].effetUtilise).toBe(false);
  });

  it('une copie de Godeux ne peut pas copier à son tour', () => {
    let partie = plateau({ classe: ['paf-godin'] });
    partie = effet(partie, 'paf-godin', carte(partie, 0, 'paf-godin'));
    const copie = partie.joueurs[0].salleDesProfs[0];
    expect(copie.idCarte).toBe('paf-godin');
    expect(copie.effetUtilise).toBe(true);
  });

  it('Godeux ne se joue pas quand sa salle des profs est pleine', () => {
    const partie = plateau({ classe: ['paf-godin'], profs: ['kamp', 'tonin', 'godin', 'naert', 'pham'] });
    const godeux = carte(partie, 0, 'paf-godin').uid;
    expect(actionsPossibles(partie).some((a) => a.type === 'effet' && a.carte === godeux)).toBe(false);
  });

  it('Naert : +1 de moyenne ou -1 à l’adversaire, au hasard', () => {
    const partie = effet(plateau({ classe: ['naert'] }), 'naert');
    expect(partie.joueurs[0].moyenne + (20 - partie.joueurs[1].moyenne)).toBe(21);
  });

  it('Roirand attaque avec un dé à 4 faces, plus ses bonus, même sans attaque de base', () => {
    const attaquer = (partie: Partie) =>
      reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'roirand').uid, cible: carte(partie, 1, 'kamp').uid });
    const vies = new Set<number>();
    for (let graine = 1; graine <= 40; graine++) {
      const partie = plateau({ classe: ['roirand'] }, { classe: ['kamp'] });
      partie.hasard = graine;
      partie.joueurs[1].salleDeClasse[0]!.vie = 10;
      vies.add(carte(attaquer(partie), 1, 'kamp').vie);
    }
    expect([...vies].sort()).toEqual([6, 7, 8, 9]);

    // Sans attaque de base et avec +1 d'attaque gagné : 2 à 5 dégâts.
    const partie = plateau({ classe: ['roirand'] }, { classe: ['kamp'] });
    const roirand = carte(partie, 0, 'roirand');
    roirand.attaqueBase = 0;
    roirand.attaque = 1;
    partie.joueurs[1].salleDeClasse[0]!.vie = 10;
    expect(carte(attaquer(partie), 1, 'kamp').vie).toBeGreaterThanOrEqual(5);
    expect(carte(attaquer(partie), 1, 'kamp').vie).toBeLessThanOrEqual(8);
    roirand.attaque = 0;
    expect(jouer(partie, { type: 'attaquer', carte: roirand.uid, cible: 'moyenne' })).toMatchObject({
      erreur: "Il faut d'abord vider la salle de classe adverse.",
    });
  });

  it('l’effet de Roirand ne se joue pas : il agit à chaque attaque', () => {
    const partie = plateau({ classe: ['roirand'] }, { classe: ['kamp'] });
    expect(actionsPossibles(partie).some((a) => a.type === 'effet')).toBe(false);
    expect(jouer(partie, { type: 'effet', carte: carte(partie, 0, 'roirand').uid })).toMatchObject({
      erreur: "L'effet de Roirand agit tout seul : il ne se joue pas.",
    });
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

  it('dégâts : -2 de vie à une carte adverse', () => {
    let partie = plateau({ classe: ['essai-degats'] }, { profs: ['kamp'] });
    partie = effet(partie, 'essai-degats', carte(partie, 1, 'kamp'));
    expect(carte(partie, 1, 'kamp').vie).toBe(1);
  });

  it('tuer puis mourir : tue une carte adverse puis part au licenciement', () => {
    let partie = plateau({ classe: ['essai-tuer-puis-meurt'] }, { classe: ['kamp'] });
    partie = effet(partie, 'essai-tuer-puis-meurt', carte(partie, 1, 'kamp'));
    expect(partie.joueurs[1].licenciement.map((c) => c.idCarte)).toEqual(['kamp']);
    expect(partie.joueurs[0].licenciement.map((c) => c.idCarte)).toEqual(['essai-tuer-puis-meurt']);
  });

  it('Raut rapproche de 15 la moyenne du joueur choisi, de la moitié de l’écart arrondie à l’inférieur', () => {
    const raut = (soi: number, adverse: number, option: number) => {
      const partie = plateau({ classe: ['raut'], moyenne: soi }, { moyenne: adverse });
      const apres = reussir(partie, { type: 'effet', carte: carte(partie, 0, 'raut').uid, option });
      return [apres.joueurs[0].moyenne, apres.joueurs[1].moyenne];
    };
    // Option 0 : l'adversaire ; option 1 : soi.
    expect(raut(20, 20, 0)).toEqual([20, 18]);
    expect(raut(20, 8, 0)).toEqual([20, 11]);
    expect(raut(9, 20, 1)).toEqual([12, 20]);
    expect(raut(16, 20, 1)).toEqual([16, 20]);
  });

  it('Evenas : +1 d’attaque à la salle des profs', () => {
    const partie = effet(plateau({ classe: ['evenas'], profs: ['kamp', 'tonin'] }), 'evenas');
    expect(partie.joueurs[0].salleDesProfs.map((c) => c.attaque)).toEqual([3, 3]);
  });

  it('Lalande : -1 d’attaque à la salle de classe adverse', () => {
    const partie = effet(plateau({ classe: ['lalande'] }, { classe: ['kamp', 'tonin'] }), 'lalande');
    expect(partie.joueurs[1].salleDeClasse.filter(Boolean).map((c) => c!.attaque)).toEqual([1, 1]);
  });

  it('retour en main : ramène une carte de la salle des profs dans la main', () => {
    let partie = plateau({ classe: ['essai-retour-main'], profs: ['kamp'] });
    partie = effet(partie, 'essai-retour-main', carte(partie, 0, 'kamp'));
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

  it('copier : copie une carte adverse dans sa salle des profs', () => {
    let partie = plateau({ classe: ['essai-copier'] }, { classe: ['kamp'] });
    partie = effet(partie, 'essai-copier', carte(partie, 1, 'kamp'));
    expect(partie.joueurs[0].salleDesProfs.map((c) => c.idCarte)).toEqual(['kamp']);
  });

  it('Pham enlève les doublons du plateau adverse', () => {
    const partie = effet(plateau({ classe: ['pham'] }, { classe: ['kamp', 'kamp'], profs: ['kamp', 'tonin'] }), 'pham');
    expect(partie.joueurs[1].licenciement).toHaveLength(2);
    expect(partie.joueurs[1].salleDeClasse.filter(Boolean).map((c) => c!.idCarte)).toEqual(['kamp', 'tonin']);
  });

  it('tuer au hasard : licencie une carte adverse au hasard', () => {
    const partie = effet(plateau({ classe: ['essai-tuer-au-hasard'] }, { classe: ['kamp', 'tonin'], profs: ['godin'] }), 'essai-tuer-au-hasard');
    expect(partie.joueurs[1].licenciement).toHaveLength(1);
  });

  it('Lalande DE : -1 action à l’adversaire à son prochain tour', () => {
    const partie = finirTour(effet(plateau({ classe: ['lalande-de'] }), 'lalande-de'));
    expect(partie.actionsRestantes).toBe(regles.actions_par_tour - 1);
  });

  it('voir la main : montre la main adverse pendant ce tour', () => {
    let partie = plateau({ classe: ['essai-voir-main'] }, { main: ['kamp', 'alternance'] });
    partie = effet(partie, 'essai-voir-main');
    expect(partie.journal).toContain('Main du joueur 2 : Kamp, Alternance.');
    expect(joueurAEtat(partie, partie.joueurs[0], 'main_adverse_visible')).toBe(true);
    partie = finirTour(partie);
    expect(joueurAEtat(partie, partie.joueurs[0], 'main_adverse_visible')).toBe(false);
  });

  it('Gaynolé : l’adversaire ne peut attaquer qu’avec la carte désignée pendant 2 tours', () => {
    let partie = plateau({ classe: ['heteroouieau'] }, { classe: ['kamp', 'tonin'] });
    partie = finirTour(effet(partie, 'heteroouieau', carte(partie, 1, 'kamp')));
    const attaques = (p: Partie) =>
      actionsPossibles(p).flatMap((a) => (a.type === 'attaquer' ? [carteParUid(p, a.carte)!.idCarte] : []));
    expect(new Set(attaques(partie))).toEqual(new Set(['kamp']));
    expect(jouer(partie, { type: 'attaquer', carte: carte(partie, 1, 'tonin').uid, cible: carte(partie, 0, 'heteroouieau').uid })).toMatchObject({
      erreur: "Seule Kamp peut attaquer pour l'instant.",
    });
    partie = finirTour(finirTour(partie));
    expect(new Set(attaques(partie))).toEqual(new Set(['kamp']));
    partie = finirTour(finirTour(partie));
    expect(new Set(attaques(partie))).toEqual(new Set(['kamp', 'tonin']));
  });

  it('Gaynolé : si la carte désignée part, les autres peuvent attaquer', () => {
    let partie = plateau({ classe: ['heteroouieau', 'staddon'] }, { classe: ['kamp', 'tonin'] });
    partie = effet(partie, 'heteroouieau', carte(partie, 1, 'kamp'));
    partie = effet(partie, 'staddon', carte(partie, 1, 'kamp'));
    partie = finirTour(partie);
    expect(actionsPossibles(partie).some((a) => a.type === 'attaquer' && a.carte === carte(partie, 1, 'tonin').uid)).toBe(true);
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

  // Ces sorts coûtent 1 action et en rendent 1 : on en a autant qu'au début du tour.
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

  it('Semestre à l’étranger : les attaques de la carte font gagner la moitié des dégâts en moyenne', () => {
    let partie = plateau({ main: ['semestre-a-letranger'], classe: ['kamp'], moyenne: 10 }, { classe: ['tonin'] });
    partie = effet(partie, 'semestre-a-letranger', carte(partie, 0, 'kamp'));
    carte(partie, 0, 'kamp').attaque = 5;
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'kamp').uid, cible: carte(partie, 1, 'tonin').uid });
    expect(partie.joueurs[0].moyenne).toBe(12);
    partie = finirTour(finirTour(partie));
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 0, 'kamp').uid, cible: 'moyenne' });
    expect([partie.joueurs[0].moyenne, partie.joueurs[1].moyenne]).toEqual([14, 15]);
  });

  it('Eduroam : la prochaine attaque adverse coûte 2 actions, une seule fois', () => {
    let partie = plateau({ main: ['eduroam'], classe: ['kamp'] }, { classe: ['tonin', 'godin'] });
    partie = finirTour(effet(partie, 'eduroam'));
    const kamp = carte(partie, 0, 'kamp').uid;
    expect(partie.actionsRestantes).toBe(3);
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 1, 'tonin').uid, cible: kamp });
    expect(partie.actionsRestantes).toBe(1);
    partie = reussir(partie, { type: 'attaquer', carte: carte(partie, 1, 'godin').uid, cible: kamp });
    expect(partie.actionsRestantes).toBe(0);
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
    for (let graine = 0; graine < 40; graine++) {
      const hasard = aleatoireAvecGraine(graine);
      const deck = () => Array.from({ length: 20 }, () => ids[Math.floor(hasard() * ids.length)]);
      // Une partie sur deux avec toutes les règles du jeu (partiels, calendrier, café…).
      const reglesPartie = graine % 2 === 0 ? regles : reglesDuJeu;
      let partie = creerPartie({ decks: [deck(), deck()], catalogue, regles: reglesPartie, aleatoire: hasard });
      for (let coup = 0; coup < 400 && partie.vainqueur === null; coup++) {
        const actions = actionsPossibles(partie);
        partie = reussir(partie, actions[Math.floor(hasard() * actions.length)]);
      }
    }
  });
});
