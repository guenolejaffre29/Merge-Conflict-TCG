// Sachet de Noël (thème « Nuit de givre », affiché en décembre, voir noel.tsx).
// - Le ruban rouge est cuit dans l'image (assets/noel/booster-noel-rouge.webp, outils/noel-ruban.py) :
//   il suit le relief du sachet, ses soudures et ses bords crantés, et se déchire avec la bande.
// - Ici : le nœud en relief (il se décale avec l'inclinaison, son ombre glisse à l'opposé), un reflet
//   qui court sur le ruban selon l'inclinaison, et l'étiquette « ❄ NOËL ».

import { Animated, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import { NOEL } from './noel';

export const SACHET_DE_NOEL = NOEL === 'givre';
// Ruban rouge (choix de GornSoup), images écrites par outils/noel-ruban.py.
const IMAGE_NOEUD = require('../../assets/noel/noeud-rouge.webp');
const OMBRE_NOEUD = require('../../assets/noel/noeud-ombre.webp');
export const IMAGE_SACHET_NOEL = require('../../assets/noel/booster-noel-rouge.webp');

// Mêmes cotes que outils/booster-noel.py.
const RUBAN_V = 0.2;
const RUBAN_H = 0.8;
const EPAISSEUR = 0.056;
// Haut du sachet (pointes des crans), en part de la hauteur.

type Valeur = Animated.AnimatedInterpolation<number> | Animated.Value;

// ---------- Nœud, reflet du ruban, étiquette ----------

export function DecorSachetNoel({ largeur, hauteur, X, Y, bande }: { largeur: number; hauteur: number; X: Valeur; Y: Valeur; bande: number }) {
  const e = EPAISSEUR * largeur;
  const xR = RUBAN_V * largeur;
  const yR = RUBAN_H * hauteur;
  const tailleNoeud = largeur * 0.46;
  const hNoeud = tailleNoeud * (420 / 520);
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
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']}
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
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.3)', 'rgba(255,255,255,0)']}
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
          top: yR - hNoeud * 0.42,
          transform: [
            { translateX: X.interpolate({ inputRange: [-1, 1], outputRange: [largeur * 0.03, largeur * 0.0] }) },
            { translateY: Y.interpolate({ inputRange: [-1, 1], outputRange: [largeur * 0.035, largeur * 0.008] }) },
          ],
        }}
      >
        <Image source={OMBRE_NOEUD} style={{ width: tailleNoeud, height: hNoeud }} />
      </Animated.View>
      {/* Nœud : un peu au-dessus du sachet, il se décale avec l'inclinaison (relief). */}
      <Animated.View
        style={{
          position: 'absolute',
          left: xR - tailleNoeud / 2,
          top: yR - hNoeud * 0.42,
          transform: [
            { translateX: X.interpolate({ inputRange: [-1, 1], outputRange: [-largeur * 0.012, largeur * 0.012] }) },
            { translateY: Y.interpolate({ inputRange: [-1, 1], outputRange: [-largeur * 0.01, largeur * 0.01] }) },
          ],
        }}
      >
        <Image source={IMAGE_NOEUD} style={{ width: tailleNoeud, height: hNoeud }} />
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
