// Bandeau qui prévient un joueur qu'un effet ou un sort adverse vient de le viser : la carte jouée,
// son effet et ce qu'il a fait. Il ne bloque pas la partie : il glisse en haut du plateau, se ferme
// seul au bout de quelques secondes, ou d'un toucher.

import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { couleurs, polices } from '../../theme/theme';
import type { Rect } from './disposition';

const natif = Platform.OS !== 'web';
const DUREE = 5000;

type Props = {
  id: number;
  zone: Rect;
  // Qui a joué la carte, déjà formulé (« L'ordinateur », « Joueur 1 », un pseudo).
  lanceur: string;
  genre: 'effet' | 'sort' | 'reaction';
  nomCarte: string;
  nomEffet: string | null;
  texte: string | null;
  lignes: string[];
  onFermer: (id: number) => void;
  // Annonce du calendrier (événement de la semaine) : surtitre et titre donnés, bordure dorée.
  annonce?: { surtitre: string; titre: string };
};

export function AvertissementEffet({ id, zone, lanceur, genre, nomCarte, nomEffet, texte, lignes, onFermer, annonce }: Props) {
  const [entree] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(entree, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: natif,
    });
    animation.start();
    const minuterie = setTimeout(() => onFermer(id), DUREE);
    return () => {
      animation.stop();
      clearTimeout(minuterie);
    };
  }, [entree, id, onFermer]);

  const largeur = Math.min(440, zone.largeur - 24);
  const action =
    genre === 'sort'
      ? `joue le sort ${nomCarte}`
      : genre === 'reaction'
        ? `réagit avec ${nomCarte}`
        : `utilise l'effet de ${nomCarte}${nomEffet ? ` : ${nomEffet}` : ''}`;
  return (
    <View pointerEvents="box-none" style={[styles.zone, { top: zone.y + 6, left: zone.x, width: zone.largeur }]}>
      <Animated.View
        style={{
          width: largeur,
          opacity: entree,
          transform: [{ translateY: entree.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) }],
        }}
      >
        <Pressable
          onPress={() => onFermer(id)}
          accessibilityRole="alert"
          accessibilityLabel={annonce ? `${annonce.titre}. ${texte ?? ''}` : `${lanceur} ${action}. ${lignes.join(' ')}`}
          style={[styles.bandeau, annonce && styles.bandeauOr]}
        >
          <Text style={[styles.surtitre, annonce && styles.surtitreOr]}>{annonce ? annonce.surtitre : '⚠ Effet sur toi'}</Text>
          <Text style={styles.titre}>{annonce ? annonce.titre : `${lanceur} ${action}`}</Text>
          {texte ? <Text style={styles.texte}>{texte}</Text> : null}
          {lignes.slice(-4).map((ligne, i) => (
            <Text key={i} style={styles.ligne}>
              · {ligne}
            </Text>
          ))}
          <Text style={styles.fermer}>Toucher pour fermer</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  zone: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 60,
  },
  bandeau: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: couleurs.rouge,
    backgroundColor: 'rgba(22,9,32,0.94)',
    gap: 3,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  bandeauOr: {
    borderColor: couleurs.or,
  },
  surtitreOr: {
    color: couleurs.orClair,
  },
  surtitre: {
    color: couleurs.rouge,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 16,
  },
  texte: {
    color: couleurs.orClair,
    fontSize: 13,
    fontStyle: 'italic',
  },
  ligne: {
    color: couleurs.texteDoux,
    fontSize: 12.5,
  },
  fermer: {
    color: couleurs.texteDoux,
    fontSize: 10,
    opacity: 0.7,
    alignSelf: 'flex-end',
  },
});
