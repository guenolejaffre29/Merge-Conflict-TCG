import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

export type Groupe = { couleur: string; part: number };

// Décor de la page principale : un hémicycle vu de face, dont les sièges sont colorés
// comme une répartition des groupes, ici la part de chaque rareté dans les boosters.
export function Hemicycle({ largeur, hauteur, groupes }: { largeur: number; hauteur: number; groupes: Groupe[] }) {
  const cx = largeur / 2;
  // Sur un écran étroit, les gradins débordent sur les côtés pour rester visibles autour du sachet.
  const rayonMax = Math.min(Math.max(largeur / 2 - 4, largeur * 0.72), hauteur * 0.8 - 8);
  // Le pied de l'hémicycle reste vers le milieu du sachet sur un écran haut.
  const cy = Math.min(hauteur * 0.8, hauteur * 0.5 + rayonMax * 0.5);
  const rangees = 7;
  const rayonMin = rayonMax * 0.42;
  const sieges = repartir(placer(cx, cy, rayonMin, rayonMax, rangees), groupes);
  return (
    <Svg width={largeur} height={hauteur} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      <Defs>
        <RadialGradient id="lumiere" cx="50%" cy="62%" rx="50%" ry="48%">
          <Stop offset="0" stopColor="#6E2F8E" stopOpacity="0.32" />
          <Stop offset="1" stopColor="#160920" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Path d={`M0 0H${largeur}V${hauteur}H0Z`} fill="url(#lumiere)" />
      {/* Les gradins : un filet par rangée, le premier et le dernier en or. */}
      {Array.from({ length: rangees + 1 }, (_, i) => {
        const r = rayonMin - 8 + ((rayonMax - rayonMin + 16) * i) / rangees;
        const bord = i === 0 || i === rangees;
        return (
          <Path
            key={i}
            d={`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`}
            stroke={bord ? 'rgba(216,169,59,0.35)' : 'rgba(230,220,238,0.06)'}
            strokeWidth={1}
            fill="none"
          />
        );
      })}
      {/* Ligne du perchoir sous l'hémicycle. */}
      <Path d={`M${cx - rayonMax - 8} ${cy}H${cx + rayonMax + 8}`} stroke="rgba(216,169,59,0.35)" strokeWidth={1} />
      {sieges.map((s, i) => (
        <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.couleur} opacity={0.55} />
      ))}
    </Svg>
  );
}

type Siege = { x: number; y: number; r: number; angle: number };

// Sièges en rangées concentriques, plus nombreux vers l'extérieur, rangés de gauche à droite.
function placer(cx: number, cy: number, rayonMin: number, rayonMax: number, rangees: number): Siege[] {
  const ecart = (rayonMax - rayonMin) / (rangees - 1);
  const r = Math.max(1.2, Math.min(3.2, ecart * 0.3));
  const sieges: Siege[] = [];
  for (let i = 0; i < rangees; i++) {
    const rayon = rayonMin + ecart * i;
    const nombre = Math.max(4, Math.floor((Math.PI * rayon) / (r * 3.4)));
    for (let k = 0; k < nombre; k++) {
      const angle = Math.PI + (Math.PI * (k + 0.5)) / nombre;
      sieges.push({ x: cx + rayon * Math.cos(angle), y: cy + rayon * Math.sin(angle), r, angle });
    }
  }
  return sieges.sort((a, b) => a.angle - b.angle);
}

// Chaque groupe prend sa part des sièges, de gauche à droite ; au moins un siège chacun.
function repartir(sieges: Siege[], groupes: Groupe[]) {
  const total = groupes.reduce((s, g) => s + g.part, 0) || 1;
  const nombres = groupes.map((g) => Math.max(1, Math.round((g.part / total) * sieges.length)));
  // Les arrondis sont rattrapés sur le plus grand groupe.
  const plusGrand = nombres.indexOf(Math.max(...nombres));
  nombres[plusGrand] += sieges.length - nombres.reduce((s, n) => s + n, 0);
  const resultat: (Siege & { couleur: string })[] = [];
  let g = 0;
  let pris = 0;
  for (const siege of sieges) {
    while (g < groupes.length - 1 && pris >= nombres[g]) {
      g++;
      pris = 0;
    }
    resultat.push({ ...siege, couleur: groupes[g]?.couleur ?? '#FFFFFF' });
    pris++;
  }
  return resultat;
}
