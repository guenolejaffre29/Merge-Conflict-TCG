import { aleatoireAvecGraine } from '../../boosters/tirage';
import { cartesDuPlateau, creerPartie, Partie } from '../../combat/partie';
import { catalogueDePartie, deckAuHasard } from '../../combat/preparation';
import { donnees } from '../../donnees';
import { jouerTourOrdinateur } from '../../ordinateur/ordinateur';
import {
  carteLaPlusJouee,
  cartesJoueesDans,
  enregistrerPartie,
  HISTORIQUE_VIDE,
  lireHistorique,
  PARTIES_GARDEES,
} from '../historique';

const { personnages, sorts, regles } = donnees();
const catalogue = catalogueDePartie({ personnages, sorts }, regles);

// Partie complète jouée par l'ordinateur des deux côtés.
function partieFinie(graine: number): Partie {
  const aleatoire = aleatoireAvecGraine(graine);
  let partie = creerPartie({
    decks: [deckAuHasard(catalogue, regles, aleatoire), deckAuHasard(catalogue, regles, aleatoire)],
    catalogue,
    regles,
    aleatoire,
  });
  for (let i = 0; i < 500 && partie.vainqueur === null; i++) partie = jouerTourOrdinateur(partie).partie;
  if (partie.vainqueur === null) throw new Error('La partie ne se termine pas.');
  return partie;
}

const fin = new Date('2026-09-30T20:00:00Z');
const gagnee = (partie: Partie): Partie => ({ ...partie, vainqueur: 0 });
const perdue = (partie: Partie): Partie => ({ ...partie, vainqueur: 1 });

describe('historique des combats', () => {
  const partie = partieFinie(7);

  it('retrouve les cartes jouées par un joueur, une fois chacune', () => {
    const jouees = cartesJoueesDans(partie, 0);
    const toutes = partie.joueurs.flatMap((j) => [...j.main, ...j.pioche, ...cartesDuPlateau(j), ...j.licenciement]);
    const deck = new Set(toutes.filter((c) => c.uid.startsWith('j0-')).map((c) => c.idCarte));
    expect(jouees.length).toBeGreaterThan(0);
    expect(new Set(jouees).size).toBe(jouees.length);
    expect(jouees.every((id) => deck.has(id))).toBe(true);
  });

  it('compte victoires, défaites et séries contre l’ordinateur', () => {
    let historique = HISTORIQUE_VIDE;
    for (const p of [gagnee(partie), gagnee(partie), perdue(partie), gagnee(partie)]) {
      historique = enregistrerPartie(historique, p, 'ordinateur', fin);
    }
    expect(historique).toMatchObject({
      victoires: 3,
      defaites: 1,
      aDeux: 0,
      serie: 1,
      meilleureSerie: 2,
      victoireLaPlusRapide: partie.tour,
    });
    expect(historique.dernieres.map((p) => p.resultat)).toEqual(['victoire', 'defaite', 'victoire', 'victoire']);
    expect(historique.dernieres[0]).toMatchObject({ date: fin.toISOString(), mode: 'ordinateur', tours: partie.tour });
    const [premiere] = cartesJoueesDans(partie, 0);
    expect(historique.cartesJouees[premiere]).toBe(4);
  });

  it('compte le défi comme une partie contre l’ordinateur, et les parties à deux à part', () => {
    let historique = enregistrerPartie(HISTORIQUE_VIDE, gagnee(partie), 'defi', fin);
    historique = enregistrerPartie(historique, perdue(partie), 'deux', fin);
    expect(historique).toMatchObject({ victoires: 1, defaites: 0, aDeux: 1, serie: 1 });
    expect(historique.dernieres.map((p) => p.resultat)).toEqual(['joueur2', 'victoire']);
  });

  it('compte une partie en ligne du point de vue du joueur, qu’il soit joueur 1 ou 2', () => {
    const historique = enregistrerPartie(HISTORIQUE_VIDE, perdue(partie), 'en_ligne', fin, 1);
    expect(historique).toMatchObject({ victoires: 1, defaites: 0, serie: 1 });
    expect(historique.dernieres[0]).toMatchObject({
      mode: 'en_ligne',
      resultat: 'victoire',
      moyennes: [partie.joueurs[1].moyenne, partie.joueurs[0].moyenne],
    });
    const [premiere] = cartesJoueesDans(partie, 1);
    expect(historique.cartesJouees[premiere]).toBe(1);
    expect(enregistrerPartie(HISTORIQUE_VIDE, gagnee(partie), 'en_ligne', fin, 1)).toMatchObject({ defaites: 1 });
    expect(lireHistorique(JSON.parse(JSON.stringify(historique))).dernieres[0].mode).toBe('en_ligne');
  });

  it('ignore une partie sans vainqueur et ne garde que les dernières parties', () => {
    expect(enregistrerPartie(HISTORIQUE_VIDE, { ...partie, vainqueur: null }, 'ordinateur', fin)).toBe(HISTORIQUE_VIDE);
    let historique = HISTORIQUE_VIDE;
    for (let i = 0; i < PARTIES_GARDEES + 5; i++) historique = enregistrerPartie(historique, gagnee(partie), 'ordinateur', fin);
    expect(historique.dernieres).toHaveLength(PARTIES_GARDEES);
    expect(historique.victoires).toBe(PARTIES_GARDEES + 5);
  });

  it('compte les victoires sans perte de moyenne et la victoire la plus rapide', () => {
    const intacte = { ...gagnee(partie), tour: 6, joueurs: [{ ...partie.joueurs[0], moyenne: regles.moyenne_depart }, partie.joueurs[1]] };
    let historique = enregistrerPartie(HISTORIQUE_VIDE, { ...gagnee(partie), tour: 9 }, 'ordinateur', fin);
    historique = enregistrerPartie(historique, intacte as Partie, 'ordinateur', fin);
    historique = enregistrerPartie(historique, { ...perdue(partie), tour: 2 }, 'ordinateur', fin);
    expect(historique.victoiresParfaites).toBe(1);
    expect(historique.victoireLaPlusRapide).toBe(6);
  });

  it('une victoire en ligne par abandon ou temps écoulé n’est ni parfaite ni la plus rapide', () => {
    const intacte = { ...gagnee(partie), tour: 2, joueurs: [{ ...partie.joueurs[0], moyenne: regles.moyenne_depart }, partie.joueurs[1]] };
    const historique = enregistrerPartie(HISTORIQUE_VIDE, intacte as Partie, 'en_ligne', fin, 0, false);
    expect(historique).toMatchObject({ victoires: 1, serie: 1, victoiresParfaites: 0, victoireLaPlusRapide: null });
  });

  it('trouve la carte la plus jouée', () => {
    const historique = { ...HISTORIQUE_VIDE, cartesJouees: { kamp: 2, staddon: 5, 'le-sommer': 5 } };
    expect(carteLaPlusJouee(historique, ['kamp', 'le-sommer', 'staddon'])).toEqual({ idCarte: 'le-sommer', parties: 5 });
    expect(carteLaPlusJouee(HISTORIQUE_VIDE, ['kamp'])).toBeNull();
  });

  it('relit une sauvegarde en ignorant ce qui est abîmé', () => {
    const historique = enregistrerPartie(HISTORIQUE_VIDE, gagnee(partie), 'ordinateur', fin);
    expect(lireHistorique(JSON.parse(JSON.stringify(historique)))).toEqual(historique);
    expect(lireHistorique({ victoires: -2, dernieres: [{ mode: 'triche' }], cartesJouees: { kamp: 'beaucoup' } })).toEqual(
      HISTORIQUE_VIDE,
    );
  });
});
