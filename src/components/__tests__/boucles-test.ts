import { Easing } from 'react-native';

import { balayage, vaEtVient } from '../boucles';

describe('boucles décoratives du web', () => {
  it('va-et-vient : même courbe que Easing.inOut(Easing.sin), aller puis retour', () => {
    const courbe = Easing.inOut(Easing.sin);
    for (const x of [0, 0.1, 0.25, 0.5, 0.8, 1]) {
      expect(vaEtVient(x * 3200, 3200)).toBeCloseTo(courbe(x), 5);
      expect(vaEtVient((1 + x) * 3200, 3200)).toBeCloseTo(1 - courbe(x), 5);
    }
  });

  it('balayage : même courbe que Easing.inOut(Easing.quad), pause à 1, puis recommence', () => {
    const courbe = Easing.inOut(Easing.quad);
    for (const x of [0, 0.2, 0.5, 0.9]) expect(balayage(x * 2200, 2200, 1400)).toBeCloseTo(courbe(x), 5);
    expect(balayage(2200 + 700, 2200, 1400)).toBe(1);
    expect(balayage(3600, 2200, 1400)).toBe(0);
  });
});
