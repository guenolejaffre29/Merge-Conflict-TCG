import { donnees } from '../../donnees';
import { AUCUN_BOOSTER_OUVERT, lireBoostersDuJour } from '../boostersDuJour';
import { prochainEstGodPack, tirerGodPack } from '../godPack';
import { aleatoireAvecGraine, CarteTirable } from '../tirage';

const { boosters, personnages, sorts } = donnees();
const godPack = boosters.god_pack!;

const cartes: CarteTirable[] = [...personnages, ...sorts].map((c) => ({
  id: c.id,
  nom: c.nom,
  raretes: 'raretes' in c && c.raretes ? c.raretes : boosters.raretes_des_sorts!,
}));

describe('god packs', () => {
  it('sont réglés dans data/boosters.json : 0,1 % par booster, 90 % AFA ou Secrète, 10 % Créateur', () => {
    expect(godPack.chance).toBe(0.1);
    const chance = (nom: string) => godPack.raretes.find((r) => r.nom === nom)?.chance ?? 0;
    expect(chance('Alternative Full Art') + chance('Secrète')).toBe(90);
    expect(chance('Créateur')).toBe(10);
  });

  it('sortent dans 0,1 % des boosters, sans autre condition', () => {
    const aleatoire = aleatoireAvecGraine(7);
    const N = 1_000_000;
    let godPacks = 0;
    for (let i = 0; i < N; i++) if (prochainEstGodPack({ godPackDemande: false }, boosters, aleatoire)) godPacks++;
    expect(godPacks / N).toBeCloseTo(0.001, 3);
    expect(godPacks).toBeGreaterThan(900);
    expect(godPacks).toBeLessThan(1100);
  });

  it('arrivent à coup sûr quand un admin en demande un', () => {
    expect(prochainEstGodPack({ godPackDemande: true }, boosters, () => 0.99)).toBe(true);
    expect(prochainEstGodPack({ godPackDemande: false }, boosters, () => 0.99)).toBe(false);
  });

  it('ne tirent que des Alternative Full Art, Secrètes et Créateurs, avec les bonnes chances', () => {
    const aleatoire = aleatoireAvecGraine(42);
    const compte = new Map<string, number>();
    const N = 20000;
    for (let i = 0; i < N; i++) {
      for (const { carte, rarete } of tirerGodPack(cartes, boosters, aleatoire)) {
        expect(carte.raretes).toContain(rarete);
        compte.set(rarete, (compte.get(rarete) ?? 0) + 1);
      }
    }
    const total = N * boosters.cartes_par_booster;
    expect([...compte.keys()].sort()).toEqual(['Alternative Full Art', 'Créateur', 'Secrète']);
    const part = (nom: string) => (compte.get(nom) ?? 0) / total;
    expect(part('Alternative Full Art') + part('Secrète')).toBeCloseTo(0.9, 2);
    expect(part('Créateur')).toBeCloseTo(0.1, 2);
  });

  it('relisent les anciennes sauvegardes (série des 20 boosters oubliée)', () => {
    expect(lireBoostersDuJour({ jour: '2026-11-27', ouverts: 1, bonus: 0, sansAlternative: [1, 2] })).toEqual({
      ...AUCUN_BOOSTER_OUVERT,
      jour: '2026-11-27',
      ouverts: 1,
    });
  });
});
