import { aleatoireAvecGraine } from '../../boosters/tirage';
import { donnees } from '../../donnees';
import { jouerTourOrdinateur } from '../../ordinateur/ordinateur';
import { carteDeLAction, libelleAction } from '../libelles';
import { actionsPossibles, creerPartie, jouer } from '../partie';
import { cartesDuDeck, catalogueDePartie, deckAuHasard, personnagesEnEssai } from '../preparation';

const { personnages, sorts, regles } = donnees();
const catalogue = catalogueDePartie({ personnages, sorts }, regles);

describe('catalogueDePartie', () => {
  it('donne les valeurs d’essai aux seuls personnages qui n’ont pas de stats', () => {
    const avecStats = personnages.find((p) => p.vie !== null && p.attaque !== null);
    for (const p of catalogue.personnages) {
      expect(p.vie).not.toBeNull();
      expect(p.attaque).not.toBeNull();
    }
    if (avecStats) {
      const garde = catalogue.personnages.find((p) => p.id === avecStats.id)!;
      expect([garde.vie, garde.attaque]).toEqual([avecStats.vie, avecStats.attaque]);
    }
    const sansStats = personnagesEnEssai({ personnages, sorts });
    expect(sansStats.length).toBe(personnages.filter((p) => p.vie === null || p.attaque === null).length);
    for (const p of sansStats) {
      const essai = catalogue.personnages.find((c) => c.id === p.id)!;
      expect(essai.vie ?? essai.attaque).not.toBeNull();
      if (p.vie === null) expect(essai.vie).toBe(regles.partie_essai.vie);
      if (p.attaque === null) expect(essai.attaque).toBe(regles.partie_essai.attaque);
    }
  });
});

describe('deckAuHasard', () => {
  it('respecte la taille et le nombre d’exemplaires, sans sort non programmé', () => {
    const deck = deckAuHasard(catalogue, regles, aleatoireAvecGraine(3));
    expect(deck).toHaveLength(regles.taille_deck);
    const compte = new Map<string, number>();
    for (const id of deck) compte.set(id, (compte.get(id) ?? 0) + 1);
    for (const n of compte.values()) expect(n).toBeLessThanOrEqual(regles.exemplaires_max_par_carte);
    for (const id of deck) {
      const sort = sorts.find((s) => s.id === id);
      if (sort) expect(sort.regle).toBeDefined();
    }
  });

  it('refuse de construire un deck sans assez de cartes jouables', () => {
    expect(() => deckAuHasard({ personnages: [], sorts: [] }, regles, Math.random)).toThrow('Pas assez de cartes');
  });
});

describe('cartesDuDeck', () => {
  it('donne un identifiant par exemplaire', () => {
    expect(cartesDuDeck({ id: 'd', nom: 'D', cartes: { a: 2, b: 1 } })).toEqual(['a', 'a', 'b']);
  });
});

describe('libelleAction', () => {
  it('décrit chaque action permise pendant une partie contre l’ordinateur', () => {
    const hasard = aleatoireAvecGraine(11);
    let partie = creerPartie({
      decks: [deckAuHasard(catalogue, regles, hasard), deckAuHasard(catalogue, regles, hasard)],
      catalogue,
      regles,
      aleatoire: hasard,
    });
    let tours = 0;
    while (partie.vainqueur === null && tours < 400) {
      if (partie.actif === 1) {
        partie = jouerTourOrdinateur(partie).partie;
      } else {
        const actions = actionsPossibles(partie);
        for (const action of actions) {
          const libelle = libelleAction(partie, action);
          expect(libelle).not.toMatch(/inconnue?/);
          if (!['piocher', 'finir_tour', 'laisser_passer'].includes(action.type)) expect(carteDeLAction(action)).toBeTruthy();
        }
        const choix = actions[Math.floor(hasard() * actions.length)];
        const resultat = jouer(partie, choix);
        if (!resultat.ok) throw new Error(resultat.erreur);
        partie = resultat.partie;
      }
      tours++;
    }
    expect(tours).toBeGreaterThan(0);
  });
});
