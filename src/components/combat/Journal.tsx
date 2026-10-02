// Journal de la partie, à gauche du plateau (sur PC) : chaque action ajoute ses messages en bas,
// qui apparaissent l'un après l'autre ; les plus anciens remontent et sortent par le haut.

import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { couleurs } from '../../theme/theme';
import type { Rect } from './disposition';

const natif = Platform.OS !== 'web';
// Écart entre deux messages d'une même action.
const ENTRE_LIGNES = 320;
// Au-delà, les messages sont de toute façon sortis par le haut.
const LIGNES_GARDEES = 40;

type Props = {
  zone: Rect;
  lignes: string[];
  // Indice du premier message ajouté par la dernière action (ceux d'avant sont déjà affichés).
  premiereNouvelle: number;
};

export function Journal({ zone, lignes, premiereNouvelle }: Props) {
  const debut = Math.max(0, lignes.length - LIGNES_GARDEES);
  return (
    <View
      style={[styles.zone, { left: zone.x, top: zone.y, width: zone.largeur, height: zone.hauteur }]}
      accessibilityLabel="Journal de la partie"
    >
      {lignes.slice(debut).map((texte, i) => {
        const indice = debut + i;
        return (
          <Ligne
            key={indice}
            texte={texte}
            derniere={indice === lignes.length - 1}
            delai={indice >= premiereNouvelle ? (indice - premiereNouvelle) * ENTRE_LIGNES : 0}
          />
        );
      })}
      {/* Les messages les plus anciens s'effacent en sortant par le haut. */}
      <LinearGradient colors={['rgba(22,9,32,0.9)', 'rgba(22,9,32,0)']} style={styles.fondu} />
    </View>
  );
}

function Ligne({ texte, derniere, delai }: { texte: string; derniere: boolean; delai: number }) {
  const [temps] = useState(() => new Animated.Value(0));
  // Le délai ne compte qu'à l'arrivée du message.
  const [attente] = useState(delai);
  useEffect(() => {
    const animation = Animated.sequence([
      Animated.delay(attente),
      Animated.timing(temps, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: natif }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [temps, attente]);
  return (
    <Animated.Text
      style={[
        styles.ligne,
        derniere && styles.derniere,
        {
          opacity: temps,
          transform: [{ translateY: temps.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        },
      ]}
    >
      {texte}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  zone: {
    position: 'absolute',
    zIndex: 2,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    gap: 5,
    pointerEvents: 'none',
  },
  fondu: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 36,
  },
  ligne: {
    color: couleurs.texteDoux,
    fontSize: 12,
    lineHeight: 16,
  },
  derniere: {
    color: couleurs.texte,
    fontWeight: '700',
  },
});
