import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useId, useRef, useState } from 'react';
import { Animated, GestureResponderEvent, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { styleRarete } from '../../theme/theme';
import { FORMAT_CARTE } from './CarteVisuelle';
import { GABARIT } from './gabarit';
import { inclinaison } from './inclinaison';

type Props = {
  rarete: string;
  largeur: number;
  children: ReactNode;
  // Inclinaison maximale, en degrés.
  angle?: number;
  // Sur le web au doigt, la carte garde le geste pour elle (pas de défilement de la page) pour
  // que l'inclinaison suive le doigt. À réserver aux cartes seules à l'écran (carte en grand).
  suivreLeDoigt?: boolean;
};

// L'arc-en-ciel revient trois fois : on en voit toujours plusieurs couleurs à la fois.
const ARC = ['#FF4FD8', '#6A5BFF', '#3FE0FF', '#7CFF8A', '#FFE45C'] as const;
const IRISATION = [...ARC, ...ARC, ...ARC, '#FF4FD8'] as const;
const web = Platform.OS === 'web';

// Dernière position de la souris dans la page. Quand on fait défiler à la molette, les cartes
// passent sous une souris immobile et le navigateur envoie quand même des événements d'entrée,
// de mouvement et de sortie : chaque carte croisée s'inclinait puis revenait en ressort, et la
// Collection tombait à 20 images par seconde. Une souris qui n'a pas bougé n'allume plus rien.
const derniereSouris = { x: NaN, y: NaN };
function sourisImmobile(e: { nativeEvent: { clientX?: number; clientY?: number; pointerType?: string } }) {
  const { clientX, clientY, pointerType } = e.nativeEvent;
  if (pointerType !== 'mouse' || clientX === undefined || clientY === undefined) return false;
  const immobile = clientX === derniereSouris.x && clientY === derniereSouris.y;
  derniereSouris.x = clientX;
  derniereSouris.y = clientY;
  return immobile;
}

// Carte qui s'incline sous la souris (web) ou sous le doigt (téléphone), comme une vraie carte
// qu'on tourne dans la lumière : un reflet suit le pointeur et, sur les cartes brillantes,
// l'irisation arc-en-ciel glisse dans l'autre sens.
export function CarteInclinable({ rarete, largeur, children, angle = 14, suivreLeDoigt = false }: Props) {
  const style = styleRarete(rarete);
  const hauteur = largeur * FORMAT_CARTE;
  const [x] = useState(() => new Animated.Value(0));
  const [y] = useState(() => new Animated.Value(0));
  const [actif] = useState(() => new Animated.Value(0));
  const cadre = useRef<View>(null);
  const origine = useRef({ x: 0, y: 0 });
  // La carte est allumée (inclinée sous le pointeur) : seule une carte allumée revient en ressort.
  const allumee = useRef(false);
  const id = 'reflet' + useId().replace(/[^a-zA-Z0-9]/g, '');

  const viser = (px: number, py: number) => {
    const p = inclinaison(px, py, largeur, hauteur);
    x.setValue(p.x);
    y.setValue(p.y);
  };
  const allumer = () => {
    allumee.current = true;
    Animated.timing(actif, { toValue: 1, duration: 150, useNativeDriver: false }).start();
  };
  const relacher = () => {
    if (!allumee.current) return;
    allumee.current = false;
    Animated.parallel([
      Animated.spring(x, { toValue: 0, useNativeDriver: false, friction: 6 }),
      Animated.spring(y, { toValue: 0, useNativeDriver: false, friction: 6 }),
      Animated.timing(actif, { toValue: 0, duration: 400, useNativeDriver: false }),
    ]).start();
  };

  // Souris ou doigt sur le web : position dans la carte.
  type EvenementPointeur = {
    nativeEvent: { clientX?: number; clientY?: number; pointerType?: string; pointerId?: number };
    currentTarget: unknown;
  };
  type Cible = {
    getBoundingClientRect?: () => { left: number; top: number };
    setPointerCapture?: (id: number) => void;
  };
  const suivre = (e: EvenementPointeur) => {
    const boite = (e.currentTarget as Cible).getBoundingClientRect?.();
    if (!boite || e.nativeEvent.clientX === undefined || e.nativeEvent.clientY === undefined) return;
    viser(e.nativeEvent.clientX - boite.left, e.nativeEvent.clientY - boite.top);
  };
  const auDoigt = (e: EvenementPointeur) => e.nativeEvent.pointerType !== 'mouse';
  const pointeur = {
    onPointerEnter: (e: EvenementPointeur) => {
      if (!sourisImmobile(e)) allumer();
    },
    onPointerLeave: relacher,
    onPointerMove: (e: EvenementPointeur) => {
      if (sourisImmobile(e)) return;
      if (!allumee.current) allumer();
      suivre(e);
    },
    // Au doigt, la carte garde le doigt même s'il sort de son cadre, et se penche dès le contact.
    onPointerDown: (e: EvenementPointeur) => {
      if (!suivreLeDoigt || !auDoigt(e)) return;
      if (e.nativeEvent.pointerId !== undefined) (e.currentTarget as Cible).setPointerCapture?.(e.nativeEvent.pointerId);
      allumer();
      suivre(e);
    },
    onPointerUp: (e: EvenementPointeur) => {
      if (suivreLeDoigt && auDoigt(e)) relacher();
    },
    onPointerCancel: relacher,
  };
  // Doigt (téléphone) : on mesure la carte au premier contact.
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

  const rotateY = x.interpolate({ inputRange: [-1, 1], outputRange: [`${-angle}deg`, `${angle}deg`] });
  const rotateX = y.interpolate({ inputRange: [-1, 1], outputRange: [`${angle}deg`, `${-angle}deg`] });
  const echelle = actif.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] });
  const rayon = GABARIT.rayonCarte * (largeur / GABARIT.largeur);

  return (
    <View
      ref={cadre}
      style={[{ width: largeur, height: hauteur }, web && suivreLeDoigt ? styles.sansGesteNavigateur : null]}
      {...(web ? pointeur : toucher)}
    >
      <Animated.View
        style={{
          width: largeur,
          height: hauteur,
          transform: [{ perspective: 800 }, { rotateX }, { rotateY }, { scale: echelle }],
        }}
      >
        {children}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.calque, { borderRadius: rayon }]}>
          {/* Irisation qui glisse à l'opposé du pointeur, sur les cartes brillantes. */}
          {style.brillance ? (
            <Animated.View
              style={[
                styles.irisation,
                {
                  width: largeur * 2,
                  height: hauteur * 2,
                  left: -largeur / 2,
                  top: -hauteur / 2,
                  opacity: actif.interpolate({ inputRange: [0, 1], outputRange: [0, style.holo ? 0.35 : 0.22] }),
                  transform: [
                    { translateX: x.interpolate({ inputRange: [-1, 1], outputRange: [largeur * 0.45, -largeur * 0.45] }) },
                    { translateY: y.interpolate({ inputRange: [-1, 1], outputRange: [hauteur * 0.45, -hauteur * 0.45] }) },
                  ],
                },
              ]}
            >
              <LinearGradient
                colors={IRISATION}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          ) : null}
          {/* Tache de lumière sous le pointeur. */}
          <Animated.View
            style={[
              styles.reflet,
              {
                width: largeur * 2,
                height: largeur * 2,
                left: largeur / 2 - largeur,
                top: hauteur / 2 - largeur,
                opacity: actif.interpolate({ inputRange: [0, 1], outputRange: [0, style.brillance ? 0.85 : 0.5] }),
                transform: [
                  { translateX: x.interpolate({ inputRange: [-1, 1], outputRange: [-largeur / 2, largeur / 2] }) },
                  { translateY: y.interpolate({ inputRange: [-1, 1], outputRange: [-hauteur / 2, hauteur / 2] }) },
                ],
              },
            ]}
          >
            <Svg width="100%" height="100%">
              <Defs>
                <RadialGradient id={id} cx="0.5" cy="0.5" r="0.5">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
                  <Stop offset="0.35" stopColor="#FFFFFF" stopOpacity={0.18} />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect width="100%" height="100%" fill={`url(#${id})`} />
            </Svg>
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Sans ça, le navigateur prend le doigt pour faire défiler et coupe l'inclinaison.
  sansGesteNavigateur: {
    touchAction: 'none',
  } as object,
  calque: {
    overflow: 'hidden',
  },
  irisation: {
    position: 'absolute',
    mixBlendMode: 'overlay',
  },
  reflet: {
    position: 'absolute',
    mixBlendMode: 'soft-light',
  },
});
