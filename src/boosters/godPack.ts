// God packs, en logique pure.
//
// Chaque booster a `god_pack.chance` % de chances d'être un god pack (0,1 %, GornSoup, 2026-12-03 ;
// avant : après 20 boosters sans Alternative ou plus en 24 h). Ses cartes sont alors tirées avec les
// chances de `god_pack.raretes` de data/boosters.json (Alternative Full Art 75 %, Secrète 15 %,
// Créateur 10 %). Un admin peut aussi en demander un (Compte > Réglages) : il sort au booster suivant.

import type { Boosters } from '../donnees';
import { Aleatoire, CarteTirable, CarteTiree, tirerRarete } from './tirage';

// Le booster qu'on ouvre est-il un god pack ? (tiré au sort à chaque appel)
export function prochainEstGodPack(
  etat: { godPackDemande: boolean },
  config: Boosters,
  aleatoire: Aleatoire = Math.random,
): boolean {
  if (!config.god_pack) return false;
  return etat.godPackDemande || aleatoire() * 100 < config.god_pack.chance;
}

// Tire un god pack : chaque carte avec les chances de `god_pack.raretes` (les raretés sans carte sont sautées).
export function tirerGodPack<C extends CarteTirable>(
  cartes: C[],
  config: Boosters,
  aleatoire: Aleatoire = Math.random,
): CarteTiree<C>[] {
  if (!config.god_pack) throw new Error('Pas de "god_pack" dans data/boosters.json.');
  const raretes = config.god_pack.raretes
    .map((r) => ({ nom: r.nom, chance: r.chance, chance_derniere_carte: r.chance }))
    .filter((r) => r.chance > 0 && cartes.some((c) => c.raretes.includes(r.nom)));
  if (raretes.length === 0) throw new Error('Impossible de tirer un god pack : aucune carte dans ses raretés.');
  return Array.from({ length: config.cartes_par_booster }, () => {
    const rarete = tirerRarete(raretes, false, aleatoire);
    const possibles = cartes.filter((c) => c.raretes.includes(rarete));
    return { carte: possibles[Math.floor(aleatoire() * possibles.length)], rarete };
  });
}
