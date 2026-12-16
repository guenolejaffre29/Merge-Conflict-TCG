// Thème de Noël « Nuit de givre », affiché tout le mois de décembre (voir NOEL plus bas) : voile bleuté,
// neige qui tombe, guirlande qui scintille (avec le traîneau caché sous la 26e ampoule), neige sur le
// logo, la barre d'onglets et le bloc des chances. Le sachet est dans SachetNoel.tsx.

import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useEffect, useState } from 'react';
import { Animated, Dimensions, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop, LinearGradient as SvgLinear } from 'react-native-svg';

export type VarianteNoel = 'givre';

// Le thème s'affiche tout seul en décembre (heure de l'appareil, vue au chargement de la page),
// en givre. EXPO_PUBLIC_NOEL force une variante toute l'année ; « aucun » le coupe, même en décembre.
const v = process.env.EXPO_PUBLIC_NOEL;
export const EN_DECEMBRE = new Date().getMonth() === 11;
export const NOEL: VarianteNoel | null =
  v === 'givre' ? v : v === 'aucun' ? null : EN_DECEMBRE ? 'givre' : null;

type Palette = {
  // Voile posé sur le ciel étoilé.
  voile: readonly [string, string, ...string[]];
  // Ce qui tombe du ciel.
  flocons: string[];
  nombreFlocons: number;
  formeFlocon: 'rond' | 'cristal' | 'etoile';
  // Ampoules de la guirlande (null : boules suspendues à la place).
  ampoules: string[];
  sousTitre: string;
};

export const PALETTES: Record<VarianteNoel, Palette> = {
  givre: {
    voile: ['rgba(120,170,255,0.20)', 'rgba(40,20,80,0.05)', 'rgba(200,230,255,0.16)'],
    flocons: ['#FFFFFF', '#E3F0FF', '#CFE3FF'],
    nombreFlocons: 70,
    formeFlocon: 'cristal',
    ampoules: ['#FFFFFF', '#F5D98A', '#BFE0FF'],
    sousTitre: 'Édition de givre',
  },
};

export function palette() {
  return NOEL ? PALETTES[NOEL] : null;
}

// Petit générateur reproductible : les mêmes flocons à chaque rendu.
function hasard(graine: number) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function Flocon({ forme, couleur, taille }: { forme: Palette['formeFlocon']; couleur: string; taille: number }) {
  if (forme === 'rond') {
    return <View style={{ width: taille, height: taille, borderRadius: taille, backgroundColor: couleur, opacity: 0.85 }} />;
  }
  if (forme === 'etoile') {
    return (
      <Svg width={taille * 2} height={taille * 2} viewBox="0 0 20 20">
        <Path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z" fill={couleur} opacity={0.9} />
      </Svg>
    );
  }
  return (
    <Svg width={taille * 2.2} height={taille * 2.2} viewBox="-10 -10 20 20">
      <G stroke={couleur} strokeWidth={1.4} strokeLinecap="round" opacity={0.9}>
        {[0, 60, 120].map((a) => (
          <G key={a} rotation={a}>
            <Path d="M0 -9 L0 9" />
            <Path d="M-2.5 -6.5 L0 -4.5 L2.5 -6.5 M-2.5 6.5 L0 4.5 L2.5 6.5" />
          </G>
        ))}
      </G>
    </Svg>
  );
}

// Neige (ou étoiles dorées) qui tombe doucement sur tout l'écran, sans prendre les touchers.
export function Neige() {
  const p = palette();
  const [flocons] = useState(() => {
    if (!p) return [];
    const r = hasard(7);
    // Moins de flocons sur téléphone : ils ne doivent pas gêner la lecture.
    const nombre = Dimensions.get('window').width < 640 ? Math.round(p.nombreFlocons * 0.5) : p.nombreFlocons;
    return Array.from({ length: nombre }, (_, i) => ({
      gauche: r() * 100,
      taille: 2 + r() * (p.formeFlocon === 'rond' ? 4 : 5),
      duree: 9000 + r() * 9000,
      delai: -r() * 18000,
      derive: (r() - 0.5) * 80,
      couleur: p.flocons[i % p.flocons.length],
    }));
  });
  if (!p) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.neige]}>
      {flocons.map((f, i) => (
        <View
          key={i}
          style={[
            styles.flocon,
            Platform.OS === 'web' ? styles.chute : null,
            {
              left: `${f.gauche}%`,
              opacity: f.taille < 3.5 ? 0.45 : 0.95,
              filter: f.taille < 3.5 ? 'blur(0.6px)' : undefined,
              animationDuration: `${f.duree}ms`,
              animationDelay: `${f.delai}ms`,
              ['--derive' as string]: `${f.derive}px`,
            } as object,
          ]}
        >
          <Flocon forme={p.formeFlocon} couleur={f.couleur} taille={f.taille} />
        </View>
      ))}
    </View>
  );
}

