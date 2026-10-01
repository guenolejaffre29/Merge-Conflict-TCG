import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useId, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  Line,
  LinearGradient as Degrade,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';

type Props = {
  largeur?: number;
  // De 0 à 1 : la bande du haut se détache quand on déchire le sachet.
  dechirure?: Animated.Value;
};

// Le sachet est dessiné comme la face avant du booster dans Figma (« Booster – Face avant », 640 × 1080).
const L = 640;
const H = 1080;
export const FORMAT_PAQUET = H / L;
// Hauteur de la bande qui part à la déchirure : juste sous la ligne « Ouvrir ici ».
const BANDE = 100;
// Hauteur de la ligne pointillée « Ouvrir ici », en part de la hauteur du sachet.
export const LIGNE_OUVERTURE = 96 / H;

// Contour du sachet : bords crantés en haut et en bas (dents de 10 px).
function contour(): string {
  const pas = 20;
  let d = 'M0 10';
  for (let x = 0; x < L; x += pas) d += ` L${x + pas / 2} 0 L${x + pas} 10`;
  d += ` L${L} ${H - 10}`;
  for (let x = L; x > 0; x -= pas) d += ` L${x - pas / 2} ${H} L${x - pas} ${H - 10}`;
  return d + ' Z';
}
const CONTOUR = contour();

// Bandes en diagonale (45°), entre les droites x + y = debut et x + y = fin.
const BANDES: { debut: number; fin: number; couleur: string; opacite: number }[] = [
  { debut: 700, fin: 880, couleur: '#A3509B', opacite: 0.5 },
  { debut: 960, fin: 1140, couleur: '#8E2A85', opacite: 0.5 },
  { debut: 1180, fin: 1360, couleur: '#C99BC4', opacite: 0.22 },
];
const bande = (a: number, b: number) => `${a},0 ${b},0 ${b - H},${H} ${a - H},${H}`;
const STRIES = Array.from({ length: L / 8 }, (_, i) => i * 8 + 3);

function Sachet() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${L} ${H}`}>
      <Defs>
        <Degrade id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#6A1A63" />
          <Stop offset="1" stopColor="#3F0E3A" />
        </Degrade>
        <ClipPath id={`${id}c`}>
          <Rect x={0} y={70} width={L} height={H - 140} />
        </ClipPath>
      </Defs>
      <Path d={CONTOUR} fill={`url(#${id}f)`} />
      {/* Sertissages striés du haut et du bas */}
      <Rect x={0} y={0} width={L} height={70} fill="#2E0A2A" opacity={0.35} />
      <Rect x={0} y={H - 70} width={L} height={70} fill="#2E0A2A" opacity={0.35} />
      <G stroke="#FFFFFF" strokeOpacity={0.08} strokeWidth={2}>
        {STRIES.map((x) => (
          <Line key={`h${x}`} x1={x} y1={10} x2={x} y2={60} />
        ))}
        {STRIES.map((x) => (
          <Line key={`b${x}`} x1={x} y1={H - 60} x2={x} y2={H - 10} />
        ))}
      </G>
      <G clipPath={`url(#${id}c)`}>
        {BANDES.map((b) => (
          <Polygon key={b.debut} points={bande(b.debut, b.fin)} fill={b.couleur} opacity={b.opacite} />
        ))}
      </G>
      <Line x1={40} y1={96} x2={600} y2={96} stroke="#EEDDEB" strokeOpacity={0.45} strokeWidth={2} strokeDasharray="8 8" />
      {/* Emblème : deux branches qui fusionnent */}
      <G transform="translate(270 392)">
        <Path d="M30 20 V100" stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" />
        <Path d="M30 100 C30 70 60 70 90 50" stroke="#C99BC4" strokeWidth={9} strokeLinecap="round" fill="none" />
        <Circle cx={30} cy={16} r={14} fill="#5C1556" stroke="#FFFFFF" strokeWidth={7} />
        <Circle cx={30} cy={104} r={14} fill="#A3509B" stroke="#FFFFFF" strokeWidth={7} />
        <Circle cx={92} cy={46} r={14} fill="#5C1556" stroke="#C99BC4" strokeWidth={7} />
      </G>
    </Svg>
  );
}

