import AsyncStorage from '@react-native-async-storage/async-storage';

import { Quete, validerQuetes } from '../../donnees';
import {
  clePeriode,
  estActive,
  estTerminee,
  lireSuivi,
  reclamer,
  reclamerTout,
  recompensesEnAttente,
  semaineIso,
  signaler,
  suiviActuel,
  SUIVI_VIDE,
} from '../progression';
import { chargerSuivi, CLE_QUETES, sauvegarderSuivi } from '../stockage';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- mock fourni par la bibliothèque
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const jour: Quete = {
  id: 'presence',
  nom: 'Présent en cours',
  periode: 'jour',
  objectif: { type: 'ouvrir_boosters', nombre: 2 },
  recompense: { boosters: 1 },
};
const semaine: Quete = { ...jour, id: 'semaine', periode: 'semaine', objectif: { type: 'gagner_combats', nombre: 3 } };
const collection: Quete = {
  ...jour,
  id: 'trombi',
  periode: 'unique',
  objectif: { type: 'cartes_differentes', nombre: 10 },
};
const evenement: Quete = { ...jour, id: 'rentree', periode: 'evenement', debut: '2026-09-01', fin: '2026-10-31' };
const quetes = [jour, semaine, collection, evenement];

const mercredi = new Date(2026, 8, 30, 12);
const jeudi = new Date(2026, 9, 1, 12);

describe('périodes', () => {
  it('numérote les semaines ISO, y compris à cheval sur deux années', () => {
    expect(semaineIso(mercredi)).toBe('2026-S40');
    expect(semaineIso(new Date(2026, 8, 28))).toBe('2026-S40'); // lundi
    expect(semaineIso(new Date(2026, 9, 4))).toBe('2026-S40'); // dimanche
    expect(semaineIso(new Date(2026, 9, 5))).toBe('2026-S41');
    expect(semaineIso(new Date(2027, 0, 1))).toBe('2026-S53');
    expect(semaineIso(new Date(2025, 11, 29))).toBe('2026-S01');
  });

  it('donne une clé par jour, semaine, mois, événement ou pour toujours', () => {
    expect(clePeriode(jour, mercredi)).toBe('2026-09-30');
    expect(clePeriode(semaine, mercredi)).toBe('2026-S40');
    expect(clePeriode({ ...jour, periode: 'mois' }, mercredi)).toBe('2026-09');
    expect(clePeriode(evenement, mercredi)).toBe('2026-09-01/2026-10-31');
    expect(clePeriode(collection, mercredi)).toBe('toujours');
  });

  it('limite les quêtes d’événement à leurs dates', () => {
    expect(estActive(evenement, mercredi)).toBe(true);
    expect(estActive(evenement, new Date(2026, 10, 1))).toBe(false);
    expect(estActive(jour, new Date(2030, 0, 1))).toBe(true);
  });
});

describe('progression', () => {
  it('avance seulement les quêtes du bon type', () => {
    const suivi = signaler(SUIVI_VIDE, quetes, { type: 'ouvrir_boosters' }, mercredi);
    expect(suiviActuel(suivi, jour, mercredi).progression).toBe(1);
    expect(suiviActuel(suivi, evenement, mercredi).progression).toBe(1);
    expect(suiviActuel(suivi, semaine, mercredi).progression).toBe(0);
  });

  it('plafonne la progression à l’objectif', () => {
    const suivi = signaler(SUIVI_VIDE, quetes, { type: 'gagner_combats', quantite: 10 }, mercredi);
    expect(suiviActuel(suivi, semaine, mercredi).progression).toBe(3);
  });

  it('suit le nombre de cartes différentes sans jamais reculer', () => {
    let suivi = signaler(SUIVI_VIDE, quetes, { type: 'collection', mesurer: () => 7 }, mercredi);
    suivi = signaler(suivi, quetes, { type: 'collection', mesurer: () => 5 }, mercredi);
    expect(suiviActuel(suivi, collection, mercredi).progression).toBe(7);
  });

  it('repart de zéro quand la période change', () => {
    const suivi = signaler(SUIVI_VIDE, quetes, { type: 'ouvrir_boosters', quantite: 2 }, mercredi);
    expect(estTerminee(suivi, jour, mercredi)).toBe(true);
    expect(suiviActuel(suivi, jour, jeudi).progression).toBe(0);
    // Même semaine ISO : la quête de la semaine garde sa progression.
    const combats = signaler(SUIVI_VIDE, quetes, { type: 'gagner_combats' }, mercredi);
    expect(suiviActuel(combats, semaine, jeudi).progression).toBe(1);
  });
});

