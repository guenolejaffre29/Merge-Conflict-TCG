import {
  actionDePile,
  arriveCachee,
  avancerDecoupe,
  cartesNouvelles,
  cranDeDecoupe,
  decoupeFinie,
  dureeDeLancer,
  dureeDeTremblement,
  LANCER_MAX,
  LANCER_MIN,
  ordreDeRevelation,
  revelationGrandiose,
  secousses,
  TREMBLEMENT,
} from '../ouverture';

const RARETES = ['Commune', 'Holographique', 'Full Art', 'Alternative', 'Alternative Full Art', 'Secrète', 'Créateur'];
const t = (id: string, rarete: string) => ({ carte: { id }, rarete });

describe('ordreDeRevelation', () => {
  it('range de la plus commune à la plus rare et garde l’ordre à rareté égale', () => {
    const pile = ordreDeRevelation(
      [t('a', 'Secrète'), t('b', 'Commune'), t('c', 'Holographique'), t('d', 'Commune'), t('e', 'Full Art')],
      RARETES,
    );
    expect(pile.map((c) => c.carte.id)).toEqual(['b', 'd', 'c', 'e', 'a']);
  });
});

describe('arriveCachee', () => {
  it('cache les cartes à partir de Full Art', () => {
    expect(arriveCachee('Commune', RARETES)).toBe(false);
    expect(arriveCachee('Holographique', RARETES)).toBe(false);
    expect(arriveCachee('Full Art', RARETES)).toBe(true);
    expect(arriveCachee('Créateur', RARETES)).toBe(true);
  });
});

describe('cartesNouvelles', () => {
  it('compare à la collection d’avant, rareté par rareté', () => {
    const avant = { a: { Commune: 2 }, b: { Holographique: 1 } };
    expect(cartesNouvelles([t('a', 'Commune'), t('a', 'Full Art'), t('b', 'Commune'), t('c', 'Commune')], avant)).toEqual([
      false,
      true,
      true,
      true,
    ]);
  });

  it('ne marque qu’une fois une carte tirée deux fois', () => {
    expect(cartesNouvelles([t('a', 'Commune'), t('a', 'Commune')], {})).toEqual([true, false]);
  });
});

describe('découpe du sachet', () => {
  it('suit la largeur parcourue dans les deux sens', () => {
    let d = avancerDecoupe(null, 150, 300);
    d = avancerDecoupe(d, 30, 300);
    d = avancerDecoupe(d, 120, 300);
    expect(d).toEqual({ debut: 0.1, fin: 0.5 });
    expect(decoupeFinie(d)).toBe(false);
    d = avancerDecoupe(d, 400, 300);
    expect(d.fin).toBe(1);
    expect(decoupeFinie(d)).toBe(true);
  });

  it('n’est pas finie sans geste', () => {
    expect(decoupeFinie(null)).toBe(false);
  });
});

describe('cranDeDecoupe', () => {
  it('compte les crans franchis par le doigt', () => {
    expect(cranDeDecoupe(null)).toBe(0);
    expect(cranDeDecoupe({ debut: 0.1, fin: 0.25 })).toBe(0);
    expect(cranDeDecoupe({ debut: 0.1, fin: 0.3 })).toBe(1);
    expect(cranDeDecoupe({ debut: 0, fin: 1 })).toBe(5);
  });
});

describe('dureeDeLancer', () => {
  it('reste entre les bornes, plus courte quand le doigt va vite', () => {
    expect(dureeDeLancer(900, 0)).toBe(LANCER_MAX);
    expect(dureeDeLancer(900, 10)).toBe(LANCER_MIN);
    const lent = dureeDeLancer(700, 1.9);
    const vif = dureeDeLancer(700, 2.1);
    expect(vif).toBeLessThan(lent);
  });
});

describe('actionDePile', () => {
  it('retourne une carte cachée, sinon passe à la suivante ou au récapitulatif', () => {
    expect(actionDePile(4, 5, true)).toBe('retourner');
    expect(actionDePile(0, 5, false)).toBe('suivante');
    expect(actionDePile(4, 5, false)).toBe('voir');
  });
});

describe('tremblement des cartes secrètes', () => {
  const R = ['Commune', 'Holographique', 'Full Art', 'Alternative', 'Alternative Full Art', 'Secrète', 'Créateur'];

  it('ne fait trembler que Secrète et plus rare, Créateur plus longtemps', () => {
    expect(dureeDeTremblement('Full Art', R)).toBe(0);
    expect(dureeDeTremblement('Alternative Full Art', R)).toBe(0);
    expect(dureeDeTremblement('Secrète', R)).toBe(TREMBLEMENT);
    expect(dureeDeTremblement('Créateur', R)).toBeGreaterThan(TREMBLEMENT);
    expect(dureeDeTremblement('Secrète', ['Commune'])).toBe(0);
  });

  it('secoue de plus en plus fort, d’un côté puis de l’autre, et finit au centre', () => {
    const { entree, sortie } = secousses(10, 8);
    expect(entree[0]).toBe(0);
    expect(entree[10]).toBe(1);
    expect(sortie[0]).toBe(0);
    expect(sortie[10]).toBe(0);
    for (let k = 1; k < 9; k++) {
      expect(Math.sign(sortie[k])).toBe(-Math.sign(sortie[k + 1]));
      expect(Math.abs(sortie[k + 1])).toBeGreaterThan(Math.abs(sortie[k]));
    }
    expect(Math.max(...sortie.map(Math.abs))).toBeLessThanOrEqual(8);
  });
});

describe('révélation des cartes Créateur', () => {
  const R = ['Commune', 'Holographique', 'Full Art', 'Alternative', 'Alternative Full Art', 'Secrète', 'Créateur'];
  it('seulement pour la rareté la plus haute', () => {
    expect(revelationGrandiose('Créateur', R)).toBe(true);
    expect(revelationGrandiose('Secrète', R)).toBe(false);
    expect(revelationGrandiose('Commune', R)).toBe(false);
    expect(revelationGrandiose('Commune', ['Commune'])).toBe(false);
  });
});
