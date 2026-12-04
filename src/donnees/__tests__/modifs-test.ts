import { avecModifs, donnees, donneesDuJeu, ModifCarte, utiliserModifs } from '..';
import { CARTES_RETIREES } from '../cartesRetirees';

const jeu = donneesDuJeu();
const kamp = jeu.personnages.find((p) => p.id === 'kamp')!;

describe('cartes modifiées en ligne', () => {
  afterEach(() => {
    utiliserModifs([]);
  });

  it('remplacent la carte de même identifiant', () => {
    const bilan = avecModifs([{ id: 'kamp', genre: 'personnage', carte: { ...kamp, vie: 7, attaque: 3 } }])!;
    expect(bilan.retenues).toEqual(['kamp']);
    expect(bilan.donnees.personnages.find((p) => p.id === 'kamp')).toMatchObject({ vie: 7, attaque: 3 });
    expect(bilan.donnees.personnages).toHaveLength(jeu.personnages.length);
  });

  it('ajoutent une nouvelle carte à la fin', () => {
    const nouvelle = {
      id: 'nouveau-prof',
      nom: 'Nouveau prof',
      vie: 4,
      attaque: 2,
      effet: null,
      raretes: ['Commune'],
      description: null,
    };
    const sort = { id: 'nouveau-sort', nom: 'Nouveau sort', categorie: 'moyenne', effet: null, type: 'bonus' };
    const bilan = avecModifs([
      { id: 'nouveau-prof', genre: 'personnage', carte: nouvelle },
      { id: 'nouveau-sort', genre: 'sort', carte: sort },
    ])!;
    expect(bilan.rejetees).toEqual([]);
    expect(bilan.donnees.personnages.at(-1)).toEqual(nouvelle);
    expect(bilan.donnees.sorts.at(-1)).toEqual(sort);
  });

  it('laissent de côté une carte invalide, avec ses erreurs, et gardent les autres', () => {
    const modifs: ModifCarte[] = [
      { id: 'kamp', genre: 'personnage', carte: { ...kamp, vie: 0 } },
      { id: 'staddon', genre: 'personnage', carte: { ...jeu.personnages.find((p) => p.id === 'staddon')!, vie: 5 } },
      { id: 'alternance', genre: 'personnage', carte: { ...kamp, id: 'alternance' } },
      { id: 'autre', genre: 'sort', carte: { id: 'pas-pareil' } },
    ];
    const bilan = avecModifs(modifs)!;
    expect(bilan.retenues).toEqual(['staddon']);
    expect(bilan.rejetees.map((r) => r.id)).toEqual(['kamp', 'alternance', 'autre']);
    expect(bilan.rejetees[0].erreurs.join(' ')).toContain('"vie"');
    expect(bilan.rejetees[1].erreurs.join(' ')).toContain('déjà utilisé');
    expect(bilan.donnees.personnages.find((p) => p.id === 'kamp')).toEqual(kamp);
  });

  it('refusent une rareté inconnue', () => {
    const bilan = avecModifs([{ id: 'kamp', genre: 'personnage', carte: { ...kamp, raretes: ['Introuvable'] } }])!;
    expect(bilan.retenues).toEqual([]);
  });

  it('sont lues par donnees() une fois utilisées, sans toucher aux données du jeu', () => {
    utiliserModifs([{ id: 'kamp', genre: 'personnage', carte: { ...kamp, nom: 'Kamp modifié' } }]);
    expect(donnees().personnages.find((p) => p.id === 'kamp')!.nom).toBe('Kamp modifié');
    expect(donneesDuJeu().personnages.find((p) => p.id === 'kamp')!.nom).toBe('Kamp');
  });
});

describe('cartes retirées du jeu', () => {
  it('ne reviennent pas par une carte modifiée en ligne', () => {
    const carte = { id: 'tuffigo', nom: 'Tuffigo', vie: 3, attaque: 2, effet: null, raretes: ['Commune'], description: null };
    const bilan = avecModifs([{ id: 'tuffigo', genre: 'personnage', carte }])!;
    expect(bilan.retenues).toEqual([]);
    expect(bilan.rejetees[0].id).toBe('tuffigo');
    expect(bilan.donnees.personnages.some((p) => p.id === 'tuffigo')).toBe(false);
  });

  it('ne sont plus dans data/cartes/', () => {
    const ids = [...donneesDuJeu().personnages, ...donneesDuJeu().sorts].map((c) => c.id);
    for (const id of CARTES_RETIREES) expect(ids).not.toContain(id);
  });
});
