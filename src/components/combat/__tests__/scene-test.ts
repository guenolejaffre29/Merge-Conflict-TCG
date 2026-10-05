import { Action, jouer, Partie } from '../../../combat/partie';
import { construirePlateau } from '../../../combat/plateauDeTest';
import type { Personnage, Regles, Sort } from '../../../donnees';
import { avertissementDEffet, cleMoyenneDe, evenementsVisuels, retourDAction, variationDe } from '../scene';

const regles: Regles = {
  moyenne_depart: 20,
  places_salle_de_classe: 3,
  places_salle_des_profs: 5,
  actions_par_tour: 3,
  main_depart: 5,
  pioche_debut_tour: 1,
  taille_deck: 20,
  exemplaires_max_par_carte: 2,
  premier_joueur: 'hasard',
  partie_essai: { vie: 3, attaque: 2 },
};

const personnage = (id: string, vie: number, attaque: number): Personnage => ({
  id,
  nom: id,
  vie,
  attaque,
  effet: null,
  raretes: ['Commune'],
  description: null,
});

const catalogue = { personnages: [personnage('fort', 4, 3), personnage('faible', 2, 1)], sorts: [] };

function scene(partie: Partie, action: Action) {
  const resultat = jouer(partie, action);
  if (!resultat.ok) throw new Error(resultat.erreur);
  return evenementsVisuels(partie, resultat.partie, action);
}

describe('scène d’une action', () => {
  it('montre l’attaquant et les dégâts d’une carte blessée', () => {
    // Uids : fort-0 (soi), fort-1 et faible-2 (adverse).
    const partie = construirePlateau(catalogue, regles, { classe: ['fort'] }, { classe: ['fort', 'faible'] });
    const s = scene(partie, { type: 'attaquer', carte: 'fort-0', cible: 'fort-1' });
    expect(s.attaquant).toEqual({ uid: 'fort-0', joueur: 0 });
    expect(s.variations).toEqual([{ cle: 'fort-1', joueur: 1, valeur: -3 }]);
    expect(s.morts).toEqual([]);
  });

  it('garde la carte licenciée et sa place, avec les dégâts reçus', () => {
    const partie = construirePlateau(
      catalogue,
      regles,
      { classe: ['fort'] },
      { classe: [null, 'faible'], profs: ['fort'] },
    );
    const s = scene(partie, { type: 'attaquer', carte: 'fort-0', cible: 'faible-2' });
    expect(variationDe(s, 'faible-2')).toBe(-3);
    expect(s.morts).toHaveLength(1);
    expect(s.morts[0]).toMatchObject({ joueur: 1, zone: 'classe', place: 1 });
    // La vie affichée ne descend pas sous zéro.
    expect(s.morts[0].carte).toMatchObject({ uid: 'faible-2', vie: 0 });
    // Le remplaçant venu de la salle des profs n'a rien perdu.
    expect(variationDe(s, 'fort-1')).toBe(0);
  });

  it('suit la carte piochée jusqu’à la main', () => {
    const partie = construirePlateau(catalogue, regles, { classe: ['fort'], pioche: ['faible'] });
    const s = scene(partie, { type: 'piocher' });
    expect(s.piochees).toEqual([{ uid: 'faible-1', joueur: 0 }]);
    expect(s.jetees).toEqual([]);
  });

  it('montre la baisse de moyenne', () => {
    const partie = construirePlateau(catalogue, regles, { classe: ['fort'] });
    const s = scene(partie, { type: 'attaquer', carte: 'fort-0', cible: 'moyenne' });
    expect(s.variations).toEqual([{ cle: cleMoyenneDe(1), joueur: 1, valeur: -3 }]);
  });

  it('n’a rien à montrer pour une action sans dégâts', () => {
    const partie = construirePlateau(catalogue, regles, { main: ['fort'], pioche: ['faible'] });
    const s = scene(partie, { type: 'poser', carte: 'fort-0' });
    expect(s).toEqual({ attaquant: null, variations: [], morts: [], piochees: [], jetees: [] });
  });

  it('choisit le son et la vibration selon qui prend les coups', () => {
    const partie = construirePlateau(catalogue, regles, { classe: ['fort'] });
    const attaque: Action = { type: 'attaquer', carte: 'fort-0', cible: 'moyenne' };
    const s = scene(partie, attaque);
    expect(retourDAction(attaque, s, 0)).toEqual({ son: 'coup', vibration: 'legere' });
    expect(retourDAction(attaque, s, 1)).toEqual({ son: 'coup', vibration: 'forte' });
    expect(retourDAction(attaque, s, null)).toEqual({ son: 'coup', vibration: 'moyenne' });
    const vide = { attaquant: null, variations: [], morts: [], piochees: [], jetees: [] };
    expect(retourDAction({ type: 'poser', carte: 'x' }, vide, 0).son).toBe('pose');
    expect(retourDAction({ type: 'finir_tour' }, vide, 0)).toEqual({ son: null, vibration: null });
  });
});

describe('avertissement d’un effet', () => {
  const sort = (id: string, valeur: number, joueur: 'soi' | 'adverse'): Sort => ({
    id,
    nom: id,
    categorie: 'moyenne',
    effet: null,
    type: null,
    regle: { type: 'moyenne', valeur, joueur },
  });
  const avecSorts = { ...catalogue, sorts: [sort('malus', -2, 'adverse'), sort('bonus', 2, 'soi')] };
  const avertir = (partie: Partie, action: Action) => {
    const resultat = jouer(partie, action);
    if (!resultat.ok) throw new Error(resultat.erreur);
    return avertissementDEffet(partie, resultat.partie, action);
  };

  it('prévient le joueur visé par un sort adverse, avec ce qui s’est passé', () => {
    const partie = construirePlateau(avecSorts, regles, { main: ['malus'], classe: ['fort'] });
    const a = avertir(partie, { type: 'sort', carte: 'malus-0' });
    expect(a).toMatchObject({ pour: 1, lanceur: 0, genre: 'sort', carte: { nom: 'malus' } });
    expect(a!.lignes.length).toBeGreaterThan(0);
  });

  it('ne prévient pas quand l’effet ne touche que son lanceur', () => {
    const partie = construirePlateau(avecSorts, regles, { main: ['bonus'], classe: ['fort'] });
    expect(avertir(partie, { type: 'sort', carte: 'bonus-0' })).toBeNull();
  });

  it('ne prévient pas pour une attaque', () => {
    const partie = construirePlateau(avecSorts, regles, { classe: ['fort'] });
    expect(avertir(partie, { type: 'attaquer', carte: 'fort-0', cible: 'moyenne' })).toBeNull();
  });
});
