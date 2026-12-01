import { PAQUET_SUIVANT, paquetSuivant, PREMIER_PAQUET } from '../affichageProgressif';

describe('affichage progressif', () => {
  it('ajoute un paquet à chaque image sans dépasser le total', () => {
    expect(paquetSuivant(PREMIER_PAQUET, 60)).toBe(PREMIER_PAQUET + PAQUET_SUIVANT);
    expect(paquetSuivant(57, 60)).toBe(60);
    expect(paquetSuivant(60, 60)).toBe(60);
  });

  it('atteint toute la grille en quelques images', () => {
    let n = PREMIER_PAQUET;
    let images = 0;
    while (n < 84) {
      n = paquetSuivant(n, 84);
      images++;
    }
    expect(images).toBeLessThanOrEqual(8);
  });
});
