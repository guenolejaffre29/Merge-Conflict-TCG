// Tirage d'un booster, en logique pure (sans interface ni stockage).
//
// Chaque carte existe dans certaines raretés seulement (champ "raretes" des personnages,
// "raretes_des_sorts" de data/boosters.json pour les sorts) : on tire d'abord la rareté,
// puis une carte au hasard parmi celles qui existent dans cette rareté.
// Une rareté sans aucune carte n'est jamais tirée.

import type { Boosters, Rarete } from '../donnees';

export type CarteTirable = {
  id: string;
  nom: string;
  raretes: string[];
};

export type CarteTiree<C extends CarteTirable> = {
  carte: C;
  rarete: string;
};

// Renvoie un nombre dans [0, 1), comme Math.random. Injectable pour les tests.
export type Aleatoire = () => number;

export const RARETE_SECRETE = 'Secrète';

export function tirerRarete(raretes: Rarete[], derniereCarte: boolean, aleatoire: Aleatoire): string {
  const chance = (rarete: Rarete) => (derniereCarte ? rarete.chance_derniere_carte : rarete.chance);
  const total = raretes.reduce((somme, rarete) => somme + chance(rarete), 0);
  let seuil = aleatoire() * total;
  for (const rarete of raretes) {
    seuil -= chance(rarete);
    if (seuil < 0) {
      return rarete.nom;
    }
  }
  // Arrondis flottants : on retombe sur la dernière rareté.
  return raretes[raretes.length - 1].nom;
}

function choisir<T>(liste: T[], aleatoire: Aleatoire): T {
  return liste[Math.floor(aleatoire() * liste.length)];
}

// Raretés au moins aussi rares que la rareté garantie (toutes sans garantie).
function raretesGaranties(config: Boosters): Rarete[] {
  const indice = config.garantie ? config.raretes.findIndex((r) => r.nom === config.garantie!.rarete_min) : 0;
  const raretes = config.raretes.slice(Math.max(0, indice));
  // Si la dernière carte n'a aucune chance d'être aussi rare, on prend les chances des autres cartes.
  return raretes.some((r) => r.chance_derniere_carte > 0)
    ? raretes
    : raretes.map((r) => ({ ...r, chance_derniere_carte: r.chance }));
}

// Vrai si le booster contient une carte de la rareté garantie ou plus rare.
export function contientRareteGarantie(booster: { rarete: string }[], config: Boosters): boolean {
  if (!config.garantie) return false;
  const noms = raretesGaranties(config).map((r) => r.nom);
  return booster.some((c) => noms.includes(c.rarete));
}

// Vrai si le prochain booster doit contenir la rareté garantie, après `sansRare` boosters sans elle.
export function prochainBoosterGaranti(sansRare: number, config: Boosters): boolean {
  return config.garantie !== undefined && sansRare + 1 >= config.garantie.tous_les;
}

// Avec `garanti`, la dernière carte est tirée parmi la rareté garantie et les plus rares,
// avec les mêmes proportions entre elles que d'habitude.
export function tirerBooster<C extends CarteTirable>(
  cartes: C[],
  config: Boosters,
  aleatoire: Aleatoire = Math.random,
  garanti = false,
): CarteTiree<C>[] {
  const parRarete = new Map(config.raretes.map((r) => [r.nom, cartes.filter((c) => c.raretes.includes(r.nom))]));
  const existe = (r: Rarete) => (parRarete.get(r.nom)?.length ?? 0) > 0;
  const avecCartes = (raretes: Rarete[]) => {
    const restantes = raretes.filter(existe);
    return restantes.length > 0 ? restantes : config.raretes.filter(existe);
  };
  if (!config.raretes.some(existe)) {
    throw new Error('Impossible de tirer un booster : aucune carte dans les raretés de data/boosters.json.');
  }

  const booster: CarteTiree<C>[] = [];
  for (let i = 0; i < config.cartes_par_booster; i++) {
    const derniereCarte = i === config.cartes_par_booster - 1;
    const raretes = avecCartes(derniereCarte && garanti && config.garantie ? raretesGaranties(config) : config.raretes);
    const rarete = tirerRarete(raretes, derniereCarte, aleatoire);
    booster.push({ carte: choisir(parRarete.get(rarete)!, aleatoire), rarete });
  }
  return booster;
}

// Générateur pseudo-aléatoire à graine (mulberry32), pour des tirages reproductibles.
export function aleatoireAvecGraine(graine: number): Aleatoire {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
