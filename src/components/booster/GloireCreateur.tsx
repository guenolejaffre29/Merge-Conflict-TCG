// Révélation d'une carte Créateur à l'ouverture d'un booster : la plus grandiose du jeu.
// Déroulé (piloté par OuvertureBooster, étape par étape) :
// 1. « aspiration » (pendant le tremblement) : l'écran s'assombrit, des anneaux dorés se resserrent
//    sur la carte, des grains de lumière sont aspirés vers elle ;
// 2. « eclat » (au retournement) : éclair blanc sur tout l'écran, onde de choc qui sort de l'écran,
//    l'écran tremble ;
// 3. « gloire » : couronne de rayons arc-en-ciel qui tournent en sens contraires, poussière d'or qui
//    monte sans fin, titre CRÉATEUR qui tombe du ciel, tant que la carte reste sur la pile.
//
// Performances : chaque calque n'est monté que pendant son étape. Tout passe par transform et
// opacity. Sur téléphone, les animations tournent hors du fil JavaScript (pilote natif). Sur le
// web, react-native-web redessinerait par React chaque vue animée à chaque image : les grains, les
// anneaux, l'onde, l'éclair et la poussière y sont donc des animations CSS, jouées par le navigateur
// seul. Seuls le voile, la couronne et le titre suivent des valeurs animées (trois vues).

import { memo, useMemo } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';

import { couleurs, polices } from '../../theme/theme';
import { Rayons } from '../carte/dessins';
import { Tournant } from '../Tournant';

export type ValeursGloire = {
  // Voile noir autour de la carte (0 à 1).
  voile: Animated.Value;
  // Anneaux et grains aspirés vers la carte pendant le tremblement (0 à 1, téléphone).
  aspiration: Animated.Value;
  // Éclair blanc du retournement (0 à 1, téléphone).
  flash: Animated.Value;
  // Onde de choc qui part de la carte (0 à 1, téléphone).
  onde: Animated.Value;
  // Couronne, titre et poussière d'or une fois la carte retournée (0 à 1).
  gloire: Animated.Value;
  // Poussière d'or qui monte en boucle (0 à 1, recommence ; téléphone).
  poussiere: Animated.Value;
};

export type EtapeGloire = 'aspiration' | 'eclat' | 'gloire';

const WEB = Platform.OS === 'web';

// Durées partagées avec OuvertureBooster.
export const DUREE_FLASH = { montee: 70, descente: 750 };
export const DUREE_ONDE = 1300;
export const DUREE_POUSSIERE = 4200;

const ANNEAUX = [0, 0.33, 0.66];

// Grains aspirés : partent d'un cercle loin de la carte et finissent sur elle.
// Moins nombreux sur le web, où chaque grain lumineux coûte un calque au navigateur.
const NOMBRE_GRAINS = WEB ? 12 : 18;
const GRAINS = Array.from({ length: NOMBRE_GRAINS }, (_, i) => {
  const angle = (i / NOMBRE_GRAINS) * 2 * Math.PI + (i % 3) * 0.35;
  return { angle, dx: Math.cos(angle), dy: Math.sin(angle), retard: (i % 6) / 10, taille: 3 + (i % 3) * 2 };
});

// Poussière d'or : chaque grain a sa colonne et son avance dans la boucle.
const NOMBRE_POUSSIERE = WEB ? 16 : 22;
const POUSSIERE = Array.from({ length: NOMBRE_POUSSIERE }, (_, i) => ({
  x: ((i * 37) % 100) / 100 - 0.5,
  avance: ((i * 53) % 100) / 100,
  taille: 3 + (i % 4) * 1.5,
  balance: (i % 2 ? 1 : -1) * (8 + (i % 5) * 4),
}));

const COULEURS_COURONNE = ['#FFE08A', '#B9F3FF', '#F7A8FF'];

// Courbes CSS équivalentes aux Easing d'Animated.
const ENTREE_QUAD = 'cubic-bezier(0.55, 0.085, 0.68, 0.53)';
const SORTIE_CUBIQUE = 'cubic-bezier(0.215, 0.61, 0.355, 1)';
const SORTIE_QUAD = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)';

