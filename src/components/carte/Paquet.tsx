import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, GestureResponderEvent, Platform, StyleSheet, View } from 'react-native';

import { RubanSachet } from '../../noel/noel';
import { ChuteDeNeige, CoiffeDeNeige, DecorSachetNoel, IMAGE_SACHET_NOEL, SACHET_DE_NOEL, useNeigeSachet } from '../../noel/SachetNoel';
import { boucleBalayage, boucleVaEtVient } from '../boucles';
type Props = {
  largeur?: number;
  // De 0 à 1 : la bande du haut se détache quand on déchire le sachet.
  dechirure?: Animated.Value;
  // Inclinaison maximale, en degrés : le sachet se balance tout seul et penche sous la souris ou le doigt.
  // 0 pour un sachet à plat.
  angle?: number;
  // false : le sachet ne bouge plus tout seul (onglet caché derrière un autre, rien à animer).
  anime?: boolean;
};

const web = Platform.OS === 'web';


// Cotes de la face avant du booster dans Figma (« Booster – Face avant », 640 × 1080).
const L = 640;
const H = 1080;
export const FORMAT_PAQUET = H / L;
// Hauteur de la bande qui part à la déchirure : juste sous la ligne « Ouvrir ici ».
const BANDE = 100;
// Hauteur de la ligne pointillée « Ouvrir ici », en part de la hauteur du sachet.
export const LIGNE_OUVERTURE = 96 / H;

// Image du sachet, exportée du Figma (page 1, « Booster – Face avant »), bords crantés détourés.
// Le relief y est cuit (outils/booster-figma.py) : tranches plus sombres, ombre sous les soudures.
const IMAGE_SACHET = require('../../../assets/booster.webp');

function Sachet({ largeur, hauteur }: { largeur: number; hauteur: number }) {
  return <Image source={SACHET_DE_NOEL ? IMAGE_SACHET_NOEL : IMAGE_SACHET} contentFit="fill" style={{ width: largeur, height: hauteur }} />;
}

