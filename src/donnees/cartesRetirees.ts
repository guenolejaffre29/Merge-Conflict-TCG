// Cartes retirées du jeu (GornSoup, 2026-12-04). Elles ne sont plus dans data/cartes/ ; elles
// restent dans le Figma. Leur identifiant reste réservé : une sauvegarde (collection, deck), une
// carte modifiée en ligne ou une nouvelle carte de l'éditeur qui le porte est ignorée ou renommée,
// pour qu'elles ne reviennent pas par un autre chemin.
export const CARTES_RETIREES: ReadonlySet<string> = new Set([
  'tuffigo',
  'tuffigo-en-arret',
  'lemonnier',
  'ndreveloarisoa',
  'le-sommier',
  'raut-en-cdi',
  'reda',
  'samuel',
]);

export function estRetiree(idCarte: string): boolean {
  return CARTES_RETIREES.has(idCarte);
}