describe('récompenses', () => {
  it('ne donne rien tant que la quête n’est pas terminée', () => {
    const suivi = signaler(SUIVI_VIDE, quetes, { type: 'ouvrir_boosters' }, mercredi);
    expect(reclamer(suivi, jour, mercredi)).toBeNull();
  });

  it('donne la récompense une seule fois par période', () => {
    const suivi = signaler(SUIVI_VIDE, quetes, { type: 'ouvrir_boosters', quantite: 2 }, mercredi);
    const premiere = reclamer(suivi, jour, mercredi);
    expect(premiere?.boosters).toBe(1);
    expect(reclamer(premiere!.suivi, jour, mercredi)).toBeNull();
    // Le lendemain, la quête est à refaire.
    const lendemain = signaler(premiere!.suivi, quetes, { type: 'ouvrir_boosters', quantite: 2 }, jeudi);
    expect(reclamer(lendemain, jour, jeudi)?.boosters).toBe(1);
  });
});

describe('tout récupérer', () => {
  it('récupère toutes les quêtes terminées et additionne les boosters', () => {
    const autre: Quete = { ...jour, id: 'autre', recompense: { boosters: 2 } };
    const liste = [jour, autre, semaine];
    const suivi = signaler(SUIVI_VIDE, liste, { type: 'ouvrir_boosters', quantite: 2 }, mercredi);
    expect(recompensesEnAttente(suivi, liste, mercredi).map((q) => q.id)).toEqual(['presence', 'autre']);
    const resultat = reclamerTout(suivi, liste, mercredi);
    expect(resultat.boosters).toBe(3);
    expect(recompensesEnAttente(resultat.suivi, liste, mercredi)).toEqual([]);
    expect(reclamerTout(resultat.suivi, liste, mercredi).boosters).toBe(0);
  });
});

describe('sauvegarde', () => {
  beforeEach(() => AsyncStorage.clear());

  it('retrouve le suivi et ignore ce qui est abîmé', async () => {
    const suivi = signaler(SUIVI_VIDE, quetes, { type: 'ouvrir_boosters' }, mercredi);
    await sauvegarderSuivi(suivi);
    expect(await chargerSuivi()).toEqual(suivi);
    await AsyncStorage.setItem(CLE_QUETES, '{abîmé');
    expect(await chargerSuivi()).toEqual({});
    expect(lireSuivi({ a: { periode: 'x', progression: -1, recompenseRecue: false } })).toEqual({});
  });
});

describe('validerQuetes', () => {
  it('accepte des quêtes correctes', () => {
    expect(validerQuetes(quetes).ok).toBe(true);
  });

  it('explique les erreurs en français', () => {
    const resultat = validerQuetes([
      { ...evenement, fin: undefined },
      { ...jour, periode: 'annee', objectif: { type: 'dormir', nombre: 0 }, recompense: { boosters: 0 }, bonus: 1 },
      { ...jour, id: 'autre', debut: '2026-01-01' },
      jour,
    ]);
    expect(resultat.ok).toBe(false);
    if (resultat.ok) return;
    expect(resultat.erreurs).toEqual([
      'data/quetes.json, quête "Présent en cours" : "fin" doit être une date AAAA-MM-JJ pour une quête d’événement (champ absent).',
      'data/quetes.json, quête "Présent en cours" : "periode" doit valoir "jour", "semaine", "mois", "evenement", "unique" (reçu : "annee").',
      'data/quetes.json, quête "Présent en cours" : "objectif.type" doit valoir "ouvrir_boosters", "jouer_combats", "gagner_combats", "nouvelles_cartes", "obtenir_cartes", "cartes_differentes", "versions", "exemplaires_max" (reçu : "dormir").',
      'data/quetes.json, quête "Présent en cours" : "objectif.nombre" doit être un nombre entier d\'au moins 1 (reçu : 0).',
      'data/quetes.json, quête "Présent en cours" : "recompense" doit être un objet { "boosters": nombre entier d’au moins 1 } (reçu : {"boosters":0}).',
      'data/quetes.json, quête "Présent en cours" : champ "bonus" inconnu (champs possibles : id, nom, periode, debut, fin, objectif, recompense).',
      'data/quetes.json, quête "Présent en cours" : "debut" ne sert que pour une quête d’événement (reçu : "2026-01-01").',
      'data/quetes.json, quête "Présent en cours" : l\'identifiant "presence" est déjà utilisé.',
    ]);
  });
});
