import type { Succes } from '../../donnees';
import { donnees } from '../../donnees';
import {
  aDebloquer,
  AUCUN_COMPTEUR,
  AUCUN_SUCCES,
  compterBooster,
  compterEchange,
  compterQuetes,
  mesureDeCollection,
  SANS_MESURE,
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
  collection: SANS_MESURE,
  compteurs: AUCUN_COMPTEUR,
  quetesDuJourFaites: false,
  vitrine: 0,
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
    expect(lireEtatSucces(brut)).toEqual({ debloques: [{ id: 'a', date: 'd' }], compteurs: AUCUN_COMPTEUR });
    const avecCompteurs = { debloques: [], compteurs: { boosters: 3, godPacks: -1, meilleurBooster: { Secrète: 2 } } };
    expect(lireEtatSucces(avecCompteurs).compteurs).toEqual({
      ...AUCUN_COMPTEUR,
      boosters: 3,
      meilleurBooster: { Secrète: 2 },
    });
    expect(lireEtatSucces('rien')).toEqual(AUCUN_SUCCES);
  });

  it('compte les boosters, les god packs et les cartes rares d’un même booster', () => {
    const ordre = ['Commune', 'Holographique', 'Alternative', 'Secrète'];
    let c = compterBooster(AUCUN_COMPTEUR, ['Commune', 'Alternative', 'Secrète', 'Commune', 'Holographique'], false, ordre);
    c = compterBooster(c, ['Commune', 'Commune', 'Commune', 'Commune', 'Commune'], true, ordre);
    expect(c.boosters).toBe(2);
    expect(c.godPacks).toBe(1);
    expect(c.meilleurBooster).toEqual({ Commune: 5, Holographique: 3, Alternative: 2, Secrète: 1 });
    const rattrapage = succes('r', { type: 'rares_dans_un_booster', nombre: 2, rarete_min: 'Alternative' });
    expect(avancee(rattrapage, { ...zero, compteurs: c }).atteint).toBe(true);
    expect(avancee(succes('g', { type: 'god_packs', nombre: 1 }), { ...zero, compteurs: c }).atteint).toBe(true);
    expect(compterEchange(c).echanges).toBe(1);
  });

  it('compte chaque quête terminée une fois par période', () => {
    let c = compterQuetes(AUCUN_COMPTEUR, ['a@2026-12-14', 'b@2026-W51']);
    expect(c.quetesFinies).toBe(2);
    expect(compterQuetes(c, ['a@2026-12-14', 'b@2026-W51'])).toBe(c);
    c = compterQuetes(c, ['b@2026-W51']);
    c = compterQuetes(c, ['a@2026-12-15', 'b@2026-W51']);
    expect(c.quetesFinies).toBe(3);
  });

  it('mesure la collection : rareté, genre, toutes, cartes complètes', () => {
    const cartes = [
      { id: 'p1', genre: 'personnage' as const },
      { id: 'p2', genre: 'personnage' as const },
      { id: 's1', genre: 'sort' as const },
    ];
    const raretes: Record<string, string[]> = { p1: ['Commune', 'Holographique'], p2: ['Créateur'], s1: ['Commune'] };
    const ordre = ['Commune', 'Holographique', 'Créateur'];
    const mesure = mesureDeCollection(
      { p1: { Commune: 1, Holographique: 2 }, s1: { Commune: 12 } },
      cartes,
      (id) => raretes[id],
      ordre,
    );
    const stats = { ...zero, collection: mesure };
    const createur = succes('c', { type: 'cartes_differentes', rarete: 'Créateur', toutes: true });
    expect(avancee(createur, stats)).toEqual({ valeur: 0, objectif: 1, atteint: false });
    const sorts = succes('s', { type: 'cartes_differentes', genre: 'sort', toutes: true });
    expect(avancee(sorts, stats).atteint).toBe(true);
    expect(avancee(succes('v', { type: 'versions', toutes: true }), stats)).toEqual({ valeur: 3, objectif: 4, atteint: false });
    expect(avancee(succes('x', { type: 'exemplaires_max', nombre: 10 }), stats).atteint).toBe(true);
    // p2 n'existe qu'en une rareté : il ne compte pas comme carte complète.
    expect(mesure({ type: 'cartes_completes', genre: 'personnage' })).toEqual({ valeur: 1, total: 1 });
  });

  it('tient compte des quêtes du jour et de la vitrine', () => {
    expect(avancee(succes('q', { type: 'quetes_du_jour' }), { ...zero, quetesDuJourFaites: true }).atteint).toBe(true);
    expect(avancee(succes('v', { type: 'vitrine', nombre: 6 }), { ...zero, vitrine: 5 }).atteint).toBe(false);
  });
});
