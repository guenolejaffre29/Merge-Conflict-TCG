// Le sachet de la page principale mis en scène comme dans le fichier Figma (« Scène du booster ») :
// halo doré, rayons, dos de cartes en éventail derrière le sachet et estrade dorée dessous.
// Tout est placé dans un carré de 560 de côté (cotes du Figma), mis à l'échelle de `taille`.

import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient as SvgLineaire, Path, RadialGradient, Stop } from 'react-native-svg';

import { DosDeCarte } from '../carte/CarteVisuelle';

const COTE = 560;
// Le sachet fait 242 de large dans ce carré.
export const PART_DU_SACHET = 242 / COTE;

const RAYONS =
  'M305.29 0L309.597 285.577L411.317 18.6953L317.69 288.523L504.555 72.5262L324.288 294.059L573.758 155L328.595 301.518L610.581 256.169L330.09 310L610.581 363.831L328.595 318.482L573.758 465L324.288 325.941L504.555 547.474L317.69 331.477L411.317 601.305L309.597 334.423L305.29 620L300.984 334.423L199.264 601.305L292.89 331.477L106.026 547.474L286.293 325.941L36.8225 465L281.986 318.482L0 363.831L280.49 310L0 256.169L281.986 301.518L36.8225 155L286.293 294.059L106.026 72.5262L292.89 288.523L199.264 18.6953L300.984 285.577L305.29 0Z';

// Dos de cartes en éventail : centre (dans le carré de 560) et inclinaison.
const EVENTAIL = [
  { x: 155, y: 268, angle: -16 },
  { x: 405, y: 268, angle: 16 },
  { x: 212, y: 232, angle: -6 },
  { x: 348, y: 232, angle: 6 },
];
const DOS = { largeur: 189, hauteur: 264 };

export function SceneBooster({ taille, children }: { taille: number; children: ReactNode }) {
  const f = taille / COTE;
  return (
    <View style={{ width: taille, height: taille }}>
      <Svg width={taille} height={taille} viewBox={`0 0 ${COTE} ${COTE}`} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#F5D98A" stopOpacity={0.45} />
            <Stop offset="0.35" stopColor="#8B3FB2" stopOpacity={0.28} />
            <Stop offset="1" stopColor="#8B3FB2" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="rayons" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#F5D98A" stopOpacity={0.22} />
            <Stop offset="0.6" stopColor="#F5D98A" stopOpacity={0.05} />
            <Stop offset="1" stopColor="#F5D98A" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={280} cy={250} rx={260} ry={260} fill="url(#halo)" />
        <Path d={RAYONS} fill="url(#rayons)" opacity={0.9} transform="translate(-25.3 -50)" />
      </Svg>

      {EVENTAIL.map((d, i) => (
        <View
          key={i}
          pointerEvents="none"
          style={[
            styles.dos,
            {
              left: (d.x - DOS.largeur / 2) * f,
              top: (d.y - DOS.hauteur / 2) * f,
              borderRadius: 9 * f,
              transform: [{ rotate: `${d.angle}deg` }],
            },
          ]}
        >
          <DosDeCarte largeur={DOS.largeur * f} />
        </View>
      ))}

      <Svg width={taille} height={taille} viewBox={`0 0 ${COTE} ${COTE}`} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="estrade" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#D8A93B" stopOpacity={0.35} />
            <Stop offset="0.7" stopColor="#3B1450" stopOpacity={0.5} />
            <Stop offset="1" stopColor="#160920" stopOpacity={0} />
          </RadialGradient>
          <SvgLineaire id="bordEstrade" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#D8A93B" stopOpacity={0} />
            <Stop offset="0.5" stopColor="#F5D98A" stopOpacity={0.9} />
            <Stop offset="1" stopColor="#D8A93B" stopOpacity={0} />
          </SvgLineaire>
        </Defs>
        <Ellipse cx={280} cy={436} rx={190} ry={30} fill="#D8A93B" opacity={0.12} />
        <Ellipse cx={280} cy={436} rx={180} ry={23} fill="url(#estrade)" stroke="url(#bordEstrade)" strokeWidth={1.5} />
      </Svg>

      {/* Le sachet, centré comme dans Figma. */}
      <View style={[styles.sachet, { top: (234 - 409 / 2) * f, height: 409 * f }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  dos: {
    position: 'absolute',
    overflow: 'hidden',
    boxShadow: '0px 10px 24px rgba(0,0,0,0.55)',
  },
  sachet: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