// Animation CSS jouée une fois (web) : état de départ tenu pendant le retard, état d'arrivée gardé.
const cssUneFois = (duree: number, retard: number, courbe: string) =>
  ({
    animationDuration: `${duree}ms`,
    animationDelay: `${retard}ms`,
    animationTimingFunction: courbe,
    animationFillMode: 'both',
    animationIterationCount: 1,
  }) as object;

// Ce qui se dessine derrière la carte.
export const GloireDerriere = memo(function GloireDerriere({
  v,
  etape,
  duree,
  largeur,
  W,
  H,
}: {
  v: ValeursGloire;
  etape: EtapeGloire;
  // Durée de l'aspiration (le tremblement de la carte), en ms.
  duree: number;
  largeur: number;
  W: number;
  H: number;
}) {
  const diagonale = Math.hypot(W, H);
  return (
    <>
      {/* Juste assez grand pour couvrir l'écran d'où que parte la zone (un calque immense coûte cher). */}
      <Animated.View
        pointerEvents="none"
        style={[styles.voile, { top: -H, bottom: -H, left: -W, right: -W, opacity: v.voile }]}
      />
      {etape === 'aspiration' ? (
        <Aspiration v={v} duree={duree} largeur={largeur} loin={diagonale * 0.45} />
      ) : (
        <Couronne v={v} largeur={largeur} diagonale={diagonale} />
      )}
    </>
  );
});

// Couronne de rayons arc-en-ciel, trois couches qui tournent à des vitesses différentes.
// Sur le web, son grossissement est une animation CSS : changer l'échelle depuis JavaScript ferait
// redessiner à chaque image les rayons et le halo flou, les calques les plus lourds de l'écran.
function Couronne({ v, largeur, diagonale }: { v: ValeursGloire; largeur: number; diagonale: number }) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.centre,
        WEB
          ? [{ opacity: v.gloire }, stylesWeb.couronne]
          : {
              opacity: v.gloire,
              transform: [{ scale: v.gloire.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }],
            },
      ]}
    >
      {COULEURS_COURONNE.map((c, i) => (
        <Tournant key={c} duree={[9000, 13000, 21000][i]} style={styles.centre}>
          <Rayons taille={diagonale * (1.3 - i * 0.1)} couleur={c} nombre={[12, 16, 24][i]} opacite={[0.13, 0.08, 0.06][i]} />
        </Tournant>
      ))}
      <View
        style={[
          styles.halo,
          {
            // Caché derrière la carte, seule sa lueur dépasse : une vue vide avec une ombre laissait
            // voir un disque sombre (le voile) autour de la carte.
            width: largeur * 0.9,
            height: largeur * 1.25,
            borderRadius: largeur * 0.1,
            backgroundColor: 'rgba(255,214,120,0.45)',
            boxShadow: `0px 0px ${largeur * 0.6}px ${largeur * 0.2}px rgba(255,214,120,0.45)`,
          },
        ]}
      />
    </Animated.View>
  );
}

