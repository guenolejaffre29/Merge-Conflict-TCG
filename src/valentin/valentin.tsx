// Thème de la Saint-Valentin « Lettre d'amour », dans la même idée que le thème de Noël (src/noel/) :
// guirlande de cœurs en papier et de lumières en cœur sous le bandeau, cœurs, pétales et roses posés
// sur la barre d'onglets et sur le bloc des chances, ruban or et sceau de cire sur le sachet.
// Rien sur les cartes, rien qui tombe sur le sachet.

import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Dimensions, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop, LinearGradient as SvgLinear } from 'react-native-svg';

import { NOEL } from '../noel/noel';

// Le thème s'affiche tout seul du 7 au 15 février (date de l'appareil, vue au chargement de la
// page). EXPO_PUBLIC_VALENTIN=lettre le force toute l'année ; « aucun » le coupe. Jamais en même
// temps que Noël.
const v = process.env.EXPO_PUBLIC_VALENTIN;
const auj = new Date();
export const EN_FEVRIER = auj.getMonth() === 1 && auj.getDate() >= 7 && auj.getDate() <= 15;
export const VALENTIN = !NOEL && (v === 'lettre' || (v !== 'aucun' && EN_FEVRIER));

const PALETTE = {
  voile: ['rgba(255,170,190,0.14)', 'rgba(60,20,40,0.03)', 'rgba(245,217,138,0.12)'] as const,
  ampoules: ['#FFE7A8', '#FF9EC0', '#FFF6DC', '#FF5C80'],
  sousTitre: 'Lettre d’amour',
  etiquette: '♥ 14 FÉVRIER',
};

export function paletteValentin() {
  return VALENTIN ? PALETTE : null;
}


