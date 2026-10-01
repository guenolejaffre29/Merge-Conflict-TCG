// Briques d'interface communes aux écrans, dans le thème des cartes.

import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { couleurs, degrades, polices } from '../theme/theme';

// Fond dégradé nuit, sous tout l'écran.
export function Fond({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient colors={degrades.fond} style={[styles.fond, style]}>
      {children}
    </LinearGradient>
  );
}

export function Titre({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.titre, style]}>{children}</Text>;
}

// Petite ligne en capitales au-dessus d'un titre (« LE JEU DE CARTES DE L'IUT »).
export function Surtitre({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.surtitre, style]}>{children}</Text>;
}

export function SousTitre({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.sousTitre, style]}>{children}</Text>;
}

export function Texte({
  children,
  doux = false,
  style,
}: {
  children: ReactNode;
  doux?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  return <Text style={[styles.texte, doux && styles.doux, style]}>{children}</Text>;
}

// Bloc encadré, comme le bloc « Effet » des cartes.
export function Panneau({
  children,
  style,
  or = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  or?: boolean;
}) {
  return (
    <View style={[styles.panneau, or && styles.panneauOr, style]}>
      <LinearGradient colors={degrades.panneau} style={StyleSheet.absoluteFill} pointerEvents="none" />
      {children}
    </View>
  );
}

// Chiffre encadré, comme les compteurs d'en-tête d'Hémicycle : pictogramme, chiffre à empattements,
// reflet en haut et coins dorés pour les tuiles mises en valeur.
export function TuileStat({
  valeur,
  titre,
  icone,
  or = false,
  style,
}: {
  valeur: string | number;
  titre: string;
  icone?: string;
  or?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.tuile, or && styles.tuileOr, style]}>
      <LinearGradient
        colors={or ? ['rgba(216,169,59,0.22)', 'rgba(36,16,48,0.6)'] : ['rgba(139,63,178,0.22)', 'rgba(22,9,32,0.6)']}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['rgba(255,255,255,0)', or ? 'rgba(245,217,138,0.8)' : 'rgba(230,220,238,0.35)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.tuileReflet}
        pointerEvents="none"
      />
      <View style={styles.tuileLigne}>
        {icone ? <Text style={[styles.tuileIcone, or && { color: couleurs.or }]}>{icone}</Text> : null}
        <Text style={[styles.tuileValeur, or && styles.tuileValeurOr]} numberOfLines={1} adjustsFontSizeToFit>
          {valeur}
        </Text>
      </View>
      <Text style={styles.tuileTitre} numberOfLines={2}>
        {titre}
      </Text>
    </View>
  );
}

type VarianteBouton = 'or' | 'violet' | 'danger' | 'discret';

export function Bouton({
  titre,
  onPress,
  variante = 'or',
  desactive = false,
  petit = false,
  style,
}: {
  titre: string;
  onPress: () => void;
  variante?: VarianteBouton;
  desactive?: boolean;
  // Bouton compact, pour une ligne ou un en-tête sur téléphone.
  petit?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const fond =
    variante === 'or'
      ? degrades.or
      : variante === 'violet'
        ? degrades.violet
        : variante === 'danger'
          ? (['#E0607A', couleurs.rouge] as const)
          : null;
  const couleurTexte = variante === 'or' ? couleurs.encre : variante === 'discret' ? couleurs.orClair : '#FFFFFF';
  return (
    <Pressable
      onPress={onPress}
      disabled={desactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: desactive }}
      style={({ pressed }) => [
        styles.bouton,
        !desactive && variante === 'or' && styles.boutonOr,
        !desactive && variante === 'violet' && styles.boutonViolet,
        petit && styles.boutonPetit,
        desactive && styles.desactive,
        pressed && styles.appuye,
        style,
      ]}
    >
      {fond && !desactive ? <LinearGradient colors={fond} style={StyleSheet.absoluteFill} /> : null}
      {/* Reflet en haut du bouton, comme un bouton en relief. */}
      {fond && !desactive ? (
        <LinearGradient
          colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']}
          style={styles.boutonReflet}
          pointerEvents="none"
        />
      ) : null}
      <Text style={[
          styles.boutonTexte,
          { color: desactive ? couleurs.texteDoux : couleurTexte },
          variante === 'discret' && styles.boutonDiscret,
          petit && styles.boutonTextePetit,
        ]}>
        {titre}
      </Text>
    </Pressable>
  );
}

