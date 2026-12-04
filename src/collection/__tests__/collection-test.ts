import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  ajouterCartes,
  COLLECTION_VIDE,
  compterVersions,
  lignesParRarete,
  lireCollection,
  nombreExemplaires,
  plusHauteRarete,
  retirerCarte,
} from '../collection';
import { chargerCollection, CLE_COLLECTION, sauvegarderCollection } from '../stockage';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- mock fourni par la bibliothèque
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const booster = [
  { carte: { id: 'kamp' }, rarete: 'Commune' },
  { carte: { id: 'kamp' }, rarete: 'Commune' },
  { carte: { id: 'kamp' }, rarete: 'Holographique' },
  { carte: { id: 'staddon' }, rarete: 'Commune' },
  { carte: { id: 'general-kamp' }, rarete: 'Secrète' },
];

describe('ajouterCartes', () => {
  it('compte les exemplaires par carte et par rareté', () => {
    const collection = ajouterCartes(COLLECTION_VIDE, booster);
    expect(collection).toEqual({
      kamp: { Commune: 2, Holographique: 1 },
      staddon: { Commune: 1 },
      'general-kamp': { Secrète: 1 },
    });
    expect(nombreExemplaires(collection, 'kamp')).toBe(3);
    expect(nombreExemplaires(collection, 'inconnue')).toBe(0);
  });

  it('ne modifie pas la collection reçue', () => {
    const avant = ajouterCartes(COLLECTION_VIDE, booster.slice(0, 1));
    const copie = JSON.parse(JSON.stringify(avant));
    ajouterCartes(avant, booster);
    expect(avant).toEqual(copie);
  });
});

describe('lignesParRarete', () => {
  it('groupe de la plus rare à la plus commune, en gardant l’ordre des cartes', () => {
    const collection = ajouterCartes(COLLECTION_VIDE, booster);
    const sections = lignesParRarete(
      collection,
      ['Commune', 'Holographique', 'Full Art', 'Secrète'],
      ['staddon', 'kamp', 'general-kamp'],
    );
    expect(sections.map((s) => s.rarete)).toEqual(['Secrète', 'Holographique', 'Commune']);
    expect(sections[2].lignes).toEqual([
      { idCarte: 'staddon', rarete: 'Commune', exemplaires: 1 },
      { idCarte: 'kamp', rarete: 'Commune', exemplaires: 2 },
    ]);
  });
});

describe('lireCollection', () => {
  it('ignore ce qui n’a pas la bonne forme', () => {
    expect(lireCollection(null)).toEqual({});
    expect(lireCollection([1, 2])).toEqual({});
    expect(lireCollection({ kamp: { Commune: 2, Holo: -1, Full: 'x', Alt: 1.5 }, vide: {}, faux: 3 })).toEqual({
      kamp: { Commune: 2 },
    });
  });

  it('relit les anciens noms Secrète + et Légendaire comme Créateur', () => {
    expect(lireCollection({ mathis: { 'Secrète +': 1, Légendaire: 4, Créateur: 2 } })).toEqual({ mathis: { Créateur: 7 } });
  });
});

describe('stockage', () => {
  beforeEach(() => AsyncStorage.clear());

  it('retrouve la collection après une sauvegarde', async () => {
    const collection = ajouterCartes(COLLECTION_VIDE, booster);
    await sauvegarderCollection(collection);
    expect(await chargerCollection()).toEqual(collection);
  });

  it('renvoie une collection vide sans sauvegarde ou si elle est abîmée', async () => {
    expect(await chargerCollection()).toEqual({});
    await AsyncStorage.setItem(CLE_COLLECTION, '{pas du json');
    expect(await chargerCollection()).toEqual({});
  });

  it('part d’une collection vide après la remise à zéro', async () => {
    const collection = ajouterCartes(COLLECTION_VIDE, booster);
    await AsyncStorage.setItem('merge-conflict/collection/v1', JSON.stringify(collection));
    expect(await chargerCollection()).toEqual({});
    await AsyncStorage.setItem(CLE_COLLECTION, JSON.stringify(collection));
    expect(await chargerCollection()).toEqual({});
  });
});

describe('plusHauteRarete', () => {
  const ordre = ['Commune', 'Holographique', 'Full Art'];

  it('renvoie la rareté la plus rare possédée', () => {
    expect(plusHauteRarete({ kamp: { Commune: 2, 'Full Art': 1, Holographique: 1 } }, 'kamp', ordre)).toBe('Full Art');
  });

  it('ignore les raretés à zéro et les cartes absentes', () => {
    expect(plusHauteRarete({ kamp: { Commune: 1, 'Full Art': 0 } }, 'kamp', ordre)).toBe('Commune');
    expect(plusHauteRarete({}, 'kamp', ordre)).toBeNull();
  });
});

describe('retirerCarte', () => {
  const collection = ajouterCartes(COLLECTION_VIDE, booster);

  it('retire un exemplaire sans modifier la collection reçue', () => {
    expect(retirerCarte(collection, 'kamp', 'Commune')).toEqual({ ...collection, kamp: { Commune: 1, Holographique: 1 } });
    expect(collection.kamp).toEqual({ Commune: 2, Holographique: 1 });
  });

  it('efface la rareté puis la carte quand il n’en reste plus', () => {
    expect(retirerCarte(collection, 'kamp', 'Holographique')?.kamp).toEqual({ Commune: 2 });
    expect(retirerCarte(collection, 'staddon', 'Commune')).not.toHaveProperty('staddon');
  });

  it('refuse une carte que le joueur n’a pas dans cette rareté', () => {
    expect(retirerCarte(collection, 'kamp', 'Secrète')).toBeNull();
    expect(retirerCarte(collection, 'inconnue', 'Commune')).toBeNull();
  });
});

describe('compterVersions', () => {
  it('compte chaque carte dans chaque rareté où elle existe', () => {
    const raretes: Record<string, string[]> = { kamp: ['Commune', 'Holographique', 'Full Art'], staddon: ['Commune'] };
    const collection = { kamp: { Commune: 3, Alternative: 1 }, staddon: { Commune: 1 } };
    expect(compterVersions(collection, ['kamp', 'staddon'], (id) => raretes[id])).toEqual({ possedees: 2, total: 4 });
    expect(compterVersions({}, ['kamp'], (id) => raretes[id])).toEqual({ possedees: 0, total: 3 });
  });
});

describe('cartes retirées du jeu', () => {
  it('sont ignorées à la relecture et jamais ajoutées', () => {
    const lue = lireCollection({ kamp: { Commune: 2 }, tuffigo: { 'Full Art': 1 }, reda: { Secrète: 1 } });
    expect(lue).toEqual({ kamp: { Commune: 2 } });
    expect(ajouterCartes(COLLECTION_VIDE, [{ carte: { id: 'samuel' }, rarete: 'Secrète' }])).toEqual({});
  });
});
