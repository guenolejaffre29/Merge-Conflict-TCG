import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  AUCUN_BOOSTER_OUVERT,
  boostersDisponibles,
  jourLocal,
  lireBoostersDuJour,
  noterOuverture,
} from '../boostersDuJour';
import { chargerBoostersDuJour, CLE_BOOSTERS_DU_JOUR, sauvegarderBoostersDuJour } from '../stockage';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- mock fourni par la bibliothèque
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('boosters du jour', () => {
  it('donne le jour local au format AAAA-MM-JJ', () => {
    expect(jourLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('décompte les ouvertures du jour', () => {
    let etat = AUCUN_BOOSTER_OUVERT;
    expect(boostersDisponibles(etat, '2026-09-30', 2)).toBe(2);
    etat = noterOuverture(etat, '2026-09-30');
    expect(boostersDisponibles(etat, '2026-09-30', 2)).toBe(1);
    etat = noterOuverture(etat, '2026-09-30');
    expect(boostersDisponibles(etat, '2026-09-30', 2)).toBe(0);
  });

  it('remet le compteur à zéro le lendemain, sans cumuler', () => {
    const hier = noterOuverture(AUCUN_BOOSTER_OUVERT, '2026-09-29');
    expect(boostersDisponibles(hier, '2026-09-30', 1)).toBe(1);
    expect(boostersDisponibles(AUCUN_BOOSTER_OUVERT, '2026-09-30', 1)).toBe(1);
    expect(noterOuverture(hier, '2026-09-30')).toEqual({ jour: '2026-09-30', ouverts: 1 });
  });

  it('ignore une sauvegarde abîmée', () => {
    expect(lireBoostersDuJour(null)).toEqual(AUCUN_BOOSTER_OUVERT);
    expect(lireBoostersDuJour({ jour: '2026-09-30', ouverts: -1 })).toEqual(AUCUN_BOOSTER_OUVERT);
    expect(lireBoostersDuJour({ jour: '2026-09-30', ouverts: 2 })).toEqual({ jour: '2026-09-30', ouverts: 2 });
  });
});

describe('stockage des boosters du jour', () => {
  beforeEach(() => AsyncStorage.clear());

  it('retrouve l’état sauvegardé', async () => {
    await sauvegarderBoostersDuJour({ jour: '2026-09-30', ouverts: 1 });
    expect(await chargerBoostersDuJour()).toEqual({ jour: '2026-09-30', ouverts: 1 });
  });

  it('part de zéro sans sauvegarde ou si elle est illisible', async () => {
    expect(await chargerBoostersDuJour()).toEqual(AUCUN_BOOSTER_OUVERT);
    await AsyncStorage.setItem(CLE_BOOSTERS_DU_JOUR, 'pas du json');
    expect(await chargerBoostersDuJour()).toEqual(AUCUN_BOOSTER_OUVERT);
  });
});
