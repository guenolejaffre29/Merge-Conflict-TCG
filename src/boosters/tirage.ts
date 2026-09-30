// Tirage d'un booster, en logique pure (sans interface ni stockage).
//
// Modèle validé par le propriétaire :
// - la rareté « Secrète » donne une carte marquée secrète ;
// - les autres raretés (Commune, Holographique…) sont des finitions d'une
//   carte non secrète tirée au hasard (les sorts en font partie, provisoirement).

export type Rarete = {
  nom: string;
  chance: number;
  chance_derniere_carte: number;
};

export type ConfigBoosters = {
  cartes_par_booster: number;
  raretes: Rarete[];
};

export type CarteTirable = {
  nom: string;
  secrete: boolean;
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

export function tirerBooster<C extends CarteTirable>(
  cartes: C[],
  config: ConfigBoosters,
  aleatoire: Aleatoire = Math.random,
): CarteTiree<C>[] {
  const secretes = cartes.filter((carte) => carte.secrete);
  const normales = cartes.filter((carte) => !carte.secrete);
  if (normales.length === 0) {
    throw new Error('Impossible de tirer un booster : aucune carte non secrète.');
  }

  const booster: CarteTiree<C>[] = [];
  for (let i = 0; i < config.cartes_par_booster; i++) {
    const derniereCarte = i === config.cartes_par_booster - 1;
    const rarete = tirerRarete(config.raretes, derniereCarte, aleatoire);
    const secrete = rarete === RARETE_SECRETE && secretes.length > 0;
    booster.push({ carte: choisir(secrete ? secretes : normales, aleatoire), rarete });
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