// Anneaux dorés qui se resserrent et grains de lumière aspirés vers la carte.
function Aspiration({ v, duree, largeur, loin }: { v: ValeursGloire; duree: number; largeur: number; loin: number }) {
  // Sur le web, le trajet des grains dépend de l'écran : ses images clés sont faites ici.
  const trajet = useMemo(
    () =>
      WEB
        ? StyleSheet.create({
            grain: {
              animationKeyframes: [
                {
                  '0%': { opacity: 0, transform: `translateX(${loin}px)` },
                  '5%': { opacity: 1 },
                  '96%': { opacity: 1 },
                  '100%': { opacity: 0, transform: 'translateX(0px)' },
                },
              ],
            } as object,
          }).grain
        : null,
    [loin],
  );
  const cadre = { width: largeur * 1.6, height: largeur * 1.6, borderRadius: largeur * 0.8 };
  return (
    <>
      {ANNEAUX.map((d, i) =>
        WEB ? (
          <View
            key={i}
            pointerEvents="none"
            style={[styles.anneau, cadre, stylesWeb.anneau, cssUneFois(duree * 0.34, duree * d, ENTREE_QUAD)]}
          />
        ) : (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={[
              styles.anneau,
              cadre,
              {
                opacity: v.aspiration.interpolate({
                  inputRange: [0, d, d + 0.05, Math.min(1, d + 0.34), 1],
                  outputRange: [0, 0, 0.9, 0, 0],
                  extrapolate: 'clamp',
                }),
                transform: [
                  {
                    scale: v.aspiration.interpolate({
                      inputRange: [0, d, Math.min(1, d + 0.34), 1],
                      outputRange: [3, 3, 0.55, 0.55],
                      extrapolate: 'clamp',
                    }),
                  },
                ],
              },
            ]}
          />
        ),
      )}
      {GRAINS.map((g, i) => {
        const debut = g.retard * 0.6;
        const rond = { width: g.taille, height: g.taille, borderRadius: g.taille / 2 };
        if (WEB) {
          // Chaque grain file en ligne droite vers la carte, dans son propre angle.
          return (
            <View key={i} pointerEvents="none" style={[styles.centre, { transform: [{ rotate: `${g.angle}rad` }] }]}>
              <View style={[styles.grain, rond, trajet, cssUneFois(duree * (1 - debut), duree * debut, ENTREE_QUAD)]} />
            </View>
          );
        }
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={[
              styles.grain,
              rond,
              {
                opacity: v.aspiration.interpolate({
                  inputRange: [0, debut, debut + 0.05, 0.98, 1],
                  outputRange: [0, 0, 1, 1, 0],
                  extrapolate: 'clamp',
                }),
                transform: [
                  {
                    translateX: v.aspiration.interpolate({
                      inputRange: [0, debut, 1],
                      outputRange: [g.dx * loin, g.dx * loin, 0],
                      extrapolate: 'clamp',
                    }),
                  },
                  {
                    translateY: v.aspiration.interpolate({
                      inputRange: [0, debut, 1],
                      outputRange: [g.dy * loin, g.dy * loin, 0],
                      extrapolate: 'clamp',
                    }),
                  },
                ],
              },
            ]}
          />
        );
      })}
    </>
  );
}

// Ce qui se dessine devant la carte : onde de choc (au retournement) et poussière d'or.
export const GloireDevant = memo(function GloireDevant({
  v,
  etape,
  largeur,
  hauteur,
  W,
  H,
}: {
  v: ValeursGloire;
  etape: EtapeGloire;
  largeur: number;
  hauteur: number;
  W: number;
  H: number;
}) {
  if (etape === 'aspiration') return null;
  return (
    <>
      {etape === 'eclat' ? <Onde v={v} largeur={largeur} diagonale={Math.hypot(W, H)} /> : null}
      <Poussiere v={v} largeur={largeur} hauteur={hauteur} H={H} />
    </>
  );
});

function Onde({ v, largeur, diagonale }: { v: ValeursGloire; largeur: number; diagonale: number }) {
  const fin = (diagonale / largeur) * 1.2;
  const expansion = useMemo(
    () =>
      WEB
        ? StyleSheet.create({
            onde: {
              animationKeyframes: [
                {
                  '0%': { opacity: 0, transform: 'scale(0.4)' },
                  '5%': { opacity: 1 },
                  '100%': { opacity: 0, transform: `scale(${fin})` },
                },
              ],
            } as object,
          }).onde
        : null,
    [fin],
  );
  return (
    <>
      {[0, 0.12].map((retard, i) => {
        const forme = { width: largeur, height: largeur, borderRadius: largeur / 2, borderWidth: i === 0 ? 6 : 3 };
        if (WEB) {
          return (
            <View
              key={i}
              pointerEvents="none"
              style={[styles.onde, forme, expansion, cssUneFois(DUREE_ONDE * (1 - retard), DUREE_ONDE * retard, SORTIE_CUBIQUE)]}
            />
          );
        }
        return (
          <Animated.View
            key={i}
            pointerEvents="none"
            style={[
              styles.onde,
              forme,
              {
                opacity: v.onde.interpolate({
                  inputRange: [0, retard, retard + 0.05, 1],
                  outputRange: [0, 0, 1, 0],
                  extrapolate: 'clamp',
                }),
                transform: [
                  {
                    scale: v.onde.interpolate({
                      inputRange: [0, retard, 1],
                      outputRange: [0.4, 0.4, fin],
                      extrapolate: 'clamp',
                    }),
                  },
                ],
              },
            ]}
          />
        );
      })}
    </>
  );
}

