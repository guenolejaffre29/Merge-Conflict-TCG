import { donnees } from '../../../donnees';
import { infosCarte, initiales, LIBELLES_CATEGORIE } from '../infosCarte';

describe('infosCarte', () => {
  it('donne la catégorie et le type des sorts', () => {
    const sort = donnees().sorts[0];
    const infos = infosCarte(sort.id);
    expect(infos?.genre).toBe('sort');
    expect(infos?.categorie).toBe(sort.categorie);
    expect(infos?.typeSort).toBe(sort.type);
    expect(infos?.etiquette).toBe(LIBELLES_CATEGORIE[sort.categorie]);
  });

  it('marque les cartes secrètes et donne les raretés de chaque carte', () => {
    expect(infosCarte('general-kamp')?.secrete).toBe(true);
    expect(infosCarte('general-kamp')?.raretes).toEqual(['Secrète']);
    expect(infosCarte('mathis')?.raretes).toEqual(['Légendaire']);
    expect(infosCarte('kamp')?.secrete).toBe(false);
    expect(infosCarte('kamp')?.raretes).toEqual(['Commune', 'Holographique', 'Full Art']);
    expect(infosCarte('le-sommier')?.raretes).toEqual(['Alternative', 'Alternative Full Art']);
    expect(infosCarte(donnees().sorts[0].id)?.raretes).toEqual(donnees().boosters.raretes_des_sorts);
  });

  it('trouve toutes les cartes du jeu', () => {
    const { personnages, sorts } = donnees();
    for (const carte of [...personnages, ...sorts]) expect(infosCarte(carte.id)).not.toBeNull();
    expect(infosCarte('inconnue')).toBeNull();
  });

  it('prend les initiales du premier et du dernier mot', () => {
    expect(initiales('Général Kamp')).toBe('GK');
    expect(initiales('Kamp')).toBe('K');
  });
});
