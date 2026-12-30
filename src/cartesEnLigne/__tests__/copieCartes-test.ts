import type { ModifCarte } from '../../donnees';
import { copieDatee, fusionnerModifs, lireDates, plusRecenteDate } from '../copieCartes';

const modif = (id: string, nom = id): ModifCarte => ({ id, genre: 'sort', carte: { id, nom } });
const t = (secondes: number, nanos = 0) => ({ secondes, nanos });

describe('copie datée des cartes en ligne', () => {
  it('ne sert que si chaque carte a sa date', () => {
    expect(copieDatee(null, {})).toBe(false);
    expect(copieDatee([modif('a')], {})).toBe(false);
    expect(copieDatee([modif('a')], { a: t(1) })).toBe(true);
    expect(copieDatee([modif('a')], { a: t(1), b: t(2) })).toBe(false);
    expect(copieDatee([], {})).toBe(true);
  });

  it('trouve la date la plus récente, nanosecondes comprises', () => {
    expect(plusRecenteDate({})).toBeNull();
    expect(plusRecenteDate({ a: t(5, 10), b: t(5, 900), c: t(4, 999) })).toEqual(t(5, 900));
  });

  it('ajoute et remplace les cartes relues, ou repart de zéro pour une lecture complète', () => {
    const copie = [modif('a'), modif('b')];
    const dates = { a: t(1), b: t(2) };
    const partielle = fusionnerModifs(copie, dates, [{ modif: modif('b', 'B2'), modifie: t(3) }, { modif: modif('c'), modifie: t(4) }], false);
    expect(partielle.modifs.map((m) => [m.id, (m.carte as { nom: string }).nom])).toEqual([
      ['a', 'a'],
      ['b', 'B2'],
      ['c', 'c'],
    ]);
    expect(partielle.dates).toEqual({ a: t(1), b: t(3), c: t(4) });
    const complete = fusionnerModifs(copie, dates, [{ modif: modif('c'), modifie: null }], true);
    expect(complete.modifs.map((m) => m.id)).toEqual(['c']);
    expect(complete.dates).toEqual({});
  });

  it('relit les dates gardées en ignorant les valeurs abîmées', () => {
    expect(lireDates({ a: t(1, 2), b: 'x', c: { secondes: 1 } })).toEqual({ a: t(1, 2) });
    expect(lireDates(null)).toEqual({});
  });
});