// Poussière d'or qui monte du bas de la carte jusqu'au haut de l'écran, en boucle.
function Poussiere({ v, largeur, hauteur, H }: { v: ValeursGloire; largeur: number; hauteur: number; H: number }) {
  const depart = hauteur * 0.7;
  const course = H * 0.75;
  return (
    <Animated.View pointerEvents="none" style={[styles.centre, { opacity: v.gloire }]}>
      {POUSSIERE.map((p, i) => {
        const rond = { width: p.taille, height: p.taille, borderRadius: p.taille / 2 };
        if (WEB) {
          // Colonne de la hauteur du trajet, grain en haut : la colonne monte de toute sa hauteur
          // (translateY -100 %), le grain avec elle. Le retard négatif place chaque grain dans la boucle.
          const boucle = {
            animationDuration: `${DUREE_POUSSIERE}ms`,
            animationDelay: `${-p.avance * DUREE_POUSSIERE}ms`,
            animationIterationCount: 'infinite',
            animationTimingFunction: 'linear',
          } as object;
          return (
            <View key={i} style={[styles.absolu, { transform: [{ translateX: p.x * largeur * 2.2 }, { translateY: depart }] }]}>
              <View style={[styles.absolu, stylesWeb.balance[i], boucle]}>
                <View style={[styles.colonne, { height: course, width: p.taille }, stylesWeb.monte, boucle]}>
                  <View style={[styles.grain, styles.grainColonne, rond]} />
                </View>
              </View>
            </View>
          );
        }
        // Position dans la boucle décalée de `avance` : un seul nombre animé pour tous les grains.
        const a = p.avance;
        const entree = a === 0 ? [0, 1] : [0, 1 - a, 1 - a + 0.0001, 1];
        const monte = (t: number) => depart - t * course;
        const sortieY = a === 0 ? [monte(0), monte(1)] : [monte(a), monte(1), monte(0), monte(a)];
        const sortieO = a === 0 ? [0.9, 0] : [0.9 * (1 - a), 0, 0.9, 0.9 * (1 - a)];
        return (
          <Animated.View
            key={i}
            style={[
              styles.grain,
              rond,
              {
                opacity: v.poussiere.interpolate({ inputRange: entree, outputRange: sortieO }),
                transform: [
                  { translateX: p.x * largeur * 2.2 },
                  {
                    translateX: v.poussiere.interpolate({
                      inputRange: [0, 0.25, 0.5, 0.75, 1],
                      outputRange: [0, p.balance, 0, -p.balance, 0],
                    }),
                  },
                  { translateY: v.poussiere.interpolate({ inputRange: entree, outputRange: sortieY }) },
                ],
              },
            ]}
          />
        );
      })}
    </Animated.View>
  );
}

// Titre qui tombe du ciel au-dessus de la carte, dans la place libre `place` (hauteur entre le haut
// de la zone et la carte). Sur un petit écran, seulement « CRÉATEUR », à la taille de la place.
export const TitreCreateur = memo(function TitreCreateur({ v, place }: { v: ValeursGloire; place: number }) {
  const complet = place >= 84;
  const taille = complet ? 40 : Math.max(16, Math.min(36, place * 0.62));
  // Assez haut pour laisser un vrai jour entre le titre et la carte (GornSoup).
  const haut = Math.max(0, place - (complet ? 112 : taille * 1.3 + 16));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.titre,
        // Web : chute en CSS (redessiner un texte à grande ombre à chaque échelle coûte cher).
        WEB
          ? [{ top: haut, opacity: v.gloire }, stylesWeb.titre]
          : {
              top: haut,
              opacity: v.gloire,
              transform: [
                { translateY: v.gloire.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) },
                { scale: v.gloire.interpolate({ inputRange: [0, 0.6, 1], outputRange: [2.6, 0.92, 1] }) },
              ],
            },
      ]}
    >
      {complet ? <Text style={styles.titreSur}>✦  CARTE DE  ✦</Text> : null}
      <Text style={[styles.titreTexte, { fontSize: taille, letterSpacing: taille * 0.2 }]}>CRÉATEUR</Text>
    </Animated.View>
  );
});

