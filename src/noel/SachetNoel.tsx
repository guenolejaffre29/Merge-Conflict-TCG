// ESSAI LOCAL : sachet de Noël (thème « Nuit de givre »).
// - Le ruban argenté est cuit dans l'image (assets/booster-noel.webp, outils/booster-noel.py) :
//   il suit le relief du sachet, ses soudures et ses bords crantés, et se déchire avec la bande.
// - Ici : le nœud en relief (il se décale avec l'inclinaison), un reflet qui court sur le ruban
//   selon l'inclinaison, la neige posée sur le haut du sachet et les flocons qui en tombent quand
//   la souris ou le doigt passe dessus, ou quand on bouge le sachet.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop, LinearGradient as SvgLinear } from 'react-native-svg';

import { NOEL } from './noel';

export const SACHET_DE_NOEL = NOEL === 'givre';
export const IMAGE_SACHET_NOEL = require('../../assets/booster-noel.webp');

// Mêmes cotes que outils/booster-noel.py.
const RUBAN_V = 0.2;
const RUBAN_H = 0.8;
const EPAISSEUR = 0.068;
// Haut du sachet (pointes des crans), en part de la hauteur.
const BORD_HAUT = 0.006;
const COLONNES = 28;

type Valeur = Animated.AnimatedInterpolation<number> | Animated.Value;

// ---------- Neige posée sur le haut du sachet ----------

function hauteursDeDepart() {
  // Un tas plus épais au milieu, avec de petites bosses.
  return Array.from({ length: COLONNES + 1 }, (_, i) => {
    const u = i / COLONNES;
    const bosse = 0.18 * Math.sin(i * 1.7) + 0.12 * Math.sin(i * 0.63 + 1);
    const bords = Math.min(1, Math.min(u, 1 - u) / 0.08);
    return Math.max(0, (0.75 + bosse) * bords);
  });
}

type Flocon = { id: number; x: number; y: number; vx: number; taille: number; duree: number; rot: number };

export function useNeigeSachet(largeur: number, hauteur: number) {
  const [tas, setTas] = useState(hauteursDeDepart);
  const [flocons, setFlocons] = useState<Flocon[]>([]);
  const dernier = useRef(0);
  const numero = useRef(0);
  const maxTas = useRef(hauteursDeDepart());

  // La neige retombe doucement sur le sachet.
  useEffect(() => {
    if (!SACHET_DE_NOEL) return;
    const t = setInterval(() => {
      setTas((h) => {
        let change = false;
        const n = h.map((v, i) => {
          if (v < maxTas.current[i]) {
            change = true;
            return Math.min(maxTas.current[i], v + 0.025);
          }
          return v;
        });
        return change ? n : h;
      });
    }, 900);
    return () => clearInterval(t);
  }, []);

  // u : position horizontale (0 à 1) ; force : de 0 à 1.
  const secouer = useCallback(
    (u: number, force: number) => {
      if (!SACHET_DE_NOEL || force < 0.05) return;
      const maintenant = Date.now();
      if (maintenant - dernier.current < 45) return;
      dernier.current = maintenant;
      const centre = Math.round(Math.max(0, Math.min(1, u)) * COLONNES);
      const portee = 1 + Math.round(force * 3);
      const nouveaux: Flocon[] = [];
      setTas((h) => {
        const n = [...h];
        for (let i = centre - portee; i <= centre + portee; i++) {
          if (i < 0 || i > COLONNES || n[i] <= 0.04) continue;
          const perte = Math.min(n[i], (0.10 + 0.22 * force) * (1 - Math.abs(i - centre) / (portee + 1)));
          n[i] -= perte;
          const combien = Math.ceil(perte * 10);
          for (let k = 0; k < combien; k++) {
            nouveaux.push({
              id: numero.current++,
              x: ((i + Math.random() - 0.5) / COLONNES) * largeur,
              y: hauteur * BORD_HAUT - n[i] * hauteur * 0.05 * Math.random(),
              vx: (Math.random() - 0.5) * largeur * 0.25,
              taille: 2 + Math.random() * 4.5,
              duree: 900 + Math.random() * 900,
              rot: Math.random() * 360,
            });
          }
        }
        return n;
      });
      if (nouveaux.length) {
        setFlocons((f) => [...f.slice(-120), ...nouveaux]);
        const ids = new Set(nouveaux.map((n) => n.id));
        setTimeout(() => setFlocons((f) => f.filter((x) => !ids.has(x.id))), 2000);
      }
    },
    [largeur, hauteur],
  );

  return { tas, flocons, secouer };
}

