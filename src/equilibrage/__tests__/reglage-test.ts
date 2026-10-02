import type { Personnage, Regles } from '../../donnees';
import { avecStats, cran, ECHELLE, mesurerCarte, nouveauCran, taux } from '../reglage';

const regles: Regles = {
  moyenne_depart: 10,
  places_salle_de_classe: 3,
  places_salle_des_profs: 5,
  actions_par_tour: 3,
  main_depart: 5,
  pioche_debut_tour: 1,
  taille_deck: 10,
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

const catalogue = {
  personnages: [personnage('geant', 9, 4), personnage('petit', 1, 1), ...Array.from({ length: 12 }, (_, i) => personnage(`moyen-${i}`, 3, 2))],
  sorts: [],
};

describe('réglage des personnages', () => {
  it('range les stats sur l’échelle de force', () => {
    expect(ECHELLE[cran({ vie: 3, attaque: 2 })]).toEqual({ vie: 3, attaque: 2 });
    expect(cran({ vie: 1, attaque: 1 })).toBe(0);
    expect(cran({ vie: 50, attaque: 9 })).toBe(ECHELLE.length - 1);
  });

  it('monte une carte trop faible, descend une carte trop forte, garde une carte équilibrée', () => {
    const i = cran({ vie: 3, attaque: 2 });
    expect(nouveauCran(i, { id: 'x', victoires: 50, parties: 100 }, 0.05)).toBe(i);
    expect(nouveauCran(i, { id: 'x', victoires: 60, parties: 100 }, 0.05)).toBe(i - 1);
    expect(nouveauCran(i, { id: 'x', victoires: 40, parties: 100 }, 0.05)).toBe(i + 1);
    expect(nouveauCran(i, { id: 'x', victoires: 80, parties: 100 }, 0.05)).toBe(i - 2);
    expect(nouveauCran(0, { id: 'x', victoires: 80, parties: 100 }, 0.05)).toBe(0);
  });

  it('mesure une carte contre son deck jumeau', () => {
    const geant = mesurerCarte({ catalogue, regles, id: 'geant', paires: 40, graine: 2 });
    const petit = mesurerCarte({ catalogue, regles, id: 'petit', paires: 40, graine: 2 });
    expect(geant.parties).toBeGreaterThan(60);
    expect(taux(geant)).toBeGreaterThan(0.55);
    expect(taux(petit)).toBeLessThan(0.45);
  });

  it('applique des stats au catalogue sans toucher aux autres cartes', () => {
    const modifie = avecStats(catalogue, { petit: { vie: 4, attaque: 3 } });
    expect(modifie.personnages.find((p) => p.id === 'petit')).toMatchObject({ vie: 4, attaque: 3 });
    expect(modifie.personnages.find((p) => p.id === 'geant')).toMatchObject({ vie: 9, attaque: 4 });
  });
});