function hasard(graine: number) {
  let s = graine;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Cœur dessiné dans un carré de 20 × 20, pointe en bas, centré sur (0, 0).
const COEUR = 'M0 7 C -2 5, -10 0, -10 -4 C -10 -8.5, -4.5 -10, 0 -5.5 C 4.5 -10, 10 -8.5, 10 -4 C 10 0, 2 5, 0 7 Z';

// Une rose vue de dessus : pétales en spirale, du rouge sombre au rouge vif.
function Rose({ taille, x = 0, y = 0, id = 'r' }: { taille: number; x?: number; y?: number; id?: string }) {
  const k = taille / 40;
  const petales = [
    // Couronne extérieure.
    ...[0, 72, 144, 216, 288].map((a) => ({ a, r: 13, s: 1, c: 0 })),
    ...[36, 108, 180, 252, 324].map((a) => ({ a, r: 9, s: 0.8, c: 1 })),
    ...[10, 130, 250].map((a) => ({ a, r: 5, s: 0.6, c: 2 })),
  ];
  return (
    <G transform={`translate(${x} ${y}) scale(${k})`}>
      <Defs>
        {[
          ['#7A0A1E', '#C8183A'],
          ['#9C0E28', '#E8384F'],
          ['#B5122F', '#FF5C72'],
        ].map(([a, b], i) => (
          <RadialGradient key={i} id={`${id}p${i}`} cx="50%" cy="80%" r="80%">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </RadialGradient>
        ))}
      </Defs>
      <Circle r={17} fill="#5A0414" />
      {petales.map((p, i) => (
        <G key={i} rotation={p.a}>
          <Path
            d={`M0 0 C ${-9 * p.s} ${-4 * p.s}, ${-9 * p.s} ${-p.r - 6 * p.s}, 0 ${-p.r - 7 * p.s} C ${9 * p.s} ${-p.r - 6 * p.s}, ${9 * p.s} ${-4 * p.s}, 0 0 Z`}
            fill={`url(#${id}p${p.c})`}
            stroke="#5A0414"
            strokeWidth={0.6}
          />
        </G>
      ))}
      {/* Cœur de la rose : un petit tourbillon. */}
      <Path d="M0 -3 C 3 -3, 4 1, 0 3 C -4 4, -5 -2, -1 -4" stroke="#4A0310" strokeWidth={1.1} fill="none" />
      <Ellipse cx={-4} cy={-7} rx={2.4} ry={1.2} fill="#FFFFFF" opacity={0.25} />
    </G>
  );
}

function Feuille({ x, y, angle, taille }: { x: number; y: number; angle: number; taille: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${angle}) scale(${taille / 10})`}>
      <Path d="M0 0 C 3 -3, 9 -3, 12 0 C 9 3, 3 3, 0 0 Z" fill="#2E7D4F" stroke="#1B4D30" strokeWidth={0.6} />
      <Path d="M1 0 L 11 0" stroke="#1B4D30" strokeWidth={0.5} />
    </G>
  );
}

// Guirlande sous le bandeau.
export function GuirlandeValentin() {
  const p = paletteValentin();
  const [largeur, setLargeur] = useState(0);
  const [cupidon, setCupidon] = useState(0);
  if (!p) return null;
  const hauteur = 40;
  const pas = 58;
  const n = Math.max(2, Math.floor(largeur / pas));
  const festons = Math.max(1, Math.round(largeur / 260));
  const y = (x: number) => {
    const t = (x / largeur) * festons;
    const u = t - Math.floor(t);
    return 3 + 9 * Math.sin(Math.PI * u);
  };
  let fil = '';
  for (let x = 0; x <= largeur; x += 6) fil += `${x === 0 ? 'M' : 'L'}${x} ${y(x).toFixed(1)} `;
  // Le secret est sur la 14e lumière (la dernière si la guirlande est plus courte).
  const secret = Math.min(13, n - 1);
  const xs = Array.from({ length: n }, (_, i) => (i + 0.5) * (largeur / n));
  const r = hasard(5);
  return (
    <View pointerEvents="box-none" style={[styles.guirlande, { height: hauteur }]} onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}>
      {largeur > 0 ? (
        <Svg width={largeur} height={hauteur} pointerEvents="none">
          <>
              {/* Ficelle avec des cœurs en papier tenus par de petites pinces, et des lumières. */}
              <Path d={fil} stroke="#C9A67A" strokeWidth={1.3} fill="none" />
              {xs.map((x, i) => {
                const yy = y(x);
                if (i % 2 === 1) {
                  return (
                    <G key={i}>
                      {/* Petite lumière en forme de cœur. */}
                      <Path d={`M${x - 1.2} ${yy} h2.4 v2.4 h-2.4 z`} fill="#B88A5A" />
                      <G transform={`translate(${x} ${yy + 8}) scale(0.68)`}>
                        <Path d={COEUR} fill={p.ampoules[(i - 1) / 2 % p.ampoules.length]} />
                        <Ellipse cx={-4.5} cy={-5} rx={1.8} ry={2.6} fill="#FFFFFF" opacity={0.75} />
                      </G>
                    </G>
                  );
                }
                const papier = ['#FFD3DE', '#F4EADB', '#E84A6A', '#F7A7BC'][(i / 2) % 4];
                const angle = (r() - 0.5) * 18;
                return (
                  <G key={i} transform={`translate(${x} ${yy}) rotate(${angle})`}>
                    <Path d="M-1.6 -2 h3.2 v8 h-3.2 z" fill="#B88A5A" />
                    <G transform="translate(0 17) scale(1.05)">
                      <Path d={COEUR} fill="#000000" opacity={0.25} transform="translate(1 1.4)" />
                      <Path d={COEUR} fill={papier} />
                      <Path d="M-6 -4 Q 0 -2 6 -4" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.5} fill="none" />
                    </G>
                  </G>
                );
              })}
          </>
        </Svg>
      ) : null}
      {/* Halos qui scintillent (animation CSS sur le web), sur les lumières seulement. */}
      {largeur > 0
        ? xs.map((x, i) => {
            if (i % 2 === 0) return null;
            const c = p.ampoules[i % p.ampoules.length];
            const cy = y(x) + 8;
            return (
              <View
                key={i}
                pointerEvents="none"
                style={[
                  styles.halo,
                  Platform.OS === 'web' ? styles.scintille : null,
                  {
                    left: x - 9,
                    top: cy - 9,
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
      {largeur > 0 ? (
        <Pressable
          onPress={() => setCupidon((t) => (t > 0 ? t : Date.now()))}
          accessible={false}
          style={[
            styles.secret,
            { left: xs[secret] - 13, top: y(xs[secret]) },
            Platform.OS === 'web' ? ({ cursor: 'default' } as object) : null,
          ]}
        />
      ) : null}
      {cupidon > 0 ? <Cupidon key={cupidon} fin={() => setCupidon(0)} /> : null}
    </View>
  );
}

// Secret : Cupidon traverse l'écran en battant des ailes et sème des cœurs derrière lui.
function Cupidon({ fin }: { fin: () => void }) {
  const [t] = useState(() => new Animated.Value(0));
  const [aile] = useState(() => new Animated.Value(0));
  const { width: lw, height: lh } = Dimensions.get('window');
  const echelle = lw < 600 ? 0.75 : 1;
  const L = 230 * echelle;
  const H = 140 * echelle;
  useEffect(() => {
    const a = Animated.timing(t, { toValue: 1, duration: lw < 600 ? 4200 : 6000, easing: Easing.linear, useNativeDriver: false });
    const b = Animated.loop(
      Animated.sequence([
        Animated.timing(aile, { toValue: 1, duration: 160, useNativeDriver: false }),
        Animated.timing(aile, { toValue: 0, duration: 160, useNativeDriver: false }),
      ]),
    );
    a.start(() => fin());
    b.start();
    return () => {
      a.stop();
      b.stop();
    };
    // Une seule traversée par clic.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const traine = [0, 1, 2, 3, 4, 5];
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.cupidon,
        Platform.OS === 'web' ? ({ position: 'fixed' } as object) : null,
        {
          top: lh * 0.18,
          width: L,
          height: H,
          transform: [
            { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-L - 20, lw + 20] }) },
            { translateY: t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [30, 0, 24, 4, 20] }) },
          ],
        },
      ]}
    >
      {/* Cœurs semés derrière lui. */}
      <Svg width={L} height={H} viewBox="0 0 230 140" style={StyleSheet.absoluteFill}>
        {traine.map((i) => (
          <G key={i} transform={`translate(${12 + i * 14} ${70 + Math.sin(i * 1.7) * 16}) scale(${0.5 + i * 0.08})`} opacity={0.25 + i * 0.1}>
            <Path d={COEUR} fill={i % 2 ? '#FF9EC0' : '#FF4D7A'} />
          </G>
        ))}
      </Svg>
      {/* Aile de derrière, qui bat. */}
      <Animated.View
        style={{
          position: 'absolute',
          left: 112 * echelle,
          top: 20 * echelle,
          width: 60 * echelle,
          height: 50 * echelle,
          transform: [{ scaleY: aile.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }) }],
        }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 60 50">
          <Path d="M4 46 C 0 24, 22 2, 56 4 C 46 12, 52 18, 40 22 C 48 28, 36 34, 28 34 C 30 42, 14 46, 4 46 Z" fill="#E9DDF7" stroke="#B9A6D8" strokeWidth={1.2} />
        </Svg>
      </Animated.View>
      <Svg width={L} height={H} viewBox="0 0 230 140" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="peau" cx="40%" cy="35%" r="70%">
            <Stop offset="0" stopColor="#FFE2CC" />
            <Stop offset="1" stopColor="#F2B392" />
          </RadialGradient>
        </Defs>
        {/* Arc et flèche, tendus vers l'avant. */}
        <Path d="M176 44 Q 198 76 176 108" stroke="#D8A93B" strokeWidth={4} fill="none" strokeLinecap="round" />
        <Path d="M176 44 L 160 76 L 176 108" stroke="#FFF1D0" strokeWidth={1} fill="none" />
        <Path d="M150 76 L 214 76" stroke="#8B5A2B" strokeWidth={2.4} />
        <G transform="translate(220 76) rotate(90)">
          <Path d={COEUR} fill="#E0204F" />
        </G>
        <Path d="M150 76 l -8 -6 M150 76 l -8 6 M156 76 l -8 -6 M156 76 l -8 6" stroke="#FF9EC0" strokeWidth={2} />
        {/* Corps potelé, drapé, jambes. */}
        <Ellipse cx={128} cy={86} rx={22} ry={20} fill="url(#peau)" />
        <Path d="M108 90 Q 128 104 150 88 L 146 100 Q 128 112 110 100 Z" fill="#FFFFFF" opacity={0.95} />
        <Path d="M112 102 Q 100 116 90 112" stroke="#F2B392" strokeWidth={9} strokeLinecap="round" fill="none" />
        <Path d="M124 104 Q 116 122 104 124" stroke="#F2B392" strokeWidth={9} strokeLinecap="round" fill="none" />
        {/* Bras qui tient l'arc et bras qui tire la corde. */}
        <Path d="M140 80 Q 160 76 176 76" stroke="#F2B392" strokeWidth={7} strokeLinecap="round" fill="none" />
        <Path d="M136 74 Q 150 66 160 76" stroke="#F2B392" strokeWidth={6} strokeLinecap="round" fill="none" />
        {/* Tête bouclée. */}
        <Circle cx={142} cy={52} r={17} fill="url(#peau)" />
        {[
          [130, 40],
          [138, 35],
          [147, 35],
          [155, 41],
          [127, 50],
        ].map(([cx, cy], i) => (
          <Circle key={i} cx={cx} cy={cy} r={6} fill="#F3C24B" stroke="#C8912A" strokeWidth={0.8} />
        ))}
        <Circle cx={149} cy={53} r={1.6} fill="#3A1A0A" />
        <Circle cx={153} cy={59} r={3} fill="#FF8FA3" opacity={0.6} />
        <Path d="M146 61 Q 150 64 154 61" stroke="#B5523A" strokeWidth={1.2} fill="none" />
      </Svg>
      {/* Aile de devant. */}
      <Animated.View
        style={{
          position: 'absolute',
          left: 96 * echelle,
          top: 26 * echelle,
          width: 56 * echelle,
          height: 48 * echelle,
          transform: [{ scaleY: aile.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] }) }],
        }}
      >
        <Svg width="100%" height="100%" viewBox="0 0 60 50">
          <Path d="M56 46 C 60 22, 38 2, 4 4 C 14 12, 8 18, 20 22 C 12 28, 24 34, 32 34 C 30 42, 46 46, 56 46 Z" fill="#FFFFFF" stroke="#C9B8E6" strokeWidth={1.2} />
          <Path d="M50 40 C 40 30, 28 22, 12 12" stroke="#D9CCF0" strokeWidth={1} fill="none" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

// Petit décor posé sur le médaillon du bandeau.
export function DecorLogoValentin({ taille }: { taille: number }) {
  if (!VALENTIN) return null;
  return (
    <Svg pointerEvents="none" width={taille * 0.5} height={taille * 0.5} viewBox="-12 -12 24 24" style={{ position: 'absolute', right: -taille * 0.12, top: -taille * 0.1, transform: [{ rotate: '14deg' }] }}>
      <Defs>
        <SvgLinear id="coeurLogo" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F7A7BC" />
          <Stop offset="1" stopColor="#C0213B" />
        </SvgLinear>
      </Defs>
      <Path d={COEUR} fill="url(#coeurLogo)" stroke="#FFFFFF" strokeWidth={1.2} />
      <Ellipse cx={-4.5} cy={-5} rx={1.6} ry={2.4} fill="#FFFFFF" opacity={0.6} />
    </Svg>
  );
}

// Voile de couleur sur le ciel étoilé.
export function VoileValentin() {
  const p = paletteValentin();
  if (!p) return null;
  return <LinearGradient pointerEvents="none" colors={p.voile} start={{ x: 0, y: 0 }} end={{ x: 0.3, y: 1 }} style={StyleSheet.absoluteFill} />;
}

// Décor posé sur le haut de la barre d'onglets et du bloc des chances : cœurs en papier, pétales
// et trois roses.
export function DecorBarreValentin() {
  const [largeur, setLargeur] = useState(0);
  if (!VALENTIN) return null;
  const r = hasard(9);
  return (
    <View pointerEvents="none" style={styles.decorBarre} onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}>
      {largeur > 0 ? (
        <Svg width={largeur} height={34} style={{ position: 'absolute', top: -18 }}>
          <>
              {Array.from({ length: 10 }, (_, i) => {
                const x = 40 + r() * (largeur - 80);
                const yy = 18 + (r() - 0.5) * 6;
                return (
                  <G key={i} transform={`translate(${x} ${yy}) rotate(${(r() - 0.5) * 70}) scale(${0.5 + r() * 0.3})`}>
                    <Path d={COEUR} fill="#0A0310" opacity={0.3} transform="translate(1 2)" />
                    <Path d={COEUR} fill={['#FFD3DE', '#F4EADB', '#E84A6A', '#F7A7BC'][i % 4]} />
                  </G>
                );
              })}
              {/* Quelques pétales et trois roses posées : une au milieu, deux sur les côtés. */}
              {Array.from({ length: 8 }, (_, i) => {
                const x = 40 + r() * (largeur - 80);
                const yy = 17 + (r() - 0.5) * 6;
                return (
                  <G key={`p${i}`} transform={`translate(${x} ${yy}) rotate(${r() * 360}) scale(${0.6 + r() * 0.4})`}>
                    <Path d="M0 -6 C 5 -6, 7 0, 0 6 C -7 0, -5 -6, 0 -6 Z" fill="#0A0310" opacity={0.3} transform="translate(1 1.5)" />
                    <Path d="M0 -6 C 5 -6, 7 0, 0 6 C -7 0, -5 -6, 0 -6 Z" fill={['#C8183A', '#E8384F'][i % 2]} />
                  </G>
                );
              })}
              {[0.22, 0.5, 0.78].map((u, i) => (
                <G key={`r${i}`} transform={`translate(${largeur * u} ${i === 1 ? 11 : 13})`}>
                  <Feuille x={-13} y={3} angle={165} taille={i === 1 ? 10 : 8} />
                  <Feuille x={11} y={3} angle={15} taille={i === 1 ? 10 : 8} />
                  <Rose taille={i === 1 ? 28 : 22} id={`barre${i}`} />
                </G>
              ))}
          </>
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  guirlande: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -30,
    zIndex: 2,
  },
  secret: {
    position: 'absolute',
    width: 26,
    height: 30,
  },
  cupidon: {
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