// Sachet de booster, d'après la maquette Figma : aluminium violet, sertissages striés, bandes en
// diagonale, logo au centre. La bande du haut part quand on déchire le sachet.
export function Paquet({ largeur = 220, dechirure }: Props) {
  const f = largeur / L;
  const hauteur = largeur * FORMAT_PAQUET;
  const [reflet] = useState(() => new Animated.Value(0));
  const [zero] = useState(() => new Animated.Value(0));
  const tirage = dechirure ?? zero;

  // Reflet de lumière qui balaie le sachet.
  useEffect(() => {
    const boucle = Animated.loop(
      Animated.sequence([
        Animated.timing(reflet, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        Animated.delay(1400),
        Animated.timing(reflet, { toValue: 0, duration: 0, useNativeDriver: false }),
      ]),
    );
    boucle.start();
    return () => boucle.stop();
  }, [reflet]);

  const bandeStyle = {
    opacity: tirage.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
    transform: [
      { translateY: tirage.interpolate({ inputRange: [0, 1], outputRange: [0, -70 * f * 3] }) },
      { translateX: tirage.interpolate({ inputRange: [0, 1], outputRange: [0, 40 * f * 3] }) },
      { rotate: tirage.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '14deg'] }) },
    ],
  };
  const texte = (taille: number) => ({ fontSize: Math.max(5, taille * f) });

  return (
    <View style={[styles.paquet, { width: largeur, height: hauteur }]}>
      {/* Corps du sachet, sous la ligne d'ouverture */}
      <View style={[styles.morceau, { top: BANDE * f, height: hauteur - BANDE * f }]}>
        <View style={{ width: largeur, height: hauteur, marginTop: -BANDE * f }}>
          <Sachet />
        </View>
      </View>
      {/* Bande du haut, qui part à la déchirure */}
      <Animated.View style={[styles.morceau, { top: 0, height: BANDE * f }, bandeStyle]}>
        <View style={{ width: largeur, height: hauteur }}>
          <Sachet />
        </View>
      </Animated.View>

      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.centre]}>
        <Text style={[styles.ouvrir, texte(11), { position: 'absolute', top: 104 * f, letterSpacing: 2 * f }]}>
          OUVRIR ICI
        </Text>
        <View style={[styles.centre, { marginTop: 270 * f }]}>
          <Text style={[styles.logo, texte(82), { lineHeight: 80 * f }]}>MERGE</Text>
          <Text style={[styles.logo, texte(82), { lineHeight: 80 * f }]}>CONFLICT</Text>
          <Text style={[styles.tcg, texte(16), { marginTop: 14 * f, letterSpacing: 6 * f }]}>TRADING CARD GAME</Text>
        </View>
        <View style={[styles.infos, { top: 930 * f, left: 48 * f, right: 48 * f }]}>
          {['5 CARTES', 'ÉDITION 1'].map((t) => (
            <View key={t} style={[styles.pastille, { borderRadius: 8 * f, paddingHorizontal: 14 * f, paddingVertical: 8 * f }]}>
              <Text style={[styles.pastilleTexte, texte(14), { letterSpacing: 1.4 * f }]}>{t}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Reflet qui balaie l'aluminium */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.coupe]}>
        <Animated.View
          style={[
            styles.reflet,
            {
              width: largeur * 0.55,
              transform: [
                { translateX: reflet.interpolate({ inputRange: [0, 1], outputRange: [-largeur, largeur * 1.4] }) },
                { rotate: '20deg' },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  paquet: {
    filter: 'drop-shadow(0px 12px 18px rgba(26,0,20,0.55))',
  },
  morceau: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  coupe: {
    overflow: 'hidden',
  },
  ouvrir: {
    color: '#EEDDEB',
    opacity: 0.6,
    fontWeight: '600',
  },
  logo: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: -1,
  },
  tcg: {
    color: '#C99BC4',
    fontWeight: '700',
  },
  infos: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  pastille: {
    backgroundColor: 'rgba(46,10,42,0.55)',
  },
  pastilleTexte: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  reflet: {
    position: 'absolute',
    top: -60,
    bottom: -60,
  },
});