// Éclair blanc sur tout l'écran, monté seulement pendant l'étape « eclat ».
export const FlashCreateur = memo(function FlashCreateur({ v }: { v: ValeursGloire }) {
  if (WEB) {
    return <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, stylesWeb.flash]} />;
  }
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, { opacity: v.flash }]} />;
});

const styles = StyleSheet.create({
  voile: {
    position: 'absolute',
    backgroundColor: '#05010A',
  },
  centre: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  absolu: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  colonne: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  halo: {
    position: 'absolute',
  },
  anneau: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: couleurs.orClair,
    boxShadow: `0px 0px 18px 4px ${couleurs.orClair}`,
  },
  grain: {
    position: 'absolute',
    backgroundColor: '#FFF3C4',
    boxShadow: '0px 0px 8px 2px #FFD86B',
  },
  grainColonne: {
    left: 0,
    top: 0,
  },
  onde: {
    position: 'absolute',
    borderColor: '#FFF6D8',
    boxShadow: '0px 0px 24px 6px #FFD86B',
  },
  titre: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  titreSur: {
    color: '#FFF3C4',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 5,
    textShadowColor: 'rgba(255,200,90,0.9)',
    textShadowRadius: 10,
  },
  titreTexte: {
    fontFamily: polices.titreGras,
    color: couleurs.orClair,
    fontSize: 40,
    letterSpacing: 8,
    textShadowColor: 'rgba(255,190,70,0.95)',
    textShadowRadius: 22,
  },
  flash: {
    backgroundColor: '#FFFFFF',
  },
});

// Images clés des animations CSS du web (elles doivent passer par StyleSheet.create : un style
// posé directement sur la vue ne peut pas en contenir).
const flashTotal = DUREE_FLASH.montee + DUREE_FLASH.descente;
const stylesWeb = {
  ...StyleSheet.create({
    anneau: {
      animationKeyframes: [
        {
          '0%': { opacity: 0, transform: 'scale(3)' },
          '15%': { opacity: 0.9 },
          '100%': { opacity: 0, transform: 'scale(0.55)' },
        },
      ],
    } as object,
    // Même départ que le ressort de `gloire` (180 ms après l'éclair), avec un léger dépassement.
    couronne: {
      animationKeyframes: [{ '0%': { transform: 'scale(0.3)' }, '100%': { transform: 'scale(1)' } }],
      ...cssUneFois(700, 180, 'cubic-bezier(0.34, 1.56, 0.64, 1)'),
      willChange: 'transform',
    } as object,
    titre: {
      animationKeyframes: [
        {
          '0%': { transform: 'translateY(-40px) scale(2.6)' },
          '55%': { transform: 'translateY(-4px) scale(0.92)' },
          '100%': { transform: 'translateY(0px) scale(1)' },
        },
      ],
      ...cssUneFois(650, 180, SORTIE_QUAD),
      willChange: 'transform',
    } as object,
    monte: {
      animationKeyframes: [
        {
          '0%': { opacity: 0.9, transform: 'translateY(0%)' },
          '100%': { opacity: 0, transform: 'translateY(-100%)' },
        },
      ],
      willChange: 'transform, opacity',
    } as object,
    flash: {
      animationKeyframes: [
        {
          '0%': { opacity: 0 },
          [`${((DUREE_FLASH.montee / flashTotal) * 100).toFixed(1)}%`]: { opacity: 1 },
          '100%': { opacity: 0 },
        },
      ],
      ...cssUneFois(flashTotal, 0, SORTIE_QUAD),
    } as object,
  }),
  // Balancement de chaque grain de poussière, de son amplitude.
  balance: POUSSIERE.map(
    (p) =>
      StyleSheet.create({
        b: {
          animationKeyframes: [
            {
              '0%': { transform: 'translateX(0px)' },
              '25%': { transform: `translateX(${p.balance}px)` },
              '50%': { transform: 'translateX(0px)' },
              '75%': { transform: `translateX(${-p.balance}px)` },
              '100%': { transform: 'translateX(0px)' },
            },
          ],
        } as object,
      }).b,
  ),
};
