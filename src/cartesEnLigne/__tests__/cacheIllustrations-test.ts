import { fusionner, illustrationsSeules, lireCache, plusRecente } from '../cacheIllustrations';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- mock fourni par la bibliothèque
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const ill = (image: string) => ({ image, gauche: 50, haut: 25, zoom: 1 });

describe('copie des illustrations sur l’appareil', () => {
  const copie = new Map([
    ['kamp', { illustration: ill('data:image/jpeg;base64,a'), modifie: { secondes: 10, nanos: 5 } }],
    ['staddon', { illustration: ill('data:image/jpeg;base64,b'), modifie: { secondes: 10, nanos: 900 } }],
  ]);

  it('donne la date la plus récente, à la nanoseconde', () => {
    expect(plusRecente(copie)).toEqual({ secondes: 10, nanos: 900 });
    expect(plusRecente(new Map())).toBeNull();
  });

  it('ajoute et remplace les images reçues sans toucher la copie de départ', () => {
    const nouvelle = { illustration: ill('data:image/jpeg;base64,c'), modifie: { secondes: 11, nanos: 0 } };
    const fusion = fusionner(copie, [['kamp', nouvelle], ['godin', nouvelle]]);
    expect(fusion.size).toBe(3);
    expect(fusion.get('kamp')).toBe(nouvelle);
    expect(copie.get('kamp')?.modifie.secondes).toBe(10);
    expect(illustrationsSeules(fusion).get('godin')).toEqual(nouvelle.illustration);
  });

  it('relit une copie sauvegardée et ignore les entrées abîmées', () => {
    const relue = lireCache(JSON.parse(JSON.stringify({ ...Object.fromEntries(copie), abimee: { illustration: { image: 3 } } })));
    expect([...relue.keys()]).toEqual(['kamp', 'staddon']);
    expect(lireCache(null).size).toBe(0);
  });
});
