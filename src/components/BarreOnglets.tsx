// Barre d'onglets flottante, dans le style des pastilles de l'accueil (`PastillesStats.tsx`) :
// une grande pilule sombre, un petit logo en couleur par onglet, intitulés en petites capitales.
// L'onglet choisi a son logo dans un rond bordé d'or, son nom en or et un point d'or dessous ;
// les autres logos sont atténués. Pastilles dorées pour ce qui attend.
// Elle flotte au-dessus du bas des écrans ; `EcranDefilant` laisse sa place sous le contenu.

import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { couleurs } from '../theme/theme';
import { IconeStat, LogoStat } from './accueil/PastillesStats';
import { usePleinEcran } from './PleinEcran';
import { DecorBarre } from '../noel/noel';
import { DecorBarreValentin } from '../valentin/valentin';

// Hauteur de la barre avec sa marge en bas (sans la zone du bas de l'écran du téléphone).
export const HAUTEUR_BARRE_ONGLETS = 92;

// Logo de chaque onglet (nom de la route).
const LOGOS: Record<string, IconeStat> = {
  index: 'booster',
  collection: 'cartes',
  combat: 'parties',
  quetes: 'quetes',
  compte: 'profil',
};

export function BarreOnglets({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const pleinEcran = usePleinEcran();
  const { width } = useWindowDimensions();
  if (pleinEcran) return null;
  const telephone = width < 640;
  const serre = width < 380;
  // Les écrans cachés (decks, ami, retours, éditeur) n'ont pas d'icône.
  const routes = state.routes.filter((r) => descriptors[r.key].options.tabBarIcon);

  return (
    <View pointerEvents="box-none" style={styles.place}>
      {/* Sur téléphone, le bas de l'écran s'assombrit sous la barre. */}
      {telephone ? (
        <LinearGradient
          colors={['rgba(22,9,32,0)', 'rgba(14,5,20,0.85)']}
          style={[styles.fondu, { height: 110 + insets.bottom }]}
          pointerEvents="none"
        />
      ) : null}
      <View style={[styles.barre, telephone && styles.barreTelephone, { marginBottom: 18 + insets.bottom }]}>
        <DecorBarre />
        <DecorBarreValentin />
        {routes.map((route) => {
          const { options } = descriptors[route.key];
          const choisi = state.routes[state.index]?.key === route.key;
          const titre = options.title ?? route.name;
          const pastille = options.tabBarBadge;
          const toucher = () => {
            const evenement = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!choisi && !evenement.defaultPrevented) navigation.navigate(route.name, route.params);
          };
          return (
            <Pressable
              key={route.key}
              onPress={toucher}
              accessibilityRole="tab"
              accessibilityState={{ selected: choisi }}
              accessibilityLabel={titre}
              style={styles.onglet}
            >
              <View style={[styles.rond, choisi && styles.rondChoisi]}>
                <View style={!choisi && styles.eteint}>
                  <LogoStat icone={LOGOS[route.name] ?? 'cartes'} taille={telephone ? (serre ? 22 : 24) : 26} />
                </View>
              </View>
              <Text
                style={[styles.titre, telephone && styles.titreTelephone, serre && styles.titreSerre, choisi && styles.titreChoisi]}
              >
                {titre}
              </Text>
              {choisi ? <View style={styles.point} /> : null}
              {pastille !== undefined ? (
                <View style={styles.pastille}>
                  <LinearGradient colors={[couleurs.or, couleurs.orClair]} style={[StyleSheet.absoluteFill, styles.arrondiPastille]} />
                  <Text style={styles.pastilleTexte}>{pastille}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  fondu: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  barre: {
    flexDirection: 'row',
    height: 74,
    width: 520,
    maxWidth: '94%',
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(230,220,238,0.16)',
    backgroundColor: 'rgba(22,9,32,0.88)',
    boxShadow: '0px 14px 36px rgba(0,0,0,0.6)',
  },
  barreTelephone: { height: 70, paddingHorizontal: 6 },
  onglet: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  rond: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  rondChoisi: {
    borderColor: couleurs.bordOr,
    backgroundColor: 'rgba(42,20,36,0.95)',
    boxShadow: '0px 0px 14px rgba(216,169,59,0.40)',
  },
  eteint: { opacity: 0.55 },
  point: {
    position: 'absolute',
    bottom: 3,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: couleurs.orClair,
  },
  titre: {
    color: couleurs.texteDoux,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  titreTelephone: { fontSize: 9, letterSpacing: 0.6 },
  titreSerre: { fontSize: 8, letterSpacing: 0.3 },
  titreChoisi: { color: couleurs.orClair },
  pastille: {
    position: 'absolute',
    top: -8,
    right: '14%',
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: couleurs.nuit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrondiPastille: { borderRadius: 8 },
  pastilleTexte: { color: '#2A0F38', fontSize: 11, fontWeight: '900' },
});
