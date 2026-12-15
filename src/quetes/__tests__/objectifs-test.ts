import { Quete, validerQuetes } from '../../donnees';
import {
  CarteDuJeu,
  CarteGagnee,
  compterObtenues,
  libelleObjectif,
  mesurerCollection,
  quetesDuJoueur,
  totalPossible,
} from '../objectifs';
import { signaler, suiviActuel, SUIVI_VIDE } from '../progression';

const ORDRE = ['Commune', 'Holographique', 'Full Art', 'Alternative', 'Alternative Full Art', 'Secrète', 'Créateur'];
const CARTES: CarteDuJeu[] = [
  { id: 'kamp', genre: 'personnage' },
  { id: 'staddon', genre: 'personnage' },
  { id: 'general-kamp', genre: 'personnage' },
  { id: 'eduroam', genre: 'sort' },
];
const RARETES: Record<string, string[]> = {
  kamp: ['Commune', 'Holographique', 'Full Art'],
  staddon: ['Commune', 'Holographique', 'Full Art'],
  'general-kamp': ['Secrète'],
  eduroam: ['Commune', 'Holographique', 'Full Art'],
};
const raretesDe = (id: string) => RARETES[id] ?? [];

const quete = (objectif: Quete['objectif'], periode: Quete['periode'] = 'semaine'): Quete => ({
  id: 'q',
  nom: 'Q',
  periode,
  objectif,
  recompense: { pieces: 100 },
});
const mercredi = new Date(2026, 11, 16, 12);

describe('quêtes de cartes obtenues', () => {
  const booster: CarteGagnee[] = [
    { genre: 'personnage', rarete: 'Commune', nouvelle: true },
    { genre: 'sort', rarete: 'Commune', nouvelle: false },
    { genre: 'sort', rarete: 'Holographique', nouvelle: true },
    { genre: 'personnage', rarete: 'Full Art', nouvelle: false },
    { genre: 'personnage', rarete: 'Secrète', nouvelle: true },
  ];

  it('compte les nouvelles cartes, les raretés et les genres', () => {
    expect(compterObtenues(booster, { type: 'nouvelles_cartes', nombre: 5 }, ORDRE)).toBe(3);
    expect(compterObtenues(booster, { type: 'obtenir_cartes', nombre: 1, rarete_min: 'Holographique' }, ORDRE)).toBe(3);
    expect(compterObtenues(booster, { type: 'obtenir_cartes', nombre: 1, rarete_min: 'Full Art' }, ORDRE)).toBe(2);
    expect(compterObtenues(booster, { type: 'obtenir_cartes', nombre: 1, rarete_min: 'Alternative' }, ORDRE)).toBe(1);
    expect(compterObtenues(booster, { type: 'obtenir_cartes', nombre: 3, genre: 'sort' }, ORDRE)).toBe(2);
    expect(compterObtenues(booster, { type: 'ouvrir_boosters', nombre: 1 }, ORDRE)).toBe(0);
  });

  it('fait avancer les quêtes à chaque booster, sans dépasser le nombre', () => {
    const q = quete({ type: 'nouvelles_cartes', nombre: 5 });
    let suivi = signaler(SUIVI_VIDE, [q], { type: 'cartes_obtenues', cartes: booster, ordre: ORDRE }, mercredi);
    expect(suiviActuel(suivi, q, mercredi).progression).toBe(3);
    suivi = signaler(suivi, [q], { type: 'cartes_obtenues', cartes: booster, ordre: ORDRE }, mercredi);
    expect(suiviActuel(suivi, q, mercredi).progression).toBe(5);
    // Un booster ouvert ne compte pas pour cette quête.
    suivi = signaler(SUIVI_VIDE, [q], { type: 'ouvrir_boosters' }, mercredi);
    expect(suiviActuel(suivi, q, mercredi).progression).toBe(0);
  });
});

describe('quêtes de collection', () => {
  const collection = {
    kamp: { Commune: 2, Holographique: 1 },
    'general-kamp': { Secrète: 1 },
    eduroam: { Commune: 1 },
    'carte-inconnue': { Commune: 9 },
  };
  const mesure = (objectif: Quete['objectif']) => mesurerCollection(objectif, collection, CARTES, raretesDe, ORDRE);

  it('mesure cartes différentes, versions et exemplaires', () => {
    expect(mesure({ type: 'cartes_differentes', nombre: 1 })).toBe(3);
    expect(mesure({ type: 'cartes_differentes', nombre: 1, genre: 'sort' })).toBe(1);
    expect(mesure({ type: 'versions', nombre: 1 })).toBe(4);
    expect(mesure({ type: 'versions', nombre: 1, genre: 'personnage', rarete: 'Commune' })).toBe(1);
    expect(mesure({ type: 'versions', nombre: 1, rarete_min: 'Secrète' })).toBe(1);
    expect(mesure({ type: 'versions', nombre: 1, rarete: 'Créateur' })).toBe(0);
    // Les cartes qui ne sont pas dans le jeu ne comptent pas.
    expect(mesure({ type: 'exemplaires_max', nombre: 3 })).toBe(3);
  });

  it('donne le total possible aux quêtes « toutes »', () => {
    expect(totalPossible({ type: 'cartes_differentes', nombre: 1 }, CARTES, raretesDe, ORDRE)).toBe(4);
    expect(totalPossible({ type: 'versions', nombre: 1, genre: 'personnage', rarete: 'Commune' }, CARTES, raretesDe, ORDRE)).toBe(2);
    const [toutes, fixe] = quetesDuJoueur(
      [quete({ type: 'cartes_differentes', nombre: 99, genre: 'sort', toutes: true }), quete({ type: 'versions', nombre: 99 })],
      CARTES,
      raretesDe,
      ORDRE,
    );
    expect(toutes.objectif.nombre).toBe(1);
    expect(fixe.objectif.nombre).toBe(99);
  });
});

describe('textes et validation des objectifs', () => {
  it('écrit chaque objectif en français', () => {
    expect(libelleObjectif({ type: 'obtenir_cartes', nombre: 1, rarete_min: 'Full Art' })).toBe(
      'Obtenir des cartes Full Art ou plus rares',
    );
    expect(libelleObjectif({ type: 'obtenir_cartes', nombre: 3, genre: 'sort' })).toBe('Obtenir des sorts');
    expect(libelleObjectif({ type: 'nouvelles_cartes', nombre: 3 })).toBe('Obtenir des cartes nouvelles');
    expect(libelleObjectif({ type: 'cartes_differentes', nombre: 3, genre: 'sort', toutes: true })).toBe(
      'Posséder tous les sorts',
    );
    expect(libelleObjectif({ type: 'cartes_differentes', nombre: 3, toutes: true })).toBe('Posséder toutes les cartes');
    expect(libelleObjectif({ type: 'versions', nombre: 1, rarete: 'Créateur' })).toBe('Posséder des cartes Créateur');
  });

  it('refuse un filtre mal placé ou une rareté inconnue', () => {
    const resultat = validerQuetes([
      quete({ type: 'ouvrir_boosters', nombre: 1, genre: 'sort' }),
      { ...quete({ type: 'obtenir_cartes', nombre: 1, toutes: true }), id: 'q2' },
    ]);
    expect(resultat.ok).toBe(false);
    if (resultat.ok) return;
    expect(resultat.erreurs).toEqual([
      'data/quetes.json, quête "Q" : "objectif.genre" ne sert pas pour l\'objectif "ouvrir_boosters" (reçu : "sort").',
      'data/quetes.json, quête "Q" : "objectif.toutes" ne sert que pour "cartes_differentes" et "versions" (reçu : true).',
    ]);
  });
});
