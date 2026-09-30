import { donnees } from '../../donnees';
import { aleatoireAvecGraine, CarteTirable, RARETE_SECRETE, tirerBooster, tirerRarete } from '../tirage';

const { boosters } = donnees();

const cartes: CarteTirable[] = [
  { id: 'kamp', nom: 'Kamp', secrete: false },
  { id: 'staddon', nom: 'Staddon', secrete: false },
  { id: 'alternance', nom: 'Alternance', secrete: false },
  { id: 'general-kamp', nom: 'Général Kamp', secrete: true },
];

describe('tirerRarete', () => {
  it('suit les bornes de chaque rareté', () => {
    // Commune couvre [0, 50 %), Holographique [50 %, 75 %)...
    expect(tirerRarete(boosters.raretes, false, () => 0)).toBe('Commune');
    expect(tirerRarete(boosters.raretes, false, () => 0.4999)).toBe('Commune');
    expect(tirerRarete(boosters.raretes, false, () => 0.5)).toBe('Holographique');
    expect(tirerRarete(boosters.raretes, false, () => 0.9999)).toBe(RARETE_SECRETE);
  });

  it('retrouve les probabilités du fichier sur un grand nombre de tirages', () => {
    const aleatoire = aleatoireAvecGraine(42);
    const tirages = 200_000;
    for (const derniereCarte of [false, true]) {
      const compte = new Map<string, number>();
      for (let i = 0; i < tirages; i++) {
        const rarete = tirerRarete(boosters.raretes, derniereCarte, aleatoire);
        compte.set(rarete, (compte.get(rarete) ?? 0) + 1);
      }
      for (const rarete of boosters.raretes) {
        const attendu = derniereCarte ? rarete.chance_derniere_carte : rarete.chance;
        const obtenu = ((compte.get(rarete.nom) ?? 0) / tirages) * 100;
        expect(Math.abs(obtenu - attendu)).toBeLessThan(0.5);
      }
    }
  });
});

describe('tirerBooster', () => {
  it('donne le nombre de cartes prévu par le fichier', () => {
    const booster = tirerBooster(cartes, boosters, aleatoireAvecGraine(1));
    expect(booster).toHaveLength(boosters.cartes_par_booster);
  });

  it('donne une carte secrète seulement pour la rareté Secrète', () => {
    const aleatoire = aleatoireAvecGraine(7);
    for (let i = 0; i < 2_000; i++) {
      for (const { carte, rarete } of tirerBooster(cartes, boosters, aleatoire)) {
        expect(carte.secrete).toBe(rarete === RARETE_SECRETE);
      }
    }
  });

  it('utilise les chances de dernière carte pour la dernière carte seulement', () => {
    // 0.8 tombe sur Full Art (75-85 %) pour les 4 premières cartes,
    // et sur Alternative (76-91 %) pour la dernière.
    const booster = tirerBooster(cartes, boosters, () => 0.8);
    expect(booster.slice(0, 4).map((c) => c.rarete)).toEqual(Array(4).fill('Full Art'));
    expect(booster[4].rarete).toBe('Alternative');
  });

  it('est reproductible avec la même graine', () => {
    const a = tirerBooster(cartes, boosters, aleatoireAvecGraine(123));
    const b = tirerBooster(cartes, boosters, aleatoireAvecGraine(123));
    expect(a).toEqual(b);
  });

  it('refuse de tirer sans carte non secrète', () => {
    expect(() => tirerBooster([{ id: 'samuel', nom: 'Samuel', secrete: true }], boosters)).toThrow();
  });
});
