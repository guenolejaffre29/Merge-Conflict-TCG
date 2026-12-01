import { illustrationDe, LARGEUR_MAX_MINIATURE, miniatureSuffit } from '../illustrations';
import {
  ILLUSTRATIONS_COMMUNE,
  ILLUSTRATIONS_COMMUNE_MINI,
  ILLUSTRATIONS_FULL_ART,
  ILLUSTRATIONS_FULL_ART_MINI,
} from '../illustrationsFigma';

describe('miniatures des illustrations', () => {
  it('chaque illustration a sa miniature', () => {
    expect(Object.keys(ILLUSTRATIONS_COMMUNE_MINI).sort()).toEqual(Object.keys(ILLUSTRATIONS_COMMUNE).sort());
    expect(Object.keys(ILLUSTRATIONS_FULL_ART_MINI).sort()).toEqual(Object.keys(ILLUSTRATIONS_FULL_ART).sort());
  });

  it("prend la miniature tant que la carte ne dépasse pas sa largeur en pixels d'écran", () => {
    expect(miniatureSuffit(110, 3)).toBe(true);
    expect(miniatureSuffit(LARGEUR_MAX_MINIATURE, 1)).toBe(true);
    expect(miniatureSuffit(350, 3)).toBe(false);
  });

  it("donne l'image entière sans largeur, ou pour une grande carte", () => {
    const id = Object.keys(ILLUSTRATIONS_COMMUNE)[0];
    expect(illustrationDe(id, 'Commune')).toBe(ILLUSTRATIONS_COMMUNE[id]);
    expect(illustrationDe(id, 'Commune', 10_000)).toBe(ILLUSTRATIONS_COMMUNE[id]);
    expect(illustrationDe(id, 'Commune', 40)).toBe(ILLUSTRATIONS_COMMUNE_MINI[id]);
  });

  it('suit la forme de la rareté (cadre ou pleine)', () => {
    const id = Object.keys(ILLUSTRATIONS_FULL_ART)[0];
    expect(illustrationDe(id, 'Full Art', 40)).toBe(ILLUSTRATIONS_FULL_ART_MINI[id]);
    expect(illustrationDe(id, 'Rareté inconnue', 40)).toBeNull();
  });
});
