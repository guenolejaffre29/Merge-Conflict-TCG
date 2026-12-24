import { ajouterCartes, COLLECTION_VIDE } from '../../collection/collection';
import { clesPossedees, defiASignaler, lireVus, nonVus, RIEN_DE_VU } from '../notifications';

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
    expect(lireVus({ cartes: ['a/Commune', 3], succes: 'x' })).toEqual({ cartes: ['a/Commune'], succes: null, defi: null });
    expect(lireVus(null)).toEqual(RIEN_DE_VU);
  });
});

describe('pastille du défi du jour', () => {
  it('ne s’allume pas quand le combat est en rodage', () => {
    expect(defiASignaler(true, false, null, '2026-12-24')).toBe(false);
  });

  it('s’éteint une fois l’onglet ouvert dans la journée, revient le lendemain', () => {
    expect(defiASignaler(false, false, null, '2026-12-24')).toBe(true);
    expect(defiASignaler(false, false, '2026-12-24', '2026-12-24')).toBe(false);
    expect(defiASignaler(false, false, '2026-12-24', '2026-12-25')).toBe(true);
  });

  it('s’éteint quand le défi est gagné', () => {
    expect(defiASignaler(false, true, null, '2026-12-24')).toBe(false);
  });

  it('relit le jour vu', () => {
    expect(lireVus({ cartes: [], succes: [], defi: '2026-12-24' }).defi).toBe('2026-12-24');
  });
});