export function BarreProgression({ valeur, max }: { valeur: number; max: number }) {
  const part = max > 0 ? Math.min(1, valeur / max) : 0;
  return (
    <View style={styles.barre}>
      <LinearGradient
        colors={degrades.or}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ width: `${part * 100}%`, height: '100%' }}
      />
    </View>
  );
}

// Rangée qui défile de côté (puces, filtres) : une seule ligne sur téléphone, jusqu'aux bords de l'écran.
export function RangeeDefilante({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.rangee}
      contentContainerStyle={styles.rangeeContenu}
    >
      {children}
    </ScrollView>
  );
}

// Petite étiquette, comme « EFFET » sur les cartes.
export function Pastille({ children, or = false }: { children: ReactNode; or?: boolean }) {
  return (
    <View style={[styles.pastille, or && styles.pastilleOr]}>
      <Text style={[styles.pastilleTexte, or && styles.pastilleTexteOr]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fond: {
    flex: 1,
  },
  rangee: {
    marginHorizontal: -16,
    flexGrow: 0,
  },
  rangeeContenu: {
    paddingHorizontal: 16,
    gap: 8,
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 24,
    fontWeight: '700',
  },
  surtitre: {
    color: couleurs.texteDoux,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  sousTitre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 19,
    fontWeight: '700',
  },
  texte: {
    color: couleurs.texte,
    fontSize: 15,
  },
  doux: {
    color: couleurs.texteDoux,
  },
  panneau: {
    backgroundColor: couleurs.nuitClaire,
    borderColor: couleurs.bord,
    borderWidth: 1,
    borderRadius: 18,
    overflow: 'hidden',
    padding: 16,
    gap: 8,
  },
  panneauOr: {
    borderColor: couleurs.bordOr,
  },
  tuile: {
    minWidth: 86,
    flexGrow: 1,
    flexBasis: 86,
    alignItems: 'center',
    gap: 1,
    paddingVertical: 7,
    paddingHorizontal: 3,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: 'rgba(22,9,32,0.55)',
    overflow: 'hidden',
    boxShadow: '0px 6px 14px rgba(0,0,0,0.35)',
  },
  tuileOr: {
    borderColor: couleurs.bordOr,
    boxShadow: '0px 0px 16px rgba(216,169,59,0.3)',
  },
  tuileReflet: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
  },
  tuileLigne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tuileIcone: {
    color: couleurs.violetVif,
    fontSize: 13,
    lineHeight: 15,
  },
  tuileValeurOr: {
    color: couleurs.orClair,
    textShadowColor: 'rgba(245,217,138,0.55)',
    textShadowRadius: 10,
  },
  tuileValeur: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 18,
    fontWeight: '700',
  },
  tuileTitre: {
    color: couleurs.texteDoux,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  bouton: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutonTexte: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  boutonOr: {
    borderWidth: 1,
    borderColor: 'rgba(255,241,181,0.8)',
    boxShadow: '0px 4px 16px rgba(216,169,59,0.45)',
  },
  boutonViolet: {
    borderWidth: 1,
    borderColor: 'rgba(214,160,240,0.55)',
    boxShadow: '0px 4px 14px rgba(139,63,178,0.45)',
  },
  boutonReflet: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
  },
  boutonPetit: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  boutonTextePetit: {
    fontSize: 13,
  },
  boutonDiscret: {
    textDecorationLine: 'underline',
  },
  desactive: {
    backgroundColor: couleurs.panneauClair,
    opacity: 0.7,
  },
  appuye: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  barre: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: couleurs.violetFonce,
  },
  pastille: {
    alignSelf: 'flex-start',
    backgroundColor: couleurs.violet,
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  pastilleOr: {
    backgroundColor: couleurs.or,
  },
  pastilleTexte: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  pastilleTexteOr: {
    color: couleurs.encre,
  },
});

// Écran qui défile sur le fond du thème, en laissant la place de l'encoche en haut.
// Avec `remplir`, le contenu occupe au moins toute la hauteur de l'écran (un enfant en flex: 1
// prend la place qui reste).
export function EcranDefilant({
  children,
  gap = 12,
  remplir = false,
}: {
  children: ReactNode;
  gap?: number;
  remplir?: boolean;
}) {
  const { top } = useSafeAreaInsets();
  return (
    <Fond>
      <ScrollView
        contentContainerStyle={[stylesEcran.contenu, { paddingTop: top + 16, gap }, remplir && stylesEcran.remplir]}
      >
        {children}
      </ScrollView>
    </Fond>
  );
}

const stylesEcran = StyleSheet.create({
  remplir: {
    flexGrow: 1,
    paddingBottom: 16,
  },
  contenu: {
    padding: 16,
    paddingBottom: 32,
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
});
