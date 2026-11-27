// God packs (GornSoup, 2026-11-27), en logique pure.
//
// Après `boosters_sans_rare` boosters d'affilée sans aucune carte `rarete_min` ou plus rare
// (Alternative, Alternative Full Art, Secrète, Légendaire), tous ouverts dans les `heures`
// dernières heures, le booster suivant est un god pack : chacune de ses cartes est tirée avec
// les chances de `god_pack.raretes` de data/boosters.json (Alternative Full Art 75 %, Secrète 15 %,
// Légendaire 10 %). Un admin peut aussi en demander un (Compte > Réglages) : il sort au booster suivant.

import type { Boosters, GodPack } from "../donnees";
import { Aleatoire, CarteTirable, CarteTiree, tirerRarete } from "./tirage";

const HEURE = 60 * 60 * 1000;

// Vrai si le booster contient une carte de `rarete_min` ou plus rare.
export function contientAlternativeOuPlus(
  booster: { rarete: string }[],
  config: Boosters,
): boolean {
  if (!config.god_pack) return false;
  const noms = config.raretes.map((r) => r.nom);
  const seuil = noms.indexOf(config.god_pack.rarete_min);
  return booster.some((c) => noms.indexOf(c.rarete) >= seuil);
}

// Boosters sans rareté de la série en cours encore dans la fenêtre (les plus vieux sortent).
export function boostersRecents(
  sansAlternative: number[],
  maintenant: number,
  godPack: GodPack,
): number[] {
  const depuis = maintenant - godPack.heures * HEURE;
  return sansAlternative.filter((t) => t > depuis && t <= maintenant);
}

// Après une ouverture : une carte Alternative ou plus (donc tout god pack) remet la série à zéro,
// sinon le booster s'ajoute à la série (dates en millisecondes).
export function noterPourGodPack(
  sansAlternative: number[],
  booster: { rarete: string }[],
  maintenant: number,
  config: Boosters,
): number[] {
  if (!config.god_pack || contientAlternativeOuPlus(booster, config)) return [];
  return [
    ...boostersRecents(sansAlternative, maintenant, config.god_pack),
    maintenant,
  ];
}

// Le prochain booster est-il un god pack ?
export function prochainEstGodPack(
  etat: { sansAlternative: number[]; godPackDemande: boolean },
  maintenant: number,
  config: Boosters,
): boolean {
  if (!config.god_pack) return false;
  return (
    etat.godPackDemande ||
    boostersRecents(etat.sansAlternative, maintenant, config.god_pack).length >=
      config.god_pack.boosters_sans_rare
  );
}

// Tire un god pack : chaque carte avec les chances de `god_pack.raretes` (les raretés sans carte sont sautées).
export function tirerGodPack<C extends CarteTirable>(
  cartes: C[],
  config: Boosters,
  aleatoire: Aleatoire = Math.random,
): CarteTiree<C>[] {
  if (!config.god_pack)
    throw new Error('Pas de "god_pack" dans data/boosters.json.');
  const raretes = config.god_pack.raretes
    .map((r) => ({
      nom: r.nom,
      chance: r.chance,
      chance_derniere_carte: r.chance,
    }))
    .filter(
      (r) => r.chance > 0 && cartes.some((c) => c.raretes.includes(r.nom)),
    );
  if (raretes.length === 0)
    throw new Error(
      "Impossible de tirer un god pack : aucune carte dans ses raretés.",
    );
  return Array.from({ length: config.cartes_par_booster }, () => {
    const rarete = tirerRarete(raretes, false, aleatoire);
    const possibles = cartes.filter((c) => c.raretes.includes(rarete));
    return {
      carte: possibles[Math.floor(aleatoire() * possibles.length)],
      rarete,
    };
  });
}
