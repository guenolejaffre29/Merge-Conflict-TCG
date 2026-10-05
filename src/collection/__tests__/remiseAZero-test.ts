import { lireCollection, lireCollectionSauvegardee } from '../collection';
import { lireMarquee, marquer, REMISE_A_ZERO } from '../remiseAZero';

const collection = { kamp: { Commune: 2 }, mathis: { Légendaire: 1 } };

describe('remise à zéro', () => {
  it('relit une sauvegarde marquée de la remise en cours', () => {
    const texte = JSON.stringify(marquer(collection));
    expect(lireMarquee(JSON.parse(texte), lireCollection, {})).toEqual(collection);
    expect(lireCollectionSauvegardee(JSON.parse(texte))).toEqual(collection);
  });

  it('relit vide une sauvegarde d’avant la remise à zéro', () => {
    // Ancien format : la collection seule, sans marque.
    expect(lireCollectionSauvegardee(collection)).toEqual({});
    expect(lireCollectionSauvegardee({ remise: '2026-01-01', valeur: collection })).toEqual({});
    expect(lireCollectionSauvegardee({ valeur: collection })).toEqual({});
  });

  it('ignore une sauvegarde abîmée', () => {
    expect(lireCollectionSauvegardee(null)).toEqual({});
    expect(lireCollectionSauvegardee([REMISE_A_ZERO, collection])).toEqual({});
    expect(lireCollectionSauvegardee({ remise: REMISE_A_ZERO, valeur: 'x' })).toEqual({});
  });
});
