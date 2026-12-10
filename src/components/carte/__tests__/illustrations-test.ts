import { illustrationDe, LARGEUR_MAX_MINIATURE, miniatureSuffit } from '../illustrations';
import {
  ILLUSTRATIONS_COMMUNE,
  ILLUSTRATIONS_COMMUNE_FLOU,
  ILLUSTRATIONS_COMMUNE_MINI,
  ILLUSTRATIONS_FULL_ART,
  ILLUSTRATIONS_FULL_ART_FLOU,
  ILLUSTRATIONS_FULL_ART_MINI,
} from '../illustrationsFigma';

describe('miniatures des illustrations', () => {
  it('chaque illustration a sa miniature', () => {
    expect(Object.keys(ILLUSTRATIONS_COMMUNE_MINI).sort()).toEqual(Object.keys(ILLUSTRATIONS_COMMUNE).sort());
    expect(Object.keys(ILLUSTRATIONS_FULL_ART_MINI).sort()).toEqual(Object.keys(ILLUSTRATIONS_FULL_ART).sort());
    expect(Object.keys(ILLUSTRATIONS_COMMUNE_FLOU).sort()).toEqual(Object.keys(ILLUSTRATIONS_COMMUNE).sort());
    expect(Object.keys(ILLUSTRATIONS_FULL_ART_FLOU).sort()).toEqual(Object.keys(ILLUSTRATIONS_FULL_ART).sort());
  });

  it('prend la version minuscule pour une carte floutée, quelle que soit sa taille', () => {
    const commune = Object.keys(ILLUSTRATIONS_COMMUNE)[0];
    const plein = Object.keys(ILLUSTRATIONS_FULL_ART)[0];
    expect(illustrationDe(commune, 'Commune', 10_000, true)).toBe(ILLUSTRATIONS_COMMUNE_FLOU[commune]);
    expect(illustrationDe(plein, 'Full Art', 40, true)).toBe(ILLUSTRATIONS_FULL_ART_FLOU[plein]);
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
