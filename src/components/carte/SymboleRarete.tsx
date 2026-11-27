// Logo de rareté, en bas à gauche des cartes, comme dans le Figma (choix de GornSoup, 2026-11-27) :
// rond (Commune), losange (Holographique), triangle (Full Art), étoile à cinq branches
// (Alternative), deux étoiles (Alternative Full Art), trois petites étoiles dorées en pyramide
// (Secrète), petit dragon enroulé (Légendaire).

import Svg, { Circle, G, Path, Polygon } from 'react-native-svg';

const OR = '#F0C75A';

// Étoile à 5 branches de rayon 1 centrée en (0, 0), pointe en haut.
function etoile(cx: number, cy: number, r: number): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rayon = i % 2 === 0 ? r : r * 0.45;
    points.push(`${(cx + rayon * Math.cos(a)).toFixed(2)},${(cy + rayon * Math.sin(a)).toFixed(2)}`);
  }
  return points.join(' ');
}

// Dragon enroulé sur lui-même (repère 100 × 100) : corps en spirale, tête, aile, piques.
const DRAGON_CORPS = 'M60 32 C34 24 18 42 22 62 C26 82 52 90 68 78 C80 68 77 50 63 46 C52 43 45 52 49 60 C52 65 58 63 58 58';
const DRAGON_TETE = 'M52 38 L56 20 L66 11 L78 11 L96 17 L80 21 L94 28 L76 28 L68 36 Z M70 17 A2.6 2.6 0 1 0 70.01 17 Z';
const DRAGON_RESTE =
  'M64 13 L56 1 L71 10 Z M36 34 L24 4 L21 19 L10 9 L12 25 L1 21 L10 38 L26 46 Z M18 56 L6 58 L18 64 Z M21 71 L10 78 L24 77 Z M32 83 L27 95 L38 87 Z';

// Largeur du logo pour une hauteur donnée (les deux étoiles prennent deux fois la place).
export function largeurSymbole(rarete: string, taille: number): number {
  return rarete === 'Alternative Full Art' ? taille * 2.1 : taille;
}

export function SymboleRarete({ rarete, taille, couleur }: { rarete: string; taille: number; couleur: string }) {
  const largeur = largeurSymbole(rarete, taille);
  let dessin;
  switch (rarete) {
    case 'Commune':
      dessin = <Circle cx={12} cy={12} r={8.5} fill={couleur} />;
      break;
    case 'Holographique':
      dessin = <Polygon points="12,2 22,12 12,22 2,12" fill={couleur} />;
      break;
    case 'Full Art':
      dessin = <Polygon points="12,3 22,21 2,21" fill={couleur} />;
      break;
    case 'Alternative':
      dessin = <Polygon points={etoile(12, 13, 11)} fill={couleur} />;
      break;
    case 'Alternative Full Art':
      dessin = (
        <>
          <Polygon points={etoile(12, 13, 11)} fill={couleur} />
          <Polygon points={etoile(38.4, 13, 11)} fill={couleur} />
        </>
      );
      break;
    case 'Secrète':
      // Trois petites étoiles en pyramide.
      dessin = (
        <>
          <Polygon points={etoile(12, 6.5, 6.2)} fill={OR} />
          <Polygon points={etoile(5.8, 17.3, 6.2)} fill={OR} />
          <Polygon points={etoile(18.2, 17.3, 6.2)} fill={OR} />
        </>
      );
      break;
    case 'Légendaire':
      dessin = (
        <G transform="scale(0.24)">
          <Path d={DRAGON_CORPS} fill="none" stroke={OR} strokeWidth={11} strokeLinecap="round" />
          <Path d={DRAGON_TETE} fill={OR} fillRule="evenodd" />
          <Path d={DRAGON_RESTE} fill={OR} />
        </G>
      );
      break;
    default:
      dessin = <Circle cx={12} cy={12} r={8.5} fill={couleur} />;
  }
  return (
    <Svg width={largeur} height={taille} viewBox={`0 0 ${(24 * largeur) / taille} 24`}>
      {dessin}
    </Svg>
  );
}
