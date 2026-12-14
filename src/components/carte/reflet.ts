// Bande de lumière du reflet, comme dans le Figma depuis le 2026-12-02 : deux bandes repoussées
// dans les coins (en haut à gauche, plus légère en bas à droite), pour ne plus passer sur le
// visage ou l'illustration au milieu de la carte (GornSoup). Sert aux personnages et aux sorts.
export const POSITIONS_REFLET = [0, 0.036, 0.125, 0.214, 0.787, 0.876, 0.965, 1] as const;
export function refletDansLesCoins(force: number) {
  const blanc = (a: number) => `rgba(255,255,255,${a})`;
  return [blanc(0), blanc(0), blanc(force), blanc(0), blanc(0), blanc(force * 0.65), blanc(0), blanc(0)] as const;
}
