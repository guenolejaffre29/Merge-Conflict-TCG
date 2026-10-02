import { lireIllustration, poidsEnKo, tailleAEnregistrer } from '../illustrations';

describe('illustrations en ligne', () => {
  it('réduisent une photo pour couvrir une carte Full Art, sans l’agrandir', () => {
    expect(tailleAEnregistrer(3000, 4000)).toEqual({ width: 567, height: 756 });
    expect(tailleAEnregistrer(4000, 3000)).toEqual({ width: 1008, height: 756 });
    expect(tailleAEnregistrer(1080, 1512)).toEqual({ width: 540, height: 756 });
    expect(tailleAEnregistrer(500, 600)).toBeNull();
    expect(tailleAEnregistrer(0, 0)).toBeNull();
  });

  it('ne dépassent pas 1200 de côté, même pour un panorama', () => {
    expect(tailleAEnregistrer(8000, 1000)).toEqual({ width: 1200, height: 150 });
  });

  it('se relisent depuis Firestore', () => {
    expect(lireIllustration({ image: 'data:image/jpeg;base64,AAAA', haut: 0 })).toEqual({
      image: 'data:image/jpeg;base64,AAAA',
      haut: 0,
    });
    expect(lireIllustration({ image: 'data:image/jpeg;base64,AAAA' })).toMatchObject({ haut: 25 });
    expect(lireIllustration({ image: 'http://ailleurs.fr/image.png', haut: 0 })).toBeNull();
    expect(lireIllustration(null)).toBeNull();
  });

  it('donnent leur poids', () => {
    expect(poidsEnKo('data:image/jpeg;base64,' + 'A'.repeat(4096))).toBe(3);
  });
});
