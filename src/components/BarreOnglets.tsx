// Barre d'onglets flottante, dessinée comme dans le fichier Figma (« Barre d'onglets ») :
// panneau violet aux bords fins, onglet choisi doré, pastilles dorées.
// Elle flotte au-dessus du bas des écrans ; `EcranDefilant` laisse sa place sous le contenu.

import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { couleurs, degrades } from '../theme/theme';
import { usePleinEcran } from './PleinEcran';

// Hauteur de la barre avec sa marge en bas (sans la zone du bas de l'écran du téléphone).
export const HAUTEUR_BARRE_ONGLETS = 88;

export function BarreOnglets({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const pleinEcran = usePleinEcran();
  const { width } = useWindowDimensions();
  if (pleinEcran) return null;
  const telephone = width < 640;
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
      <View
        style={[
          styles.barre,
          telephone && styles.barreTelephone,
          { marginBottom: 18 + insets.bottom },
        ]}
      >
        <LinearGradient colors={['rgba(36,16,48,0.95)', 'rgba(58,27,77,0.92)']} style={[StyleSheet.absoluteFill, styles.arrondi]} />
        {routes.map((route) => {
          const { options } = descriptors[route.key];
          const choisi = state.routes[state.index]?.key === route.key;
          const couleur = choisi ? couleurs.orClair : couleurs.texteDoux;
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
              style={[styles.onglet, telephone && styles.ongletTelephone, choisi && styles.ongletChoisi]}
            >
              {choisi ? (
                <LinearGradient colors={degrades.choisi} style={[StyleSheet.absoluteFill, styles.arrondiOnglet]} />
              ) : null}
              {options.tabBarIcon?.({ focused: choisi, color: couleur, size: 18 })}
              <Text style={[styles.libelle, { color: couleur }]} numberOfLines={1}>
                {titre}
              </Text>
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
  place: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  fondu: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  barre: {
    flexDirection: 'row',
    gap: 6,
    padding: 8,
    height: 70,
    width: 502,
    maxWidth: '94%',
    borderRadius: 22,
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    borderLeftColor: 'rgba(255,255,255,0.12)',
    borderRightColor: 'rgba(255,255,255,0.12)',
    borderBottomColor: 'rgba(255,255,255,0.20)',
    boxShadow: '0px 14px 36px rgba(0,0,0,0.6)',
  },
  barreTelephone: {
    gap: 2,
    paddingHorizontal: 6,
    height: 68,
  },
  arrondi: {
    borderRadius: 21,
  },
  onglet: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  ongletTelephone: {
    height: 50,
  },
  ongletChoisi: {
    borderColor: 'rgba(216,169,59,0.30)',
    borderBottomColor: couleurs.orClair,
    boxShadow: '0px 0px 16px rgba(216,169,59,0.40)',
  },
  arrondiOnglet: {
    borderRadius: 13,
  },
  libelle: {
    fontSize: 10,
    fontWeight: '600',
  },
  pastille: {
    position: 'absolute',
    top: -8,
    right: '18%',
    minWidth: 20,
    height: 20,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: couleurs.nuit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrondiPastille: {
    borderRadius: 8,
  },
  pastilleTexte: {
    color: '#2A0F38',
    fontSize: 11,
    fontWeight: '900',
  },
});