// Voile de couleur sur le ciel étoilé.
export function VoileNoel() {
  const p = palette();
  if (!p) return null;
  return (
    <LinearGradient
      pointerEvents="none"
      colors={p.voile}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.3, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
  );
}

// Guirlande lumineuse sous le bandeau (givre, réveillon), ou boules suspendues (sapin).
export function Guirlande() {
  const p = palette();
  const [largeur, setLargeur] = useState(0);
  const [traineau, setTraineau] = useState(0);
  if (!p) return null;
  const hauteur = 34;
  const pas = 46;
  const n = Math.max(2, Math.floor(largeur / pas));
  const festons = Math.max(1, Math.round(largeur / 260));
  // Fil en festons : creux entre deux points d'attache.
  const y = (x: number) => {
    const t = (x / largeur) * festons;
    const u = t - Math.floor(t);
    return 3 + 9 * Math.sin(Math.PI * u);
  };
  let fil = '';
  for (let x = 0; x <= largeur; x += 6) fil += `${x === 0 ? 'M' : 'L'}${x} ${y(x).toFixed(1)} `;
  return (
    <View pointerEvents="box-none" style={styles.guirlande} onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}>
      {largeur > 0 ? (
        <Svg width={largeur} height={hauteur} pointerEvents="none">
          {
            <>
              <Path d={fil} stroke="#1B2A1E" strokeWidth={1.6} fill="none" opacity={0.9} />
              {Array.from({ length: n }, (_, i) => {
                const x = (i + 0.5) * (largeur / n);
                const yy = y(x) + 3;
                const c = p.ampoules[i % p.ampoules.length];
                return (
                  <G key={i}>
                    <Path d={`M${x - 2} ${yy} h4 v3 h-4 z`} fill="#2B3A2E" />
                    <Ellipse cx={x} cy={yy + 7.5} rx={3.6} ry={5} fill={c} />
                    <Ellipse cx={x - 1.2} cy={yy + 5.8} rx={1} ry={1.8} fill="#FFFFFF" opacity={0.7} />
                  </G>
                );
              })}
            </>
          }
        </Svg>
      ) : null}
      {/* Halos des ampoules qui scintillent, chacune à son rythme (animation CSS sur le web). */}
      {largeur > 0
        ? Array.from({ length: n }, (_, i) => {
            const x = (i + 0.5) * (largeur / n);
            const c = p.ampoules[i % p.ampoules.length];
            return (
              <View
                key={i}
                pointerEvents="none"
                style={[
                  styles.halo,
                  Platform.OS === 'web' ? styles.scintille : null,
                  {
                    left: x - 9,
                    top: y(x) + 3 + 7.5 - 9,
                    boxShadow: `0px 0px 10px 4px ${c}`,
                    backgroundColor: c,
                    animationDuration: `${1400 + ((i * 37) % 9) * 160}ms`,
                    animationDelay: `${-((i * 53) % 11) * 170}ms`,
                  } as object,
                ]}
              />
            );
          })
        : null}
      {/* Secret : la 26e lumière (la dernière si la guirlande est plus courte) fait passer le traîneau. */}
      {largeur > 0
        ? (() => {
            const i = Math.min(25, n - 1);
            const x = (i + 0.5) * (largeur / n);
            return (
              <Pressable
                onPress={() => setTraineau((t) => (t > 0 ? t : Date.now()))}
                accessible={false}
                style={[styles.secret, { left: x - 12, top: y(x) + 1 }, Platform.OS === 'web' ? ({ cursor: 'default' } as object) : null]}
              />
            );
          })()
        : null}
      {traineau > 0 ? <PereNoel key={traineau} fin={() => setTraineau(0)} /> : null}
    </View>
  );
}