// Le tas de neige : son bas épouse le bord cranté du sachet, son haut fait des bosses.
export function CoiffeDeNeige({ largeur, hauteur, tas }: { largeur: number; hauteur: number; tas: number[] }) {
  const base = hauteur * BORD_HAUT + hauteur * 0.004;
  const haut = hauteur * 0.05;
  const marge = largeur * 0.012;
  const pts = tas.map((h, i) => [marge + (i / COLONNES) * (largeur - 2 * marge), base - h * haut] as const);
  let d = `M${marge} ${base} L${pts[0][0]} ${pts[0][1]} `;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += `Q${x0} ${y0} ${(x0 + x1) / 2} ${(y0 + y1) / 2} `;
  }
  d += `L${largeur - marge} ${base} `;
  // Bas : la neige déborde un peu sur la soudure, en petites coulures arrondies.
  const coulures = [0.12, 0.27, 0.41, 0.58, 0.71, 0.86];
  let bas = '';
  for (let i = coulures.length - 1; i >= 0; i--) {
    const c = coulures[i];
    const k = Math.round(c * COLONNES);
    const epais = tas[k] ?? 0;
    if (epais < 0.25) continue;
    const x = marge + c * (largeur - 2 * marge);
    const r = largeur * (0.018 + 0.012 * ((i * 7) % 3)) * Math.min(1, epais);
    bas += `L${x + r} ${base} Q${x + r} ${base + r * 1.6} ${x} ${base + r * 1.7} Q${x - r} ${base + r * 1.6} ${x - r} ${base} `;
  }
  d += bas + 'Z';
  return (
    <Svg width={largeur} height={hauteur * 0.12} style={{ position: 'absolute', left: 0, top: -haut * 1.3 }} pointerEvents="none">
      <Defs>
        <SvgLinear id="neigeTas" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.7" stopColor="#F1F6FF" />
          <Stop offset="1" stopColor="#C9D9F2" />
        </SvgLinear>
      </Defs>
      <G transform={`translate(0 ${haut * 1.3})`}>
        {/* Ombre de la neige sur le sachet. */}
        <Path d={d} fill="#1A0826" opacity={0.35} transform={`translate(${largeur * 0.006} ${hauteur * 0.006})`} />
        <Path d={d} fill="url(#neigeTas)" />
        {/* Petites étincelles de givre. */}
        {pts
          .filter((_, i) => i % 3 === 1 && tas[i] > 0.3)
          .map(([x, y], i) => (
            <Circle key={i} cx={x} cy={y + haut * 0.25} r={largeur * 0.004} fill="#FFFFFF" opacity={0.9} />
          ))}
      </G>
    </Svg>
  );
}

function FloconQuiTombe({ f, hauteur }: { f: Flocon; hauteur: number }) {
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: f.duree, easing: Easing.in(Easing.quad), useNativeDriver: true }).start();
  }, [t, f.duree]);
  const chute = hauteur * 0.55 + 60;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: f.x,
        top: f.y,
        width: f.taille,
        height: f.taille,
        borderRadius: f.taille,
        backgroundColor: '#FFFFFF',
        boxShadow: '0px 0px 3px rgba(255,255,255,0.8)',
        opacity: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.9, 0] }),
        transform: [
          { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, f.vx] }) },
          { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, chute] }) },
        ],
      }}
    />
  );
}