// Sachet de booster : l'image du Figma, qui s'incline sous la souris ou le doigt, avec un reflet qui
// la balaie. La bande du haut part quand on déchire le sachet.
export function Paquet({ largeur = 220, dechirure, angle = 16, anime = true }: Props) {
  const f = largeur / L;
  const hauteur = largeur * FORMAT_PAQUET;
  const [reflet] = useState(() => new Animated.Value(0));
  const [zero] = useState(() => new Animated.Value(0));
  const tirage = dechirure ?? zero;

  // Inclinaison en 3D : un balancement lent quand personne n'y touche, le pointeur ou le doigt sinon
  // (x et y de -1 à 1, 0 au centre). Les reflets et les ombres suivent.
  const [balance] = useState(() => new Animated.Value(0));
  const [px] = useState(() => new Animated.Value(0));
  const [py] = useState(() => new Animated.Value(0));
  const [actif] = useState(() => new Animated.Value(0));
  const cadre = useRef<View>(null);
  const origine = useRef({ x: 0, y: 0 });
  // Neige de Noël posée sur le sachet : elle tombe quand on passe dessus ou qu'on le bouge.
  const neige = useNeigeSachet(largeur, hauteur);
  const precedent = useRef<{ x: number; y: number } | null>(null);
  const remuer = (x: number, y: number) => {
    const avant = precedent.current;
    precedent.current = { x, y };
    if (!avant) return;
    const d = Math.hypot(x - avant.x, y - avant.y);
    const pres = y < hauteur * 0.3 ? 1 : 0.55;
    neige.secouer(x / largeur, Math.min(1, d / (largeur * 0.12)) * pres);
  };

  useEffect(() => {
    if (angle === 0 || !anime) return;
    const boucle = boucleVaEtVient(balance, 3200);
    boucle.start();
    return () => boucle.stop();
  }, [balance, angle, anime]);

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
    onPointerLeave: () => {
      precedent.current = null;
      relacher();
    },
    onPointerCancel: relacher,
    onPointerMove: (e: { nativeEvent: { clientX?: number; clientY?: number }; currentTarget: unknown }) => {
      const cible = e.currentTarget as { getBoundingClientRect?: () => { left: number; top: number } };
      const boite = cible.getBoundingClientRect?.();
      if (!boite || e.nativeEvent.clientX === undefined || e.nativeEvent.clientY === undefined) return;
      viser(e.nativeEvent.clientX - boite.left, e.nativeEvent.clientY - boite.top);
      remuer(e.nativeEvent.clientX - boite.left, e.nativeEvent.clientY - boite.top);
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
    onTouchMove: (e: GestureResponderEvent) => {
      viser(e.nativeEvent.pageX - origine.current.x, e.nativeEvent.pageY - origine.current.y);
      remuer(e.nativeEvent.pageX - origine.current.x, e.nativeEvent.pageY - origine.current.y);
    },
    onTouchEnd: relacher,
    onTouchCancel: relacher,
  };
  const gestes = angle === 0 ? null : web ? pointeur : toucher;

  // Reflet de lumière qui balaie le sachet.
  useEffect(() => {
    if (!anime) return;
    const boucle = boucleBalayage(reflet, 2200, 1400);
    boucle.start();
    return () => boucle.stop();
  }, [reflet, anime]);

  const bandeStyle = {
    opacity: tirage.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
    transform: [
      { translateY: tirage.interpolate({ inputRange: [0, 1], outputRange: [0, -70 * f * 3] }) },
      { translateX: tirage.interpolate({ inputRange: [0, 1], outputRange: [0, 40 * f * 3] }) },
      { rotate: tirage.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '14deg'] }) },
    ],
  };

  return (
    <View ref={cadre} style={{ width: largeur, height: hauteur }} {...gestes}>
      <Animated.View
        style={[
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
        {/* Ombre chaude autour du sachet et ombre portée dessous (GornSoup, 2026-12-02). Une ombre de
            boîte sur une vue à part, pas de filtre : le sachet reste net. Elle s'efface à la déchirure. */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ombre,
            // Sur le web, calque à part : son fondu à la déchirure ne fait pas repeindre tout le sachet
            // (sur téléphone, ce grand flou repeint à chaque image laissait des trous à l'écran).
            web ? ({ willChange: 'opacity' } as object) : null,
            {
              top: 12 * f,
              bottom: 12 * f,
              left: 6 * f,
              right: 6 * f,
              borderRadius: 10 * f,
              boxShadow: `0px ${largeur * 0.08}px ${largeur * 0.2}px rgba(10,0,14,0.65), 0px 0px ${largeur * 0.22}px ${largeur * 0.035}px rgba(240,160,70,0.5)`,
              opacity: tirage.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }),
            },
          ]}
        />
        {/* Corps du sachet, sous la ligne d'ouverture */}
        <View style={[styles.morceau, { top: BANDE * f, height: hauteur - BANDE * f }]}>
          <View style={{ width: largeur, height: hauteur, marginTop: -BANDE * f }}>
            <Sachet largeur={largeur} hauteur={hauteur} />
          </View>
        </View>
        {/* Bande du haut, qui part à la déchirure */}
        <Animated.View style={[styles.morceau, { top: 0, height: BANDE * f }, bandeStyle]}>
          <View style={{ width: largeur, height: hauteur }}>
            <Sachet largeur={largeur} hauteur={hauteur} />
          </View>
        </Animated.View>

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
        {SACHET_DE_NOEL ? (
          <>
            <DecorSachetNoel largeur={largeur} hauteur={hauteur} X={X} Y={Y} bande={BANDE * f} />
            {/* La neige du haut repose sur la bande : elle part avec elle à la déchirure. */}
            <Animated.View pointerEvents="none" style={[styles.morceau, { top: 0, height: 1, overflow: 'visible' }, bandeStyle]}>
              <CoiffeDeNeige largeur={largeur} hauteur={hauteur} tas={neige.tas} />
            </Animated.View>
          </>
        ) : (
          <RubanSachet largeur={largeur} hauteur={hauteur} />
        )}
      </Animated.View>
      {SACHET_DE_NOEL ? <ChuteDeNeige flocons={neige.flocons} hauteur={hauteur} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ombre: {
    position: 'absolute',
    backgroundColor: '#4A1244',
  },
  morceau: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  coupe: {
    overflow: 'hidden',
  },
  reflet: {
    position: 'absolute',
    top: -60,
    bottom: -60,
  },
});
