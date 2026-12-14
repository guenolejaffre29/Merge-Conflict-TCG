import { grilleDeCartes } from '../grilleCartes';

describe('grilleDeCartes', () => {
  it('met 3 cartes par ligne sur tout téléphone, et elles tiennent', () => {
    for (const largeur of [240, 288, 327.27, 328, 343.5, 358, 380, 500, 520]) {
      const { parLigne, ecart, largeurCarte } = grilleDeCartes(largeur);
      expect(parLigne).toBe(3);
      expect(3 * largeurCarte + 2 * ecart).toBeLessThan(largeur);
    }
  });

  it('passe à 4 puis 5 cartes sur les écrans plus larges', () => {
    expect(grilleDeCartes(600).parLigne).toBe(4);
    expect(grilleDeCartes(860).parLigne).toBe(5);
    const { parLigne, ecart, largeurCarte } = grilleDeCartes(860);
    expect(parLigne * largeurCarte + (parLigne - 1) * ecart).toBeLessThanOrEqual(860);
  });
});
