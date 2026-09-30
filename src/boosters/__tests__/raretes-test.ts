import boosters from '../../../data/boosters.json';

describe('data/boosters.json', () => {
  it('a des chances de rareté qui totalisent 100 %', () => {
    const total = boosters.raretes.reduce((somme, rarete) => somme + rarete.chance, 0);
    expect(total).toBeCloseTo(100);
  });

  it('a des chances de dernière carte qui totalisent 100 %', () => {
    const total = boosters.raretes.reduce((somme, rarete) => somme + rarete.chance_derniere_carte, 0);
    expect(total).toBeCloseTo(100);
  });
});
