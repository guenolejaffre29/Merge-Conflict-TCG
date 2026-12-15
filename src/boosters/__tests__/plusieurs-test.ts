import { compterParRarete, nouvellesDuLot, regrouperCartes } from '../plusieurs';

const RARETES = ['Commune', 'Holographique', 'Full Art', 'Alternative', 'Alternative Full Art', 'Secrète', 'Créateur'];
const t = (id: string, rarete: string) => ({ carte: { id }, rarete });

describe('nouvellesDuLot', () => {
  it('compte une carte nouvelle une seule fois sur tout le lot', () => {
    const lot = [
      [t('a', 'Commune'), t('b', 'Commune')],
      [t('a', 'Commune'), t('a', 'Full Art')],
    ];
    expect(nouvellesDuLot(lot, { b: { Commune: 1 } })).toEqual([
      [true, false],
      [false, true],
    ]);
  });
});

describe('regrouperCartes', () => {
  it('regroupe par carte et rareté, de la plus rare à la plus commune', () => {
    const groupes = regrouperCartes(
      [
        { ...t('a', 'Commune'), nouvelle: false },
        { ...t('b', 'Secrète'), nouvelle: true },
        { ...t('a', 'Commune'), nouvelle: true },
        { ...t('c', 'Commune'), nouvelle: false },
        { ...t('a', 'Holographique'), nouvelle: false },
      ],
      RARETES,
    );
    expect(groupes).toEqual([
      { carte: { id: 'b' }, rarete: 'Secrète', nombre: 1, nouvelle: true },
      { carte: { id: 'a' }, rarete: 'Holographique', nombre: 1, nouvelle: false },
      { carte: { id: 'a' }, rarete: 'Commune', nombre: 2, nouvelle: true },
      { carte: { id: 'c' }, rarete: 'Commune', nombre: 1, nouvelle: false },
    ]);
  });
});

describe('compterParRarete', () => {
  it('compte les cartes par rareté, la plus rare en premier', () => {
    expect(compterParRarete([t('a', 'Commune'), t('b', 'Full Art'), t('c', 'Commune')], RARETES)).toEqual([
      { rarete: 'Full Art', nombre: 1 },
      { rarete: 'Commune', nombre: 2 },
    ]);
  });
});
