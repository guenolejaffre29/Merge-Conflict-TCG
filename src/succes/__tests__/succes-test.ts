import type { Succes } from '../../donnees';
import { donnees } from '../../donnees';
import {
  aDebloquer,
  AUCUN_SUCCES,
  avancee,
  debloquer,
  estDebloque,
  lireEtatSucces,
  StatistiquesSucces,
} from '../succes';

const zero: StatistiquesSucces = {
  parties: 0,
  victoires: 0,
  defaites: 0,
  victoiresParfaites: 0,
  meilleureSerie: 0,
  victoireLaPlusRapide: null,
  partiesADeux: 0,
  meilleureSerieDefi: 0,
  defisGagnes: 0,
  cartesDifferentes: 0,
  cartesExistantes: 81,
  cartesSecretes: 0,
  amis: 0,
};

const succes = (id: string, condition: Succes['condition']): Succes => ({ id, nom: id, texte: id, condition });
const redoublant = succes('redoublant', { type: 'defaites', nombre: 10 });
const eclair = succes('eclair', { type: 'victoire_en_tours', nombre: 8 });
const archiviste = succes('archiviste', { type: 'collection_complete' });

describe('succès', () => {
  it('mesure l’avancée vers chaque succès', () => {
    expect(avancee(redoublant, { ...zero, defaites: 4 })).toEqual({ valeur: 4, objectif: 10, atteint: false });
    expect(avancee(redoublant, { ...zero, defaites: 12 })).toEqual({ valeur: 10, objectif: 10, atteint: true });
    expect(avancee(eclair, { ...zero, victoireLaPlusRapide: 9 }).atteint).toBe(false);
    expect(avancee(eclair, { ...zero, victoireLaPlusRapide: 8 }).atteint).toBe(true);
    expect(avancee(eclair, zero).atteint).toBe(false);
    expect(avancee(archiviste, { ...zero, cartesDifferentes: 80 })).toEqual({ valeur: 80, objectif: 81, atteint: false });
    expect(avancee(archiviste, { ...zero, cartesDifferentes: 81 }).atteint).toBe(true);
  });

  it('sait mesurer tous les succès des données', () => {
    for (const s of donnees().succes) expect(avancee(s, zero).atteint).toBe(false);
  });

  it('ne débloque un succès qu’une fois, et le garde', () => {
    const stats = { ...zero, defaites: 10, victoireLaPlusRapide: 5 };
    const liste = [redoublant, eclair, archiviste];
    expect(aDebloquer(liste, AUCUN_SUCCES, stats).map((s) => s.id)).toEqual(['redoublant', 'eclair']);
    const date = new Date('2026-09-30T20:00:00Z');
    const etat = debloquer(AUCUN_SUCCES, ['redoublant', 'eclair', 'eclair'], date);
    expect(etat.debloques).toEqual([
      { id: 'redoublant', date: date.toISOString() },
      { id: 'eclair', date: date.toISOString() },
    ]);
    expect(aDebloquer(liste, etat, stats)).toEqual([]);
    expect(debloquer(etat, ['redoublant'], new Date())).toBe(etat);
    expect(estDebloque(etat, 'redoublant')).toBe(true);
    expect(aDebloquer(liste, etat, zero)).toEqual([]);
  });

  it('relit une sauvegarde en ignorant ce qui est abîmé', () => {
    const brut = { debloques: [{ id: 'a', date: 'd' }, { id: 'a', date: 'e' }, { id: 3 }, null] };
    expect(lireEtatSucces(brut)).toEqual({ debloques: [{ id: 'a', date: 'd' }] });
    expect(lireEtatSucces('rien')).toEqual(AUCUN_SUCCES);
  });
});
