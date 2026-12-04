import { donnees } from '../../../donnees';
import { infosCarte, initiales, LIBELLES_CATEGORIE, texteNumero } from '../infosCarte';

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
    expect(infosCarte('mathis')?.raretes).toEqual(['Créateur']);
    expect(infosCarte('kamp')?.secrete).toBe(false);
    expect(infosCarte('kamp')?.raretes).toEqual(['Commune', 'Holographique', 'Full Art']);
    expect(infosCarte('maire-de-scrumcity')?.raretes).toEqual(['Alternative', 'Alternative Full Art']);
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

describe('numéros des cartes', () => {
  it('numérote les cartes du jeu (le Figma garde les 8 cartes retirées le 2026-12-04)', () => {
    const n = (id: string, rarete: string) => texteNumero(infosCarte(id)!, rarete);
    expect(n('kamp', 'Commune')).toBe('1/32');
    expect(n('kamp', 'Full Art')).toBe('1/32');
    expect(n('naert', 'Holographique')).toBe('8/32');
    expect(n('roussas', 'Full Art')).toBe('24/32');
    expect(n('maire-de-scrumcity', 'Alternative')).toBe('25/32');
    expect(n('pham-a-chypre', 'Alternative Full Art')).toBe('32/32');
    expect(n('general-kamp', 'Secrète')).toBe('33/32');
    expect(n('le-hockeyeur', 'Secrète')).toBe('39/32');
    expect(n('mathis', 'Créateur')).toBe('0/32');
    expect(n('heteroouieau', 'Créateur')).toBe('-3/32');
    expect(n(donnees().sorts[0].id, 'Holographique')).toBe('S1/33');
  });
});