// Le père Noël et son traîneau traversent l'écran de gauche à droite, avec une traînée d'étincelles.
function PereNoel({ fin }: { fin: () => void }) {
  const [t] = useState(() => new Animated.Value(0));
  const { width: lw, height: lh } = Dimensions.get('window');
  const echelle = lw < 600 ? 0.7 : 1;
  const L = 340 * echelle;
  useEffect(() => {
    const a = Animated.timing(t, { toValue: 1, duration: lw < 600 ? 4200 : 6500, easing: Easing.linear, useNativeDriver: false });
    a.start(() => fin());
    return () => a.stop();
    // Une seule traversée par clic.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.traineau,
        Platform.OS === 'web' ? ({ position: 'fixed' } as object) : null,
        {
          top: lh * 0.16,
          width: L,
          height: 110 * echelle,
          transform: [
            { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-L - 20, lw + 20] }) },
            { translateY: t.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [40, 18, 30, 8, 20, -10] }) },
            { rotate: t.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: ['-4deg', '-2deg', '-5deg', '-2deg', '-4deg', '-6deg'] }) },
          ],
        },
      ]}
    >
      <Svg width={L} height={110 * echelle} viewBox="0 0 340 110">
        <Defs>
          <RadialGradient id="etincelle" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFF6D0" stopOpacity={1} />
            <Stop offset="1" stopColor="#F5D98A" stopOpacity={0} />
          </RadialGradient>
          <SvgLinear id="caisse" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#E8384F" />
            <Stop offset="1" stopColor="#8E1027" />
          </SvgLinear>
        </Defs>
        {/* Traînée d'étincelles */}
        {[
          [6, 74, 3],
          [16, 66, 4],
          [24, 80, 2.5],
          [34, 70, 5],
          [12, 86, 2],
          [42, 82, 3.5],
        ].map(([x, y0, r], i) => (
          <Circle key={i} cx={x} cy={y0} r={r * 2.2} fill="url(#etincelle)" opacity={0.4 + i * 0.1} />
        ))}
        <G transform="translate(40 0)">
          {/* Hotte de cadeaux */}
          <Ellipse cx={30} cy={38} rx={18} ry={17} fill="#7A4A22" />
          <Path d="M22 24 Q30 18 38 24" stroke="#5A3416" strokeWidth={2} fill="none" />
          <Path d="M24 22 h10 v10 h-10 z" fill="#2E8B57" />
          <Path d="M28 22 v10" stroke="#F5D98A" strokeWidth={1.6} />
          {/* Père Noël */}
          <Ellipse cx={68} cy={38} rx={15} ry={16} fill="#C0213B" />
          <Path d="M54 40 h28 v5 h-28 z" fill="#1B1210" />
          <Path d="M66 40 h5 v5 h-5 z" fill="#F5D98A" />
          <Circle cx={70} cy={18} r={8} fill="#F2C9A0" />
          <Path d="M62 19 Q63 34 71 33 Q79 34 79 19 Q74 24 70 24 Q66 24 62 19 Z" fill="#FFFFFF" />
          <Path d="M61 13 Q66 -2 86 5 L80 13 Z" fill="#C0213B" />
          <Path d="M60 12 h22 v4 h-22 z" fill="#FFFFFF" />
          <Circle cx={87} cy={6} r={3.4} fill="#FFFFFF" />
          <Circle cx={73} cy={17} r={1.1} fill="#1B1210" />
          {/* Bras tendu qui tient les rênes */}
          <Path d="M74 30 Q84 32 90 30" stroke="#C0213B" strokeWidth={6} strokeLinecap="round" fill="none" />
          <Circle cx={91} cy={30} r={3.2} fill="#1B1210" />
          {/* Traîneau */}
          <Path d="M8 60 Q6 42 26 42 L92 42 Q106 42 108 30 L116 30 Q120 62 98 70 L22 70 Q8 70 8 60 Z" fill="url(#caisse)" stroke="#F5D98A" strokeWidth={2} />
          <Path d="M20 56 Q50 50 96 56" stroke="#F5D98A" strokeWidth={1.4} fill="none" opacity={0.8} />
          <Path d="M28 70 v12 M88 70 v12" stroke="#D8A93B" strokeWidth={3} />
          <Path d="M0 76 Q0 82 8 82 L104 82 Q122 82 124 68" stroke="#F5D98A" strokeWidth={3.4} fill="none" strokeLinecap="round" />
        </G>
        {/* Rênes */}
        <Path d="M131 30 Q170 52 196 44 Q230 40 268 42" stroke="#5A3416" strokeWidth={1.6} fill="none" />
        {[178, 252].map((ox) => (
          <G key={ox} transform={`translate(${ox - 30} 0)`}>
            {/* Pattes au galop */}
            <Path d="M8 56 L0 70 M12 56 L18 68 M28 56 L22 70 M32 56 L42 66" stroke="#4A2C12" strokeWidth={3} strokeLinecap="round" />
            <Ellipse cx={20} cy={50} rx={20} ry={9} fill="#8B5A2B" />
            <Ellipse cx={22} cy={53} rx={12} ry={4} fill="#C9A27A" opacity={0.7} />
            <Path d="M0 46 Q-6 42 -4 48 Z" fill="#C9A27A" />
            {/* Cou, tête, bois */}
            <Path d="M32 46 L40 30 L47 34 L38 52 Z" fill="#8B5A2B" />
            <Ellipse cx={47} cy={31} rx={8.5} ry={4.6} fill="#8B5A2B" />
            <Circle cx={55} cy={31} r={2} fill="#2A1608" />
            <Circle cx={46} cy={29} r={1} fill="#1B1210" />
            <Path d="M42 27 L38 16 M40 21 L33 18 M39 18 L36 12 M45 27 L47 15 M46 20 L52 16 M47 16 L50 10" stroke="#D9C2A0" strokeWidth={2} strokeLinecap="round" fill="none" />
            <Path d="M30 44 Q36 48 42 44" stroke="#C0213B" strokeWidth={2.4} fill="none" />
            <Circle cx={36} cy={47} r={1.8} fill="#F5D98A" />
          </G>
        ))}
      </Svg>
    </Animated.View>
  );
}

