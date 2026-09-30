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

  it('marque les cartes secrètes', () => {
    const secrete = donnees().personnages.find((p) => p.secrete);
    expect(secrete).toBeDefined();
    expect(infosCarte(secrete!.id)?.secrete).toBe(true);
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