// Flocons qui tombent du sachet : dans le repère de l'écran (ils ne penchent pas avec le sachet).
export function ChuteDeNeige({ flocons, hauteur }: { flocons: Flocon[]; hauteur: number }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {flocons.map((f) => (
        <FloconQuiTombe key={f.id} f={f} hauteur={hauteur} />
      ))}
    </View>
  );
}

// ---------- Nœud, reflet du ruban, étiquette ----------

export function DecorSachetNoel({ largeur, hauteur, X, Y, bande }: { largeur: number; hauteur: number; X: Valeur; Y: Valeur; bande: number }) {
  const e = EPAISSEUR * largeur;
  const xR = RUBAN_V * largeur;
  const yR = RUBAN_H * hauteur;
  const tailleNoeud = largeur * 0.5;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Reflet satiné qui court le long du ruban quand le sachet penche. */}
      <View style={[styles.coupe, { left: xR - e / 2, width: e, top: bande, height: hauteur - bande - hauteur * 0.01 }]}>
        <Animated.View
          style={[
            styles.refletV,
            {
              height: hauteur * 0.35,
              transform: [{ translateY: Y.interpolate({ inputRange: [-1, 1], outputRange: [hauteur * 0.75, -hauteur * 0.1] }) }],
            },
          ]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>
      <View style={[styles.coupe, { top: yR - e / 2, height: e, left: largeur * 0.01, width: largeur * 0.98 }]}>
        <Animated.View
          style={[
            styles.refletH,
            {
              width: largeur * 0.4,
              transform: [{ translateX: X.interpolate({ inputRange: [-1, 1], outputRange: [largeur * 0.7, -largeur * 0.1] }) }],
            },
          ]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.55)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>

      {/* Ombre du nœud sur le sachet : elle glisse à l'opposé de l'inclinaison. */}
      <Animated.View
        style={{
          position: 'absolute',
          left: xR - tailleNoeud / 2,
          top: yR - tailleNoeud * 0.42,
          transform: [
            { translateX: X.interpolate({ inputRange: [-1, 1], outputRange: [largeur * 0.035, largeur * 0.005] }) },
            { translateY: Y.interpolate({ inputRange: [-1, 1], outputRange: [largeur * 0.035, largeur * 0.008] }) },
          ],
        }}
      >
        <Noeud taille={tailleNoeud} ombre />
      </Animated.View>
      {/* Nœud : un peu au-dessus du sachet, il se décale avec l'inclinaison (relief). */}
      <Animated.View
        style={{
          position: 'absolute',
          left: xR - tailleNoeud / 2,
          top: yR - tailleNoeud * 0.42,
          transform: [
            { translateX: X.interpolate({ inputRange: [-1, 1], outputRange: [-largeur * 0.012, largeur * 0.012] }) },
            { translateY: Y.interpolate({ inputRange: [-1, 1], outputRange: [-largeur * 0.01, largeur * 0.01] }) },
          ],
        }}
      >
        <Noeud taille={tailleNoeud} />
        {/* Lumière sur le nœud, du côté qui se tourne vers nous. */}
        <Animated.View
          style={{
            position: 'absolute',
            inset: 0,
            opacity: X.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.5, 0.15, 0.5] }),
          }}
        >
          <Noeud taille={tailleNoeud} lumiere />
        </Animated.View>
      </Animated.View>

      {/* Étiquette par-dessus « ÉDITION 1 ». */}
      <View
        style={[
          styles.etiquette,
          { bottom: hauteur * 0.101, right: largeur * 0.07, height: hauteur * 0.034, paddingHorizontal: largeur * 0.03, borderRadius: hauteur },
        ]}
      >
        <Text style={[styles.etiquetteTexte, { fontSize: Math.max(6, largeur * 0.034) }]}>❄ NOËL</Text>
      </View>
    </View>
  );
}

