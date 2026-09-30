// Petits dessins vectoriels partagés par les cartes et le booster.

import { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';

const CHEMIN_COEUR =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';

// Identifiant unique pour les dégradés SVG : sur le web, deux dessins ne doivent pas partager un id.
function useIdSvg(prefixe: string): string {
  return prefixe + useId().replace(/[^a-zA-Z0-9]/g, '');
}

// Cœur plein, en dégradé de deux couleurs, avec un contour clair.
export function Coeur({ taille, haut, bas, contour }: { taille: number; haut: string; bas: string; contour: string }) {
  const id = useIdSvg('coeur');
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={haut} />
          <Stop offset="1" stopColor={bas} />
        </LinearGradient>
      </Defs>
      <Path d={CHEMIN_COEUR} fill={`url(#${id})`} stroke={contour} strokeWidth={1} />
    </Svg>
  );
}

// Emblème du jeu : deux branches qui fusionnent, comme dans git.
export function IconeMerge({ taille, couleur }: { taille: number; couleur: string }) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24" fill="none">
      <G stroke={couleur} strokeWidth={1.8} strokeLinecap="round">
        <Path d="M7 7.5v9" />
        <Path d="M7 9c0 4 4 5 8.5 5" />
        <Circle cx={7} cy={5} r={2.4} />
        <Circle cx={7} cy={19} r={2.4} />
        <Circle cx={18} cy={14} r={2.4} />
      </G>
    </Svg>
  );
}

// Rayures diagonales, pour le dos des cartes et le paquet.
export function Rayures({
  couleur,
  ecart = 14,
  opacite = 0.18,
}: {
  couleur: string;
  ecart?: number;
  opacite?: number;
}) {
  const id = useIdSvg('rayures');
  return (
    <Svg width="100%" height="100%" style={{ position: 'absolute' }}>
      <Defs>
        <Pattern id={id} width={ecart} height={ecart} patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <Rect x={0} y={0} width={ecart / 2} height={ecart} fill={couleur} opacity={opacite} />
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

// Bord cranté d'un sachet de booster (en haut ou en bas).
export function BordCrante({
  largeur,
  hauteur,
  couleur,
  bas = false,
}: {
  largeur: number;
  hauteur: number;
  couleur: string;
  bas?: boolean;
}) {
  const dents = Math.max(8, Math.round(largeur / 9));
  const pas = largeur / dents;
  let d = bas ? `M0 0 H${largeur} V${hauteur * 0.4}` : `M0 ${hauteur} H${largeur} V${hauteur * 0.6}`;
  for (let i = dents; i > 0; i--) {
    const x = i * pas;
    d += bas
      ? ` L${x - pas / 2} ${hauteur} L${x - pas} ${hauteur * 0.4}`
      : ` L${x - pas / 2} 0 L${x - pas} ${hauteur * 0.6}`;
  }
  d += ' Z';
  return (
    <Svg width={largeur} height={hauteur}>
      <Path d={d} fill={couleur} />
    </Svg>
  );
}
