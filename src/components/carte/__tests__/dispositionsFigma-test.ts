import { donnees } from '../../../donnees';
import { dispositionEffet } from '../dispositionsFigma';

describe('dispositionEffet', () => {
  it('donne la disposition des légendaires déplacées dans Figma', () => {
    expect(dispositionEffet('heteroouieau', 'Légendaire')?.titreACote).toBeDefined();
    expect(dispositionEffet('mathis', 'Légendaire')?.titreADroite).toBe(29);
  });

  it("ne change rien aux autres cartes ni aux autres raretés", () => {
    expect(dispositionEffet('etanyahou', 'Légendaire')).toBeNull();
    expect(dispositionEffet('mathis', 'Commune')).toBeNull();
  });

  it('ne vise que des cartes qui existent dans cette rareté', () => {
    const { personnages } = donnees();
    for (const [id, rarete] of [
      ['mathis', 'Légendaire'],
      ['sixteven', 'Légendaire'],
      ['heteroouieau', 'Légendaire'],
    ]) {
      expect(personnages.find((p) => p.id === id)?.raretes).toContain(rarete);
    }
  });
});
