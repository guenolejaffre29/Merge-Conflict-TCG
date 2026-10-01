// Position du pointeur dans une carte, ramenée entre -1 et 1 sur chaque axe (0 au centre).
// Sert à incliner la carte et à déplacer ses reflets (CarteInclinable).
export function inclinaison(px: number, py: number, largeur: number, hauteur: number): { x: number; y: number } {
  const borne = (v: number) => Math.max(-1, Math.min(1, v));
  if (largeur <= 0 || hauteur <= 0) return { x: 0, y: 0 };
  return { x: borne((px / largeur) * 2 - 1), y: borne((py / hauteur) * 2 - 1) };
}
