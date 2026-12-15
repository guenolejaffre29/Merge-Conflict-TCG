import { IMAGE_DU_JEU, deplacer, estImageDuJeu, lireIllustration, poidsEnKo, tailleAEnregistrer, versDocument, zoomer } from '../illustrations';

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
      gauche: 50,
      haut: 0,
      zoom: 1,
    });
    expect(lireIllustration({ image: 'data:image/jpeg;base64,AAAA' })).toMatchObject({ haut: 25 });
    expect(lireIllustration({ image: 'http://ailleurs.fr/image.png', haut: 0 })).toBeNull();
    expect(lireIllustration(null)).toBeNull();
  });

  it('gardent tout leur cadrage dans l’image, et `haut` en entier pour Firestore', () => {
    const ill = { image: 'data:image/jpeg;base64,AAAA', gauche: 12.34, haut: 66.66, zoom: 1.456 };
    const document = versDocument(ill);
    expect(document).toEqual({ image: 'data:image/jpeg;cadrage=12.3_66.7_1.46;base64,AAAA', haut: 67 });
    expect(lireIllustration(document)).toEqual({ image: 'data:image/jpeg;base64,AAAA', gauche: 12.3, haut: 66.7, zoom: 1.46 });
    // Réenregistrer ne double pas le paramètre.
    expect(versDocument({ ...ill, image: document.image }).image).toBe(document.image);
  });

  it('peuvent ne garder que le cadrage d’une image du jeu', () => {
    const document = versDocument({ image: IMAGE_DU_JEU, gauche: 40, haut: 60, zoom: 1.5 });
    expect(document.image).toBe('data:image/x-jeu;cadrage=40_60_1.5;base64,');
    const relue = lireIllustration(document)!;
    expect(estImageDuJeu(relue)).toBe(true);
    expect(relue).toMatchObject({ gauche: 40, haut: 60, zoom: 1.5 });
  });

  it('se déplacent comme on tire l’image, sans sortir de leurs bornes', () => {
    // Image carrée dans une place de 300 × 150 : 150 px dépassent en hauteur, rien en largeur.
    const m = { largeur: 300, hauteur: 150, largeurImage: 600, hauteurImage: 600 };
    const c = { gauche: 50, haut: 50, zoom: 1 };
    expect(deplacer(c, 30, 15, m)).toEqual({ gauche: 50, haut: 40, zoom: 1 });
    expect(deplacer(c, 0, -1000, m)).toMatchObject({ haut: 100 });
    // Zoom ×2 : 300 px dépassent en largeur, 450 en hauteur.
    expect(deplacer({ ...c, zoom: 2 }, 30, 45, m)).toEqual({ gauche: 40, haut: 40, zoom: 2 });
    expect(deplacer(c, 10, 10, { ...m, largeurImage: 0 })).toEqual(c);
  });

  it('zooment entre ×1 et ×4', () => {
    expect(zoomer({ gauche: 50, haut: 25, zoom: 1 }, 0.5).zoom).toBe(1);
    expect(zoomer({ gauche: 50, haut: 25, zoom: 3 }, 2).zoom).toBe(4);
    expect(zoomer({ gauche: 50, haut: 25, zoom: 1.2 }, 1.1).zoom).toBe(1.32);
  });

  it('donnent leur poids', () => {
    expect(poidsEnKo('data:image/jpeg;base64,' + 'A'.repeat(4096))).toBe(3);
  });
});
