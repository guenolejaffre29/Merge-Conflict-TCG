import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useId, useRef, useState } from 'react';
import { Animated, Easing, GestureResponderEvent, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  Line,
  LinearGradient as Degrade,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

type Props = {
  largeur?: number;
  // De 0 à 1 : la bande du haut se détache quand on déchire le sachet.
  dechirure?: Animated.Value;
  // Inclinaison maximale, en degrés : le sachet se balance tout seul et penche sous la souris ou le doigt.
  // 0 pour un sachet à plat.
  angle?: number;
};

const web = Platform.OS === 'web';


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
// Plis qui descendent des soudures du haut et remontent de celles du bas.
const PLIS = [
  'M40 72 Q52 110 46 150',
  'M150 72 Q140 100 158 128',
  'M330 72 Q342 96 334 118',
  'M498 72 Q486 108 500 140',
  'M600 72 Q588 120 598 168',
  `M60 ${H - 72} Q72 ${H - 120} 62 ${H - 160}`,
  `M230 ${H - 72} Q220 ${H - 100} 236 ${H - 126}`,
  `M420 ${H - 72} Q432 ${H - 104} 424 ${H - 132}`,
  `M590 ${H - 72} Q576 ${H - 116} 588 ${H - 150}`,
];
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
        <ClipPath id={`${id}s`}>
          <Path d={CONTOUR} />
        </ClipPath>
        {/* Volume : l'aluminium gonflé est clair au milieu et s'assombrit vers les bords qui fuient. */}
        <Degrade id={`${id}v`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#000000" stopOpacity={0.55} />
          <Stop offset="0.07" stopColor="#000000" stopOpacity={0.25} />
          <Stop offset="0.2" stopColor="#FFFFFF" stopOpacity={0.06} />
          <Stop offset="0.42" stopColor="#FFFFFF" stopOpacity={0.16} />
          <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity={0.05} />
          <Stop offset="0.86" stopColor="#000000" stopOpacity={0.2} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.6} />
        </Degrade>
        {/* Ombre là où le sachet se pince dans les soudures */}
        <Degrade id={`${id}h`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000000" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0} />
        </Degrade>
        <Degrade id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000000" stopOpacity={0} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.55} />
        </Degrade>
        {/* Soudures en métal brossé : reflet au milieu de la bande */}
        <Degrade id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#000000" stopOpacity={0.35} />
          <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.18} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </Degrade>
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
      {/* Relief, dessiné par-dessus les motifs */}
      <G clipPath={`url(#${id}s)`}>
        <Rect x={0} y={0} width={L} height={70} fill={`url(#${id}m)`} />
        <Rect x={0} y={H - 70} width={L} height={70} fill={`url(#${id}m)`} />
        <Rect x={0} y={70} width={L} height={110} fill={`url(#${id}h)`} />
        <Rect x={0} y={H - 190} width={L} height={120} fill={`url(#${id}b)`} />
        <Rect x={0} y={0} width={L} height={H} fill={`url(#${id}v)`} />
        {/* Plis de l'aluminium qui partent des soudures (un trait clair, un trait sombre) */}
        {PLIS.map((d, i) => (
          <G key={i}>
            <Path d={d} stroke="#FFFFFF" strokeOpacity={0.09} strokeWidth={4} fill="none" strokeLinecap="round" />
            <Path
              d={d}
              stroke="#000000"
              strokeOpacity={0.16}
              strokeWidth={3}
              fill="none"
              strokeLinecap="round"
              transform="translate(4 1)"
            />
          </G>
        ))}
        {/* Liserés clairs sur les tranches */}
        <Rect x={3} y={70} width={5} height={H - 140} fill="#FFFFFF" opacity={0.18} />
        <Rect x={L - 8} y={70} width={5} height={H - 140} fill="#FFFFFF" opacity={0.1} />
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
export function Paquet({ largeur = 220, dechirure, angle = 16 }: Props) {
  const f = largeur / L;
  const hauteur = largeur * FORMAT_PAQUET;
  const [reflet] = useState(() => new Animated.Value(0));
  const [zero] = useState(() => new Animated.Value(0));
  const tirage = dechirure ?? zero;
  const gradientId = 'lumiere' + useId().replace(/[^a-zA-Z0-9]/g, '');

  // Inclinaison en 3D : un balancement lent quand personne n'y touche, le pointeur ou le doigt sinon
  // (x et y de -1 à 1, 0 au centre). Les reflets et les ombres suivent.
  const [balance] = useState(() => new Animated.Value(0));
  const [px] = useState(() => new Animated.Value(0));
  const [py] = useState(() => new Animated.Value(0));
  const [actif] = useState(() => new Animated.Value(0));
  const cadre = useRef<View>(null);
  const origine = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (angle === 0) return;
    const boucle = Animated.loop(
      Animated.sequence([
        Animated.timing(balance, { toValue: 1, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
        Animated.timing(balance, { toValue: 0, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      ]),
    );
    boucle.start();
    return () => boucle.stop();
  }, [balance, angle]);

  const libre = Animated.subtract(1, actif);
  const X = Animated.add(
    Animated.multiply(balance.interpolate({ inputRange: [0, 1], outputRange: [-0.45, 0.45] }), libre),
    px,
  ).interpolate({ inputRange: [-1, 1], outputRange: [-1, 1], extrapolate: 'clamp' });
  const Y = Animated.add(
    Animated.multiply(balance.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.15, -0.15, 0.15] }), libre),
    py,
  ).interpolate({ inputRange: [-1, 1], outputRange: [-1, 1], extrapolate: 'clamp' });

  const viser = (x: number, y: number) => {
    px.setValue(Math.max(-1, Math.min(1, (x / largeur) * 2 - 1)));
    py.setValue(Math.max(-1, Math.min(1, (y / hauteur) * 2 - 1)));
  };
  const allumer = () => Animated.timing(actif, { toValue: 1, duration: 200, useNativeDriver: false }).start();
  const relacher = () => {
    Animated.parallel([
      Animated.spring(px, { toValue: 0, friction: 5, useNativeDriver: false }),
      Animated.spring(py, { toValue: 0, friction: 5, useNativeDriver: false }),
      Animated.timing(actif, { toValue: 0, duration: 600, useNativeDriver: false }),
    ]).start();
  };
  // Souris (et doigt sur le web) : position dans le sachet. Les gestes du parent (toucher, découpe) restent à lui.
  const pointeur = {
    onPointerEnter: allumer,
    onPointerLeave: relacher,
    onPointerCancel: relacher,
    onPointerMove: (e: { nativeEvent: { clientX?: number; clientY?: number }; currentTarget: unknown }) => {
      const cible = e.currentTarget as { getBoundingClientRect?: () => { left: number; top: number } };
      const boite = cible.getBoundingClientRect?.();
      if (!boite || e.nativeEvent.clientX === undefined || e.nativeEvent.clientY === undefined) return;
      viser(e.nativeEvent.clientX - boite.left, e.nativeEvent.clientY - boite.top);
    },
  };
  // Doigt (téléphone) : on mesure le sachet au premier contact.
  const toucher = {
    onTouchStart: (e: GestureResponderEvent) => {
      const { pageX, pageY } = e.nativeEvent;
      cadre.current?.measure((_fx, _fy, _l, _h, gauche, haut) => {
        origine.current = { x: gauche, y: haut };
        viser(pageX - gauche, pageY - haut);
      });
      allumer();
    },
    onTouchMove: (e: GestureResponderEvent) =>
      viser(e.nativeEvent.pageX - origine.current.x, e.nativeEvent.pageY - origine.current.y),
    onTouchEnd: relacher,
    onTouchCancel: relacher,
  };
  const gestes = angle === 0 ? null : web ? pointeur : toucher;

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

  // Zone de l'aluminium, sans les dents des soudures : les lumières n'y débordent pas.
  const corps = { top: 10 * f, bottom: 10 * f };

  return (
    <View ref={cadre} style={{ width: largeur, height: hauteur }} {...gestes}>
      <Animated.View
        style={[
          styles.paquet,
          {
            width: largeur,
            height: hauteur,
            transform: [
              { perspective: 900 },
              { rotateX: Y.interpolate({ inputRange: [-1, 1], outputRange: [`${angle * 0.7}deg`, `${-angle * 0.7}deg`] }) },
              { rotateY: X.interpolate({ inputRange: [-1, 1], outputRange: [`${-angle}deg`, `${angle}deg`] }) },
              { scale: actif.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) },
            ],
          },
        ]}
      >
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

        {/* Lumières qui suivent l'inclinaison : côté qui fuit dans l'ombre, tache de lumière */}
        {angle === 0 ? null : (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.lumieres,
              corps,
              // Elles s'éteignent quand la bande du haut s'arrache, pour ne pas flotter dans le vide.
              { opacity: tirage.interpolate({ inputRange: [0, 0.1, 0.25], outputRange: [1, 1, 0], extrapolate: 'clamp' }) },
            ]}
          >
            <Animated.View
              style={[StyleSheet.absoluteFill, { opacity: X.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 0, 0.55] }) }]}
            >
              <LinearGradient
                colors={['rgba(0,0,0,0)', 'rgba(10,0,12,0.75)']}
                start={{ x: 0.35, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
            <Animated.View
              style={[StyleSheet.absoluteFill, { opacity: X.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.55, 0, 0] }) }]}
            >
              <LinearGradient
                colors={['rgba(10,0,12,0.75)', 'rgba(0,0,0,0)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.65, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
            <Animated.View
              style={[
                styles.tache,
                {
                  width: largeur * 1.8,
                  height: largeur * 1.8,
                  left: largeur / 2 - largeur * 0.9,
                  top: hauteur / 2 - largeur * 0.9,
                  opacity: actif.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }),
                  transform: [
                    { translateX: X.interpolate({ inputRange: [-1, 1], outputRange: [-largeur * 0.55, largeur * 0.55] }) },
                    { translateY: Y.interpolate({ inputRange: [-1, 1], outputRange: [-hauteur * 0.45, hauteur * 0.45] }) },
                  ],
                },
              ]}
            >
              <Svg width="100%" height="100%">
                <Defs>
                  <RadialGradient id={gradientId} cx="0.5" cy="0.5" r="0.5">
                    <Stop offset="0" stopColor="#FFF4FC" stopOpacity={0.32} />
                    <Stop offset="0.3" stopColor="#FFF4FC" stopOpacity={0.08} />
                    <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
              </Svg>
            </Animated.View>
          </Animated.View>
        )}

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
      </Animated.View>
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
  lumieres: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  tache: {
    position: 'absolute',
    mixBlendMode: 'screen',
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
