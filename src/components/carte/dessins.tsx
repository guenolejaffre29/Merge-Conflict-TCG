// Petits dessins vectoriels partagés par les cartes et le booster.

import { createElement, useId } from 'react';
import { Platform } from 'react-native';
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

// Silhouette de prof (buste), pour la place réservée à l'illustration d'un personnage.
export function Silhouette({ taille, couleur, opacite = 1 }: { taille: number; couleur: string; opacite?: number }) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 100 100" opacity={opacite}>
      <Circle cx={50} cy={36} r={19} fill={couleur} />
      <Path d="M12 100c0-22 17-38 38-38s38 16 38 38z" fill={couleur} />
      {/* Col de chemise */}
      <Path d="M40 64l10 12 10-12" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={3} strokeLinejoin="round" />
    </Svg>
  );
}

// Étoile à quatre branches et cercles, pour la place réservée à l'illustration d'un sort.
export function Etincelle({ taille, couleur, opacite = 1 }: { taille: number; couleur: string; opacite?: number }) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 100 100" opacity={opacite}>
      <Circle cx={50} cy={50} r={40} fill="none" stroke={couleur} strokeWidth={1.5} strokeDasharray="3 5" />
      <Circle cx={50} cy={50} r={30} fill="none" stroke={couleur} strokeWidth={1} />
      <Path d="M50 14 L56 44 L86 50 L56 56 L50 86 L44 56 L14 50 L44 44 Z" fill={couleur} />
      <Path d="M78 20 L80 27 L87 29 L80 31 L78 38 L76 31 L69 29 L76 27 Z" fill={couleur} />
      <Path d="M24 68 L25.5 73 L30 74.5 L25.5 76 L24 81 L22.5 76 L18 74.5 L22.5 73 Z" fill={couleur} />
    </Svg>
  );
}

// Icônes des catégories de sorts.
const CHEMINS_CATEGORIE: Record<string, string> = {
  // Barres d'une moyenne
  moyenne: 'M4 20h16 M6 20v-6 M11 20V8 M16 20v-9',
  // Éclair : les actions du tour
  actions: 'M13 2L5 13h6l-1 9 8-11h-6z',
  // Cible : les bancs adverses
  bancs_adverses: 'M12 3a9 9 0 1 0 0.01 0z M12 8a4 4 0 1 0 0.01 0z M12 1v5 M12 18v5 M1 12h5 M18 12h5',
  // Bouclier : ses propres bancs
  ses_bancs: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z',
  // Étoile : le reste
  autres: 'M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z',
};

export function IconeCategorie({ categorie, taille, couleur }: { categorie: string; taille: number; couleur: string }) {
  const plein = categorie === 'actions' || categorie === 'ses_bancs' || categorie === 'autres';
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24">
      <Path
        d={CHEMINS_CATEGORIE[categorie] ?? CHEMINS_CATEGORIE.autres}
        fill={plein ? couleur : 'none'}
        stroke={couleur}
        strokeWidth={plein ? 1 : 2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// Motif de points, pour le fond des places réservées aux illustrations.
export function Points({ couleur, ecart = 12, opacite = 0.2 }: { couleur: string; ecart?: number; opacite?: number }) {
  const id = useIdSvg('points');
  return (
    <Svg width="100%" height="100%" style={{ position: 'absolute' }}>
      <Defs>
        <Pattern id={id} width={ecart} height={ecart} patternUnits="userSpaceOnUse">
          <Circle cx={ecart / 2} cy={ecart / 2} r={Math.max(0.6, ecart / 12)} fill={couleur} opacity={opacite} />
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

// Rayons de lumière partant du centre, derrière la carte vedette du booster.
export function Rayons({ taille, couleur, nombre = 16, opacite = 0.14 }: {
  taille: number;
  couleur: string;
  nombre?: number;
  opacite?: number;
}) {
  if (Platform.OS === 'web') return <RayonsCanevas taille={taille} couleur={couleur} nombre={nombre} opacite={opacite} />;
  const r = taille / 2;
  const angle = Math.PI / nombre;
  const chemins = Array.from({ length: nombre }, (_, i) => {
    const a = (i * 2 * Math.PI) / nombre;
    const x1 = r + r * Math.cos(a - angle / 2);
    const y1 = r + r * Math.sin(a - angle / 2);
    const x2 = r + r * Math.cos(a + angle / 2);
    const y2 = r + r * Math.sin(a + angle / 2);
    return `M${r} ${r} L${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
  });
  return (
    <Svg width={taille} height={taille} opacity={opacite}>
      <Path d={chemins.join(' ')} fill={couleur} />
    </Svg>
  );
}

// Sur le web, les rayons sont peints dans un petit canevas que la carte graphique étire. En SVG,
// Chrome peignait le calque qui tourne à la pleine définition de l'écran : sur un téléphone très
// dense (3,75 px réels par px), 3 400 × 3 400 px, soit 45 Mo de mémoire graphique pour un seul
// calque (environ 170 Mo pour la couronne des cartes Créateur). Au-delà de son budget (128 Mo
// conseillés, 256 au plus), Chrome laissait des morceaux d'écran sans les peindre : bas de la carte,
// texte et bouton qui disparaissaient une image sur deux (mesuré sur le téléphone de GornSoup).
// Les rayons sont flous et transparents : 512 px de côté suffisent, l'image reste la même.
const COTE_CANEVAS = 512;

function RayonsCanevas({ taille, couleur, nombre, opacite }: { taille: number; couleur: string; nombre: number; opacite: number }) {
  // Peint au montage, et de nouveau si la couleur ou le nombre de rayons change.
  const peindre = (canevas: HTMLCanvasElement | null) => {
    const c = canevas?.getContext('2d');
    if (!c) return;
    const r = COTE_CANEVAS / 2;
    const angle = Math.PI / nombre;
    c.clearRect(0, 0, COTE_CANEVAS, COTE_CANEVAS);
    c.globalAlpha = opacite;
    c.fillStyle = couleur;
    c.beginPath();
    for (let i = 0; i < nombre; i++) {
      const a = (i * 2 * Math.PI) / nombre;
      c.moveTo(r, r);
      c.lineTo(r + r * Math.cos(a - angle / 2), r + r * Math.sin(a - angle / 2));
      c.lineTo(r + r * Math.cos(a + angle / 2), r + r * Math.sin(a + angle / 2));
      c.closePath();
    }
    c.fill();
  };
  return createElement('canvas', {
    ref: peindre,
    width: COTE_CANEVAS,
    height: COTE_CANEVAS,
    style: { width: taille, height: taille, display: 'block' },
  });
}
