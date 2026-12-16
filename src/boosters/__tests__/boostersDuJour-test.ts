import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  acheterBoosters,
  ajouterBonus,
  ajouterPieces,
  boostersAchetables,
  AUCUN_BOOSTER_OUVERT,
  boostersDisponibles,
  jourLocal,
  lireBoostersDuJour,
  lireBoostersSauvegardes,
  noterOuverture,
  noterRarete,
} from '../boostersDuJour';
import { marquer } from '../../collection/remiseAZero';
import { chargerBoostersDuJour, CLE_BOOSTERS_DU_JOUR, sauvegarderBoostersDuJour } from '../stockage';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- mock fourni par la bibliothèque
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const JOUR = '2026-09-30';

describe('boosters du jour', () => {
  it('donne le jour local au format AAAA-MM-JJ', () => {
    expect(jourLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('décompte les ouvertures du jour', () => {
    let etat = AUCUN_BOOSTER_OUVERT;
    expect(boostersDisponibles(etat, JOUR, 2)).toBe(2);
    etat = noterOuverture(etat, JOUR, 2);
    expect(boostersDisponibles(etat, JOUR, 2)).toBe(1);
    etat = noterOuverture(etat, JOUR, 2);
    expect(boostersDisponibles(etat, JOUR, 2)).toBe(0);
  });

  it('remet le compteur à zéro le lendemain, sans cumuler', () => {
    const hier = noterOuverture(AUCUN_BOOSTER_OUVERT, '2026-09-29', 1);
    expect(boostersDisponibles(hier, JOUR, 1)).toBe(1);
    expect(noterOuverture(hier, JOUR, 1)).toEqual({ jour: JOUR, ouverts: 1, bonus: 0, pieces: 0, sansRare: 0, godPackDemande: false });
  });

  it('ouvre les gratuits du jour avant les bonus, et garde les bonus d’un jour à l’autre', () => {
    let etat = ajouterBonus(AUCUN_BOOSTER_OUVERT, 2);
    expect(boostersDisponibles(etat, JOUR, 1)).toBe(3);
    etat = noterOuverture(etat, JOUR, 1);
    expect(etat).toEqual({ jour: JOUR, ouverts: 1, bonus: 2, pieces: 0, sansRare: 0, godPackDemande: false });
    etat = noterOuverture(etat, JOUR, 1);
    expect(etat).toEqual({ jour: JOUR, ouverts: 1, bonus: 1, pieces: 0, sansRare: 0, godPackDemande: false });
    expect(boostersDisponibles(etat, '2026-10-01', 1)).toBe(2);
  });

  it('compte les boosters d’affilée sans la rareté garantie', () => {
    const etat = noterRarete(noterRarete(AUCUN_BOOSTER_OUVERT, false), false);
    expect(etat.sansRare).toBe(2);
    expect(noterOuverture(etat, JOUR, 1).sansRare).toBe(2);
    expect(noterRarete(etat, true).sansRare).toBe(0);
  });

  it('relit les anciennes sauvegardes et ignore une sauvegarde abîmée', () => {
    expect(lireBoostersDuJour(null)).toEqual(AUCUN_BOOSTER_OUVERT);
    expect(lireBoostersDuJour({ jour: JOUR, ouverts: -1 })).toEqual(AUCUN_BOOSTER_OUVERT);
    expect(lireBoostersDuJour({ jour: JOUR, ouverts: 2 })).toEqual({ jour: JOUR, ouverts: 2, bonus: 0, pieces: 0, sansRare: 0, godPackDemande: false });
    expect(lireBoostersDuJour({ jour: JOUR, ouverts: 0, bonus: 3 })).toEqual({ jour: JOUR, ouverts: 0, bonus: 3, pieces: 0, sansRare: 0, godPackDemande: false });
    expect(lireBoostersDuJour({ jour: JOUR, ouverts: 0, sansRare: 4 }).sansRare).toBe(4);
  });

  it('repart de zéro (un booster du jour, aucun bonus) après la remise à zéro', () => {
    const etat = { jour: JOUR, ouverts: 1, bonus: 12, pieces: 250, sansRare: 3, godPackDemande: false };
    expect(lireBoostersSauvegardes(JSON.parse(JSON.stringify(marquer(etat))))).toEqual(etat);
    expect(lireBoostersSauvegardes(etat)).toEqual(AUCUN_BOOSTER_OUVERT);
    expect(boostersDisponibles(lireBoostersSauvegardes(etat), JOUR, 1)).toBe(1);
  });
});

describe('pièces des quêtes', () => {
  const etat = { ...AUCUN_BOOSTER_OUVERT, jour: JOUR, bonus: 2 };

  it('achète des boosters bonus avec les pièces', () => {
    const riche = ajouterPieces(etat, 350);
    expect(boostersAchetables(riche, 100)).toBe(3);
    expect(acheterBoosters(riche, 3, 100)).toEqual({ ...riche, pieces: 50, bonus: 5 });
    expect(acheterBoosters(riche, 4, 100)).toBeNull();
    expect(acheterBoosters(riche, 0, 100)).toBeNull();
  });

  it('relit les pièces, et 0 pour une sauvegarde d’avant les pièces', () => {
    expect(lireBoostersDuJour({ jour: JOUR, ouverts: 0, bonus: 3, pieces: 400 }).pieces).toBe(400);
    expect(lireBoostersDuJour({ jour: JOUR, ouverts: 0, bonus: 3 })).toMatchObject({ bonus: 3, pieces: 0 });
    expect(lireBoostersDuJour({ jour: JOUR, ouverts: 0, pieces: -5 }).pieces).toBe(0);
  });
});

describe('stockage des boosters du jour', () => {
  beforeEach(() => AsyncStorage.clear());

  it('retrouve l’état sauvegardé', async () => {
    const etat = { jour: JOUR, ouverts: 1, bonus: 2, pieces: 40, sansRare: 3, godPackDemande: true };
    await sauvegarderBoostersDuJour(etat);
    expect(await chargerBoostersDuJour()).toEqual(etat);
  });

  it('part de zéro sans sauvegarde ou si elle est illisible', async () => {
    expect(await chargerBoostersDuJour()).toEqual(AUCUN_BOOSTER_OUVERT);
    await AsyncStorage.setItem(CLE_BOOSTERS_DU_JOUR, 'pas du json');
    expect(await chargerBoostersDuJour()).toEqual(AUCUN_BOOSTER_OUVERT);
  });

  it('ignore la réserve d’avant la remise à zéro', async () => {
    const avant = JSON.stringify({ jour: JOUR, ouverts: 1, bonus: 12, sansRare: 0, godPackDemande: false });
    await AsyncStorage.setItem('merge-conflict/boosters-du-jour/v1', avant);
    expect(await chargerBoostersDuJour()).toEqual(AUCUN_BOOSTER_OUVERT);
    await AsyncStorage.setItem(CLE_BOOSTERS_DU_JOUR, avant);
    expect(await chargerBoostersDuJour()).toEqual(AUCUN_BOOSTER_OUVERT);
  });
});
