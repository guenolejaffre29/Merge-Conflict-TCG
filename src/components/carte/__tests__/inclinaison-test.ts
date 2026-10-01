import { inclinaison } from '../inclinaison';

describe('inclinaison', () => {
  it('vaut 0 au centre de la carte', () => {
    expect(inclinaison(100, 140, 200, 280)).toEqual({ x: 0, y: 0 });
  });

  it('va de -1 (haut gauche) à 1 (bas droite)', () => {
    expect(inclinaison(0, 0, 200, 280)).toEqual({ x: -1, y: -1 });
    expect(inclinaison(200, 280, 200, 280)).toEqual({ x: 1, y: 1 });
  });

  it('reste borné quand le doigt sort de la carte', () => {
    expect(inclinaison(-50, 400, 200, 280)).toEqual({ x: -1, y: 1 });
  });

  it('ne divise pas par zéro avant la mesure', () => {
    expect(inclinaison(10, 10, 0, 0)).toEqual({ x: 0, y: 0 });
  });
});