// Calotte de neige posée sur le haut du médaillon du logo.
export function DecorLogo({ taille }: { taille: number }) {
  if (!NOEL) return null;
  // Givre : une calotte de neige posée sur le haut du médaillon.
  return (
    <Svg
      pointerEvents="none"
      width={taille * 1.1}
      height={taille * 0.5}
      viewBox="0 0 110 50"
      style={{ position: 'absolute', left: -taille * 0.05, top: -taille * 0.14 }}
    >
      <Defs>
        <SvgLinear id="neigeLogo" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#CFDDF3" />
        </SvgLinear>
      </Defs>
      <Path
        d="M12 30 C 18 10, 40 4, 55 6 C 72 4, 94 12, 98 30 C 92 26, 88 30, 84 27 C 80 34, 74 30, 70 26 C 64 22, 46 22, 38 26 C 34 33, 28 31, 26 27 C 20 30, 16 27, 12 30 Z"
        fill="url(#neigeLogo)"
      />
      <Circle cx={36} cy={14} r={1.6} fill="#FFFFFF" />
      <Circle cx={70} cy={11} r={1.3} fill="#FFFFFF" />
    </Svg>
  );
}

// Neige posée sur la barre d'onglets et sur le bloc des chances.
export function DecorBarre({ children }: { children?: ReactNode }) {
  const [largeur, setLargeur] = useState(0);
  if (!NOEL) return <>{children}</>;
  return (
    <View pointerEvents="none" style={styles.decorBarre} onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}>
      {largeur > 0 ? (
        <Svg width={largeur} height={30} style={{ position: 'absolute', top: -12 }}>
          <NeigeSurBarre largeur={largeur} />
        </Svg>
      ) : null}
    </View>
  );
}

// Neige posée sur la barre d'onglets : épaisse au milieu, fine vers les bords arrondis, avec des coulures.
function NeigeSurBarre({ largeur }: { largeur: number }) {
  const g = 34;
  const d = largeur - 34;
  const pts = Array.from({ length: 15 }, (_, i) => {
    const u = i / 14;
    const x = g + u * (d - g);
    const h = (Math.sin(Math.PI * u) ** 0.6) * (7 + 2.5 * Math.sin(i * 2.1));
    return [x, 13 - h] as const;
  });
  let haut = `M${g} 13 `;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    haut += `Q${x0} ${y0} ${(x0 + x1) / 2} ${(y0 + y1) / 2} `;
  }
  let bas = `L${d} 13 `;
  for (const u of [0.82, 0.63, 0.37, 0.18]) {
    const x = g + u * (d - g);
    bas += `L${x + 6} 13.5 Q${x + 6} 22 ${x} 23 Q${x - 6} 22 ${x - 6} 13.5 `;
  }
  bas += `L${g} 13.5 Z`;
  return (
    <>
      <Defs>
        <SvgLinear id="neigeBarre" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#CFDDF3" />
        </SvgLinear>
      </Defs>
      <Path d={haut + bas} fill="#0A0310" opacity={0.35} transform="translate(0 2)" />
      <Path d={haut + bas} fill="url(#neigeBarre)" />
    </>
  );
}

const styles = StyleSheet.create({
  neige: {
    overflow: 'hidden',
    zIndex: 50,
  },
  flocon: {
    position: 'absolute',
    top: -20,
  },
  chute: {
    animationKeyframes: [
      {
        '0%': { transform: 'translate(0px, -20px)' },
        '50%': { transform: 'translate(var(--derive), 55vh)' },
        '100%': { transform: 'translate(0px, 110vh)' },
      },
    ],
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
    willChange: 'transform',
  } as object,
  guirlande: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -30,
    height: 34,
    zIndex: 2,
  },
  secret: {
    position: 'absolute',
    width: 24,
    height: 26,
  },
  traineau: {
    position: 'absolute',
    left: 0,
    zIndex: 1000,
  },
  halo: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    opacity: 0.35,
    zIndex: -1,
  },
  scintille: {
    animationKeyframes: [{ '0%': { opacity: 0.12 }, '50%': { opacity: 0.55 }, '100%': { opacity: 0.12 } }],
    animationTimingFunction: 'ease-in-out',
    animationIterationCount: 'infinite',
  } as object,
  decorBarre: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 1,
  },
});
