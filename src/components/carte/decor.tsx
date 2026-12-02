// Décors des cartes, d'après les modèles du fichier Figma (page Modèles) : formes rondes des
// communes et alternatives, ciel étoilé et éclats des secrètes et créateurs, reflets.
// Tout est dessiné dans le repère du fond de la carte Figma (594 × 844) et étiré à la taille voulue.

import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { StyleRarete } from '../../theme/theme';

const L = 594;
const H = 844;

function useIdSvg(prefixe: string): string {
  return prefixe + useId().replace(/[^a-zA-Z0-9]/g, '');
}

// Hasard reproductible (même graine que dans Figma) : les étoiles sont toujours au même endroit.
function etoiles(nombre: number, graine: number): { x: number; y: number; r: number; o: number }[] {
  let s = graine;
  const suivant = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  return Array.from({ length: nombre }, () => ({
    x: suivant() * L,
    y: suivant() * H,
    r: 0.5 + suivant() * 1.5,
    o: 0.25 + suivant() * 0.7,
  }));
}

const ETOILES_SECRETE = etoiles(70, 7);
const ETOILES_LEGENDAIRE = etoiles(130, 7);

// Éclats à quatre branches : [x, y, taille].
const ECLATS_SECRETE: [number, number, number][] = [
  [60, 150, 40],
  [520, 170, 24],
  [470, 420, 40],
  [90, 470, 24],
  [300, 140, 15],
  [540, 545, 15],
  [520, 545, 24],
  [250, 520, 15],
  [400, 260, 24],
];
const ECLATS_LEGENDAIRE: [number, number, number][] = [
  ...ECLATS_SECRETE,
  [150, 300, 24],
  [560, 320, 15],
  [200, 180, 15],
  [380, 545, 40],
  [30, 250, 15],
  [480, 120, 24],
];
const COULEURS_ECLATS_SECRETE = ['#FBE7A1', '#FFFFFF'];
const COULEURS_ECLATS_LEGENDAIRE = ['#FFFFFF', '#FBE7A1', '#A8F7FF', '#FFC2F0'];

function cheminEclat(x: number, y: number, t: number): string {
  const c = t * 0.14;
  return `M${x} ${y - t / 2} Q${x + c} ${y - c} ${x + t / 2} ${y} Q${x + c} ${y + c} ${x} ${y + t / 2} Q${x - c} ${y + c} ${x - t / 2} ${y} Q${x - c} ${y - c} ${x} ${y - t / 2} Z`;
}

// Fond décoré, sous le contenu de la carte.
export function FondDecor({ style }: { style: StyleRarete }) {
  const id = useIdSvg('decor');
  const { decor } = style;
  if (!decor) return null;
  const legendaire = decor === 'etoilesLegendaire';
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" pointerEvents="none">
      <Defs>
        <RadialGradient id={`${id}n1`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={legendaire ? '#FF4FC8' : '#7B2FA0'} stopOpacity={legendaire ? 0.5 : 0.55} />
          <Stop offset="1" stopColor={legendaire ? '#FF4FC8' : '#7B2FA0'} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={`${id}n2`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#3FB8FF" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#3FB8FF" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {decor === 'formes' ? (
        <G fill="#4A1245">
          <Circle cx={30} cy={0} r={150} opacity={0.1} />
          <Circle cx={90} cy={-10} r={110} opacity={0.07} />
          <Circle cx={550} cy={770} r={130} opacity={0.1} />
        </G>
      ) : null}
      {decor === 'formesOr' ? (
        <G fill="none" stroke="#E3B347" strokeWidth={3} opacity={0.22}>
          <Circle cx={30} cy={0} r={150} />
          <Circle cx={90} cy={-10} r={110} />
          <Circle cx={550} cy={770} r={130} />
        </G>
      ) : null}
      {decor === 'etoiles' || legendaire ? (
        <>
          <Circle cx={130} cy={330} r={260} fill={`url(#${id}n1)`} />
          {legendaire ? <Circle cx={470} cy={590} r={240} fill={`url(#${id}n2)`} /> : null}
          {(legendaire ? ETOILES_LEGENDAIRE : ETOILES_SECRETE).map((e, i) => (
            <Circle key={i} cx={e.x} cy={e.y} r={e.r} fill="#FFFFFF" opacity={e.o} />
          ))}
        </>
      ) : null}
    </Svg>
  );
}

// Éclats et reflets en diagonale des raretés secrètes, par-dessus le contenu de la carte.
export function Eclats({ style }: { style: StyleRarete }) {
  const id = useIdSvg('eclats');
  const legendaire = style.decor === 'etoilesLegendaire';
  if (style.decor !== 'etoiles' && !legendaire) return null;
  const eclats = legendaire ? ECLATS_LEGENDAIRE : ECLATS_SECRETE;
  const teintes = legendaire ? COULEURS_ECLATS_LEGENDAIRE : COULEURS_ECLATS_SECRETE;
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" pointerEvents="none">
      <Defs>
        <LinearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.3} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      {/* Reflets en diagonale placés comme dans le Figma (« Rare – reflet diagonal ») : dans le
          coin en haut à gauche, hors du visage (GornSoup, 2026-12-02). */}
      <G transform={`rotate(32 ${L / 2} ${H / 2})`}>
        <Rect x={-153} y={-400} width={150} height={1700} fill={`url(#${id}r)`} />
        {legendaire ? <Rect x={-68} y={-400} width={70} height={1700} fill={`url(#${id}r)`} /> : null}
      </G>
      {eclats.map(([x, y, t], i) => (
        <Path key={i} d={cheminEclat(x, y, t)} fill={teintes[i % teintes.length]} opacity={0.9} />
      ))}
    </Svg>
  );
}

// Liseré du fond (or, ou prismatique pour les créateurs).
export function ContourCorps({ style, epaisseur }: { style: StyleRarete; epaisseur: number }) {
  const id = useIdSvg('contour');
  if (!style.contourCorps) return null;
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          {style.contourCorps.map((c, i, tout) => (
            <Stop key={i} offset={i / (tout.length - 1)} stopColor={c} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect
        x={epaisseur / 2}
        y={epaisseur / 2}
        width={L - epaisseur}
        height={H - epaisseur}
        rx={20}
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth={epaisseur}
      />
    </Svg>
  );
}

// Couleur hexadécimale avec une opacité.
export function avecOpacite(hex: string, opacite: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${opacite})`;
}
