import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

// Décor de la scène du booster : un amphithéâtre vu de face (rangées en arc et places),
// avec un halo de projecteur au centre. C'est l'ambiance « cours en amphi » de l'IUT,
// comme l'hémicycle d'Hémicycle.
export function Amphi({ largeur, hauteur }: { largeur: number; hauteur: number }) {
  const cx = largeur / 2;
  const cy = hauteur * 0.62;
  const rangees = [0.34, 0.46, 0.58, 0.7, 0.82, 0.94].map((f) => f * Math.max(largeur, hauteur) * 0.62);
  return (
    <Svg width={largeur} height={hauteur} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      <Defs>
        <RadialGradient id="projecteur" cx="50%" cy="55%" rx="55%" ry="50%">
          <Stop offset="0" stopColor="#B65CE0" stopOpacity="0.45" />
          <Stop offset="0.45" stopColor="#6E2F8E" stopOpacity="0.18" />
          <Stop offset="1" stopColor="#160920" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Path d={`M0 0H${largeur}V${hauteur}H0Z`} fill="url(#projecteur)" />
      {rangees.map((r, i) => (
        // Les places de chaque rangée, de plus en plus nombreuses vers le haut.
        <Rangee
          key={r}
          cx={cx}
          cy={cy}
          r={r}
          debut={Math.PI * 1.08}
          fin={Math.PI * 1.92}
          places={9 + i * 3}
          paire={i % 2 === 0}
        />
      ))}
    </Svg>
  );
}

function Rangee({
  cx,
  cy,
  r,
  debut,
  fin,
  places,
  paire,
}: {
  cx: number;
  cy: number;
  r: number;
  debut: number;
  fin: number;
  places: number;
  paire: boolean;
}) {
  const x1 = cx + r * Math.cos(debut);
  const y1 = cy + r * Math.sin(debut);
  const x2 = cx + r * Math.cos(fin);
  const y2 = cy + r * Math.sin(fin);
  const sieges = Array.from({ length: places }, (_, k) => debut + ((fin - debut) * (k + 0.5)) / places);
  return (
    <>
      <Path
        d={`M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}`}
        stroke={paire ? 'rgba(245,217,138,0.18)' : 'rgba(230,220,238,0.09)'}
        strokeWidth={1}
        fill="none"
      />
      {sieges.map((a) => (
        <Circle
          key={a}
          cx={cx + (r - 6) * Math.cos(a)}
          cy={cy + (r - 6) * Math.sin(a)}
          r={1.6}
          fill={paire ? 'rgba(245,217,138,0.28)' : 'rgba(230,220,238,0.16)'}
        />
      ))}
    </>
  );
}
