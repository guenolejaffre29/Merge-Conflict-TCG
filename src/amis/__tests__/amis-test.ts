import { PROFIL_VIDE } from '../../profil/profil';
import { construireProfilPublic, genererCode, lireProfilPublic, nomJoueur, normaliserCode } from '../amis';

describe('code ami', () => {
  it('a 6 caractères faciles à dicter', () => {
    let n = 0;
    const code = genererCode(() => (n++ % 10) / 10);
    expect(code).toHaveLength(6);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });

  it('accepte un code tapé en minuscules, avec espaces ou tiret', () => {
    expect(normaliserCode(' abc-d23 ')).toBe('ABCD23');
    expect(normaliserCode('ABC')).toBeNull();
    expect(normaliserCode('ABCDE0')).toBeNull();
  });
});

describe('profil public', () => {
  const collection = { kamp: { Commune: 1 } };

  it('ne montre que les cartes encore possédées et la photo Google si elle est choisie', () => {
    const profil = {
      pseudo: ' Mity ',
      avatar: { type: 'google' as const },
      vitrine: [
        { idCarte: 'kamp', rarete: 'Commune' },
        { idCarte: 'staddon', rarete: 'Commune' },
      ],
    };
    const publicMity = construireProfilPublic({
      profil,
      collection,
      code: 'ABCDEF',
      photoGoogle: 'https://photo',
      cartesDifferentes: 1,
      exemplaires: 1,
    });
    expect(publicMity).toMatchObject({
      pseudo: 'Mity',
      photo: 'https://photo',
      vitrine: [{ idCarte: 'kamp', rarete: 'Commune' }],
      victoires: 0,
    });
    expect(lireProfilPublic({ ...publicMity, victoires: 12, meilleureSerie: 4, succes: ['admis', 3] })).toMatchObject({
      victoires: 12,
      meilleureSerie: 4,
      succes: ['admis'],
    });
    const sansPhoto = construireProfilPublic({ profil: PROFIL_VIDE, collection, code: 'ABCDEF', photoGoogle: 'https://photo', cartesDifferentes: 0, exemplaires: 0 });
    expect(sansPhoto.photo).toBeNull();
  });

  it('un prof choisi comme avatar mais plus possédé redevient l’initiale', () => {
    const profil = { ...PROFIL_VIDE, avatar: { type: 'carte' as const, idCarte: 'staddon' } };
    const p = construireProfilPublic({ profil, collection, code: 'ABCDEF', photoGoogle: null, cartesDifferentes: 0, exemplaires: 0 });
    expect(p.avatar).toEqual({ type: 'initiale' });
  });

  it('relit un profil public en ignorant ce qui est mal formé', () => {
    expect(lireProfilPublic(null)).toBeNull();
    expect(lireProfilPublic({ pseudo: 'x' })).toBeNull();
    expect(
      lireProfilPublic({ code: 'ABCDEF', pseudo: 3, photo: 'http://pas-sur', vitrine: [{ idCarte: 'kamp' }], exemplaires: -2, avatar: { type: 'carte', idCarte: 'kamp' } }),
    ).toEqual({
      pseudo: '',
      code: 'ABCDEF',
      avatar: { type: 'carte', idCarte: 'kamp' },
      photo: null,
      vitrine: [],
      cartesDifferentes: 0,
      exemplaires: 0,
      victoires: 0,
      meilleureSerie: 0,
      succes: [],
    });
  });

  it('nomme un joueur sans pseudo par son code', () => {
    expect(nomJoueur(lireProfilPublic({ code: 'ABCDEF' }))).toBe('Joueur ABCDEF');
  });
});
