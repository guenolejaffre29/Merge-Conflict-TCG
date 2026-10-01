import { ajouterCartes, COLLECTION_VIDE } from '../../collection/collection';
import { clesPossedees, lireVus, nonVus, RIEN_DE_VU } from '../notifications';

const collection = ajouterCartes(COLLECTION_VIDE, [
  { carte: { id: 'kamp' }, rarete: 'Commune' },
  { carte: { id: 'kamp' }, rarete: 'Commune' },
  { carte: { id: 'kamp' }, rarete: 'Holographique' },
  { carte: { id: 'ru' }, rarete: 'Commune' },
]);

describe('nouvelles cartes', () => {
  it('donne une clé par carte et par rareté possédées', () => {
    expect(clesPossedees(collection).sort()).toEqual(['kamp/Commune', 'kamp/Holographique', 'ru/Commune']);
  });

  it('ne garde que ce qui n’a pas été vu', () => {
    expect(nonVus(clesPossedees(collection), ['kamp/Commune'])).toEqual(['kamp/Holographique', 'ru/Commune']);
  });

  it('considère tout comme vu quand rien n’est sauvegardé', () => {
    expect(nonVus(clesPossedees(collection), null)).toEqual([]);
  });
});

describe('lireVus', () => {
  it('relit une sauvegarde et oublie ce qui est abîmé', () => {
    expect(lireVus({ cartes: ['a/Commune', 3], succes: 'x' })).toEqual({ cartes: ['a/Commune'], succes: null });
    expect(lireVus(null)).toEqual(RIEN_DE_VU);
  });
});
