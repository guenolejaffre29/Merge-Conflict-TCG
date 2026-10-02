import { donnees } from '../../donnees';
import { AUCUN_BOOSTER_OUVERT, noterRarete } from '../boostersDuJour';
import {
  aleatoireAvecGraine,
  CarteTirable,
  contientRareteGarantie,
  prochainBoosterGaranti,
  RARETE_SECRETE,
  tirerBooster,
  tirerRarete,
} from '../tirage';

const { boosters } = donnees();

const CLASSIQUES = ['Commune', 'Holographique', 'Full Art'];
const ALTERNATIVES = ['Alternative', 'Alternative Full Art'];

const cartes: CarteTirable[] = [
  { id: 'kamp', nom: 'Kamp', raretes: CLASSIQUES },
  { id: 'staddon', nom: 'Staddon', raretes: CLASSIQUES },
  { id: 'le-sommier', nom: 'Le Sommier', raretes: ALTERNATIVES },
  { id: 'alternance', nom: 'Alternance', raretes: [...CLASSIQUES, ...ALTERNATIVES] },
  { id: 'general-kamp', nom: 'Général Kamp', raretes: [RARETE_SECRETE] },
  { id: 'mathis', nom: 'Mathis', raretes: ['Légendaire'] },
];

describe('tirerRarete', () => {
  it('suit les bornes de chaque rareté', () => {
    // Commune couvre [0, 62,5 %), Holographique [62,5 %, 87,5 %)...
    expect(tirerRarete(boosters.raretes, false, () => 0)).toBe('Commune');
    expect(tirerRarete(boosters.raretes, false, () => 0.6249)).toBe('Commune');
    expect(tirerRarete(boosters.raretes, false, () => 0.625)).toBe('Holographique');
    expect(tirerRarete(boosters.raretes, false, () => 0.9985)).toBe(RARETE_SECRETE);
    expect(tirerRarete(boosters.raretes, false, () => 0.9999)).toBe('Légendaire');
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

  it('ne donne une carte que dans une rareté où elle existe', () => {
    const aleatoire = aleatoireAvecGraine(7);
    for (let i = 0; i < 2_000; i++) {
      for (const { carte, rarete } of tirerBooster(cartes, boosters, aleatoire)) {
        expect(carte.raretes).toContain(rarete);
      }
    }
  });

  it('ne tire jamais une rareté sans carte', () => {
    const aleatoire = aleatoireAvecGraine(9);
    const sansSecretes = cartes.filter((c) => !c.raretes.includes(RARETE_SECRETE) && !c.raretes.includes('Légendaire'));
    for (let i = 0; i < 5_000; i++) {
      for (const { rarete } of tirerBooster(sansSecretes, boosters, aleatoire)) {
        expect([...CLASSIQUES, ...ALTERNATIVES]).toContain(rarete);
      }
    }
    // Rien en Légendaire : la dernière place des raretés retombe sur Secrète.
    const [derniere] = tirerBooster(cartes.slice(0, 5), { ...boosters, cartes_par_booster: 1 }, () => 0.9999);
    expect(derniere).toEqual({ carte: cartes[4], rarete: RARETE_SECRETE });
  });

  it('utilise les chances de dernière carte pour la dernière carte seulement', () => {
    // 0.9 tombe sur Full Art (87,5-92,5 %) pour les 4 premières cartes,
    // et sur Alternative (88-95 %) pour la dernière.
    const booster = tirerBooster(cartes, boosters, () => 0.9);
    expect(booster.slice(0, 4).map((c) => c.rarete)).toEqual(Array(4).fill('Full Art'));
    expect(booster[4].rarete).toBe('Alternative');
  });

  it('est reproductible avec la même graine', () => {
    const a = tirerBooster(cartes, boosters, aleatoireAvecGraine(123));
    const b = tirerBooster(cartes, boosters, aleatoireAvecGraine(123));
    expect(a).toEqual(b);
  });

  it('refuse de tirer sans carte dans les raretés du fichier', () => {
    expect(() => tirerBooster([{ id: 'samuel', nom: 'Samuel', raretes: ['Inconnue'] }], boosters)).toThrow();
  });
});

describe('garantie de rareté', () => {
  const garantie = { rarete_min: 'Alternative Full Art', tous_les: 10 };
  const config = { ...boosters, garantie };
  const rares = ['Alternative Full Art', RARETE_SECRETE, 'Légendaire'];

  it('reconnaît un booster qui contient la rareté garantie ou mieux', () => {
    expect(contientRareteGarantie([{ rarete: 'Commune' }, { rarete: 'Holographique' }], config)).toBe(false);
    expect(contientRareteGarantie([{ rarete: 'Commune' }, { rarete: 'Alternative' }], config)).toBe(false);
    expect(contientRareteGarantie([{ rarete: 'Commune' }, { rarete: 'Secrète' }], config)).toBe(true);
    expect(contientRareteGarantie([{ rarete: 'Secrète' }], { ...boosters, garantie: undefined })).toBe(false);
  });

  it('ne laisse jamais passer plus de 9 boosters d’affilée sans la rareté garantie', () => {
    const aleatoire = aleatoireAvecGraine(2026);
    let etat = AUCUN_BOOSTER_OUVERT;
    let plusLongueAttente = 0;
    let garantis = 0;
    for (let i = 0; i < 20_000; i++) {
      const garanti = prochainBoosterGaranti(etat.sansRare, config);
      const booster = tirerBooster(cartes, config, aleatoire, garanti);
      if (garanti) {
        garantis++;
        expect(rares).toContain(booster[booster.length - 1].rarete);
      }
      etat = noterRarete(etat, contientRareteGarantie(booster, config));
      plusLongueAttente = Math.max(plusLongueAttente, etat.sansRare);
    }
    expect(plusLongueAttente).toBeLessThanOrEqual(9);
    // Sans garantie, de telles séries arrivent : la garantie a bien servi.
    expect(garantis).toBeGreaterThan(100);
  });

  it('garde les proportions habituelles entre les raretés garanties', () => {
    const aleatoire = aleatoireAvecGraine(7);
    const tirages = 100_000;
    const compte = new Map<string, number>();
    for (let i = 0; i < tirages; i++) {
      const [derniere] = tirerBooster(cartes, { ...config, cartes_par_booster: 1 }, aleatoire, true);
      compte.set(derniere.rarete, (compte.get(derniere.rarete) ?? 0) + 1);
    }
    const garanties = boosters.raretes.filter((r) => rares.includes(r.nom));
    const total = garanties.reduce((somme, r) => somme + r.chance_derniere_carte, 0);
    for (const r of garanties) {
      const obtenu = ((compte.get(r.nom) ?? 0) / tirages) * 100;
      expect(Math.abs(obtenu - (r.chance_derniere_carte / total) * 100)).toBeLessThan(1);
    }
  });

  it('ne change rien aux boosters ordinaires', () => {
    expect(tirerBooster(cartes, config, aleatoireAvecGraine(3))).toEqual(tirerBooster(cartes, boosters, aleatoireAvecGraine(3)));
    expect(prochainBoosterGaranti(8, config)).toBe(false);
    expect(prochainBoosterGaranti(9, config)).toBe(true);
    expect(prochainBoosterGaranti(50, { ...boosters, garantie: undefined })).toBe(false);
  });
});
