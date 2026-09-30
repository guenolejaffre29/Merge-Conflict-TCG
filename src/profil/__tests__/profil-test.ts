import AsyncStorage from '@react-native-async-storage/async-storage';

import { ajouterCartes, COLLECTION_VIDE } from '../../collection/collection';
import {
  avatarVisible,
  basculerVitrine,
  changerPseudo,
  choisirAvatar,
  lireProfil,
  LONGUEUR_MAX_PSEUDO,
  PROFIL_VIDE,
  statistiques,
  TAILLE_VITRINE,
  vitrineVisible,
} from '../profil';
import { chargerProfil, CLE_PROFIL, sauvegarderProfil } from '../stockage';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- mock fourni par la bibliothèque
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const raretes = ['Commune', 'Holographique', 'Secrète'];
const collection = ajouterCartes(COLLECTION_VIDE, [
  { carte: { id: 'kamp' }, rarete: 'Commune' },
  { carte: { id: 'kamp' }, rarete: 'Commune' },
  { carte: { id: 'kamp' }, rarete: 'Holographique' },
  { carte: { id: 'ru' }, rarete: 'Commune' },
  { carte: { id: 'retiree' }, rarete: 'Secrète' },
]);

describe('pseudo', () => {
  it('coupe les pseudos trop longs', () => {
    expect(changerPseudo(PROFIL_VIDE, 'x'.repeat(50)).pseudo).toHaveLength(LONGUEUR_MAX_PSEUDO);
    expect(changerPseudo(PROFIL_VIDE, 'Mity').pseudo).toBe('Mity');
  });
});

describe('vitrine', () => {
  it('ajoute puis retire une carte', () => {
    const avec = basculerVitrine(PROFIL_VIDE, {
      idCarte: 'kamp',
      rarete: 'Holographique',
    });
    expect(avec.vitrine).toEqual([{ idCarte: 'kamp', rarete: 'Holographique' }]);
    expect(basculerVitrine(avec, { idCarte: 'kamp', rarete: 'Holographique' }).vitrine).toEqual([]);
  });

  it('refuse une carte de plus quand la vitrine est pleine', () => {
    let profil = PROFIL_VIDE;
    for (let i = 0; i < TAILLE_VITRINE + 2; i++)
      profil = basculerVitrine(profil, { idCarte: `c${i}`, rarete: 'Commune' });
    expect(profil.vitrine).toHaveLength(TAILLE_VITRINE);
  });

  it('cache les cartes qui ne sont plus dans la collection', () => {
    const profil = {
      ...PROFIL_VIDE,
      vitrine: [
        { idCarte: 'kamp', rarete: 'Commune' },
        { idCarte: 'ru', rarete: 'Secrète' },
      ],
    };
    expect(vitrineVisible(profil, collection)).toEqual([{ idCarte: 'kamp', rarete: 'Commune' }]);
  });
});

describe('statistiques', () => {
  it('compte les cartes et les exemplaires, de la plus rare à la plus commune', () => {
    expect(statistiques(collection, raretes, ['kamp', 'ru', 'staddon'])).toEqual({
      cartesDifferentes: 2,
      cartesExistantes: 3,
      exemplaires: 4,
      parRarete: [
        { rarete: 'Holographique', exemplaires: 1 },
        { rarete: 'Commune', exemplaires: 3 },
      ],
    });
  });
});

describe('sauvegarde', () => {
  beforeEach(() => AsyncStorage.clear());

  it('retrouve le profil et ignore ce qui est abîmé', async () => {
    const profil = basculerVitrine(changerPseudo(PROFIL_VIDE, 'Mity'), {
      idCarte: 'kamp',
      rarete: 'Commune',
    });
    await sauvegarderProfil(profil);
    expect(await chargerProfil()).toEqual(profil);
    await AsyncStorage.setItem(CLE_PROFIL, '{abîmé');
    expect(await chargerProfil()).toEqual(PROFIL_VIDE);
    expect(
      lireProfil({
        pseudo: 3,
        vitrine: [{ idCarte: 'kamp' }, 'x', { idCarte: 'ru', rarete: 'Commune' }],
      }),
    ).toEqual({
      pseudo: '',
      vitrine: [{ idCarte: 'ru', rarete: 'Commune' }],
      avatar: { type: 'initiale' },
    });
  });
});

describe('avatar', () => {
  it('garde un prof possédé, revient à l’initiale sinon', () => {
    const profil = choisirAvatar(PROFIL_VIDE, { type: 'carte', idCarte: 'kamp' });
    expect(avatarVisible(profil, { kamp: { Commune: 1 } })).toEqual({ type: 'carte', idCarte: 'kamp' });
    expect(avatarVisible(profil, {})).toEqual({ type: 'initiale' });
  });

  it('relit l’avatar sauvegardé', () => {
    expect(lireProfil({ avatar: { type: 'google' } }).avatar).toEqual({ type: 'google' });
    expect(lireProfil({ avatar: { type: 'carte' } }).avatar).toEqual({ type: 'initiale' });
  });
});
