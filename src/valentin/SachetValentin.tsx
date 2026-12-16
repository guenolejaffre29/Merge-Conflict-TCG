// Sachet de la Saint-Valentin : le ruban or est cuit dans l'image (outils/saint-valentin.py), avec la
// même lumière et les mêmes cotes que celui de Noël. Par-dessus, en relief (il se décale avec
// l'inclinaison, son ombre glisse à l'opposé) : un sceau de cire frappé d'un cœur.

import { Image } from 'expo-image';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { VALENTIN, paletteValentin } from './valentin';

export const SACHET_VALENTIN = VALENTIN;

const SCEAU = require('../../assets/saint-valentin/sceau.webp');
const OMBRE_SCEAU = require('../../assets/saint-valentin/sceau-ombre.webp');

export const IMAGE_SACHET_VALENTIN = require('../../assets/saint-valentin/booster-or.webp');

// Mêmes cotes que outils/noel-ruban.py.
const RUBAN_V = 0.2;
const RUBAN_H = 0.8;

type Valeur = Animated.AnimatedInterpolation<number> | Animated.Value;

function EnRelief({ X, Y, largeur, gauche, haut, children, ombre }: { X: Valeur; Y: Valeur; largeur: number; gauche: number; haut: number; children: React.ReactNode; ombre?: React.ReactNode }) {
  return (
    <>
      {ombre ? (
        <Animated.View
          style={{
            position: 'absolute',
            left: gauche,
            top: haut,
            transform: [
              { translateX: X.interpolate({ inputRange: [-1, 1], outputRange: [largeur * 0.03, 0] }) },
              { translateY: Y.interpolate({ inputRange: [-1, 1], outputRange: [largeur * 0.035, largeur * 0.008] }) },
            ],
          }}
        >
          {ombre}
        </Animated.View>
      ) : null}
      <Animated.View
        style={{
          position: 'absolute',
          left: gauche,
          top: haut,
          transform: [
            { translateX: X.interpolate({ inputRange: [-1, 1], outputRange: [-largeur * 0.012, largeur * 0.012] }) },
            { translateY: Y.interpolate({ inputRange: [-1, 1], outputRange: [-largeur * 0.01, largeur * 0.01] }) },
          ],
        }}
      >
        {children}
      </Animated.View>
    </>
  );
}

export function DecorSachetValentin({ largeur, hauteur, X, Y }: { largeur: number; hauteur: number; X: Valeur; Y: Valeur }) {
  const p = paletteValentin();
  if (!VALENTIN || !p) return null;
  const xR = RUBAN_V * largeur;
  const yR = RUBAN_H * hauteur;
  const t = largeur * 0.3;
  const decor = (
    <EnRelief X={X} Y={Y} largeur={largeur} gauche={xR - t / 2} haut={yR - t / 2} ombre={<Image source={OMBRE_SCEAU} style={{ width: t, height: t }} />}>
      <Image source={SCEAU} style={{ width: t, height: t }} />
    </EnRelief>
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {decor}
      {/* Étiquette par-dessus « ÉDITION 1 ». */}
      <View
        style={[
          styles.etiquette,
          { bottom: hauteur * 0.101, right: largeur * 0.07, height: hauteur * 0.034, paddingHorizontal: largeur * 0.03, borderRadius: hauteur },
        ]}
      >
        <Text style={[styles.etiquetteTexte, { fontSize: Math.max(6, largeur * 0.034) }]}>{p.etiquette}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  etiquette: {
    position: 'absolute',
    justifyContent: 'center',
    backgroundColor: 'rgba(30,5,20,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,170,200,0.8)',
    boxShadow: '0px 0px 8px rgba(255,120,170,0.5)',
  },
  etiquetteTexte: {
    color: '#FFE3EC',
    fontWeight: '800',
    letterSpacing: 1,
  },
});
