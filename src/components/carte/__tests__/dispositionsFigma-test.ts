import { donnees } from '../../../donnees';
import { BLOC_EFFET_MODELE, blocEffetLegendaire } from '../dispositionsFigma';

describe('blocEffetLegendaire', () => {
  it('reprend les blocs déplacés à la main dans Figma', () => {
    expect(blocEffetLegendaire('mathis').titre).toEqual({ x: 318, y: 30 });
    expect(blocEffetLegendaire('heteroouieau')).toMatchObject({ haut: 634, voileBas: false });
    expect(blocEffetLegendaire('heteroouieau').texte.x).toBe(177);
  });

  it('suit le modèle pour les autres cartes', () => {
    expect(blocEffetLegendaire('etanyahou')).toEqual(BLOC_EFFET_MODELE);
  });

  it('ne vise que des Légendaires qui existent', () => {
    const { personnages } = donnees();
    for (const id of ['mathis', 'sixteven', 'heteroouieau']) {
      expect(personnages.find((p) => p.id === id)?.raretes).toContain('Légendaire');
    }
  });
});