function Noeud({ taille, ombre = false, lumiere = false }: { taille: number; ombre?: boolean; lumiere?: boolean }) {
  // Dessiné dans un carré de 200 × 160, centre du nœud en (100, 68).
  const id = ombre ? 'o' : lumiere ? 'l' : 'n';
  const fill = ombre ? '#12041C' : `url(#${id}Boucle)`;
  const fillPan = ombre ? '#12041C' : `url(#${id}Pan)`;
  const trait = ombre ? 'none' : '#6E7C95';
  return (
    <Svg width={taille} height={taille * 0.8} viewBox="0 0 200 160" opacity={ombre ? 0.4 : 1}>
      <Defs>
        <SvgLinear id={`${id}Boucle`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={lumiere ? '#FFFFFF' : '#FBFDFF'} stopOpacity={lumiere ? 0.9 : 1} />
          <Stop offset="0.45" stopColor={lumiere ? '#FFFFFF' : '#C7D1E0'} stopOpacity={lumiere ? 0 : 1} />
          <Stop offset="1" stopColor={lumiere ? '#FFFFFF' : '#7E8CA6'} stopOpacity={lumiere ? 0 : 1} />
        </SvgLinear>
        <SvgLinear id={`${id}Pan`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={lumiere ? '#FFFFFF' : '#DCE3EE'} stopOpacity={lumiere ? 0.7 : 1} />
          <Stop offset="1" stopColor={lumiere ? '#FFFFFF' : '#8D9AB2'} stopOpacity={lumiere ? 0 : 1} />
        </SvgLinear>
        <RadialGradient id={`${id}Centre`} cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#8D9AB2" />
        </RadialGradient>
      </Defs>
      {/* Pans du ruban qui retombent, coupés en queue d'aronde. */}
      <Path d="M94 74 L62 150 L74 142 L80 156 L104 78 Z" fill={fillPan} stroke={trait} strokeWidth={1.2} />
      <Path d="M106 74 L146 146 L133 140 L128 155 L96 78 Z" fill={fillPan} stroke={trait} strokeWidth={1.2} />
      {/* Boucles, avec leur creux plus sombre. */}
      <Path d="M100 68 C 84 30, 28 14, 18 46 C 10 74, 58 92, 100 68 Z" fill={fill} stroke={trait} strokeWidth={1.4} />
      <Path d="M100 68 C 116 30, 172 14, 182 46 C 190 74, 142 92, 100 68 Z" fill={fill} stroke={trait} strokeWidth={1.4} />
      {!ombre && !lumiere ? (
        <>
          <Path d="M96 66 C 80 46, 46 38, 38 52 C 50 50, 74 58, 96 66 Z" fill="#5E6B84" opacity={0.45} />
          <Path d="M104 66 C 120 46, 154 38, 162 52 C 150 50, 126 58, 104 66 Z" fill="#5E6B84" opacity={0.45} />
          <Path d="M24 44 C 34 26, 66 26, 84 44" stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.7} strokeLinecap="round" />
          <Path d="M116 44 C 134 26, 166 26, 176 44" stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.5} strokeLinecap="round" />
        </>
      ) : null}
      <Ellipse cx={100} cy={69} rx={15} ry={13} fill={ombre ? '#12041C' : lumiere ? 'none' : `url(#${id}Centre)`} stroke={trait} strokeWidth={1.4} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  coupe: {
    position: 'absolute',
    overflow: 'hidden',
  },
  refletV: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
  },
  refletH: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
  etiquette: {
    position: 'absolute',
    justifyContent: 'center',
    backgroundColor: 'rgba(14,5,30,0.82)',
    borderWidth: 1,
    borderColor: 'rgba(214,232,255,0.75)',
    boxShadow: '0px 0px 8px rgba(190,220,255,0.45)',
  },
  etiquetteTexte: {
    color: '#E8F2FF',
    fontWeight: '800',
    letterSpacing: 1,
  },
});
