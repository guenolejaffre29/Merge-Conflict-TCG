// Briques d'interface communes aux écrans, dans le thème des cartes.

import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { couleurs, degrades } from '../theme/theme';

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
  return <View style={[styles.panneau, or && styles.panneauOr, style]}>{children}</View>;
}

type VarianteBouton = 'or' | 'violet' | 'danger' | 'discret';

export function Bouton({
  titre,
  onPress,
  variante = 'or',
  desactive = false,
  style,
}: {
  titre: string;
  onPress: () => void;
  variante?: VarianteBouton;
  desactive?: boolean;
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
      style={({ pressed }) => [styles.bouton, desactive && styles.desactive, pressed && styles.appuye, style]}
    >
      {fond && !desactive ? <LinearGradient colors={fond} style={StyleSheet.absoluteFill} /> : null}
      <Text style={[
          styles.boutonTexte,
          { color: desactive ? couleurs.texteDoux : couleurTexte },
          variante === 'discret' && styles.boutonDiscret,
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
  titre: {
    color: couleurs.orClair,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sousTitre: {
    color: couleurs.texte,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  texte: {
    color: couleurs.texte,
    fontSize: 15,
  },
  doux: {
    color: couleurs.texteDoux,
  },
  panneau: {
    backgroundColor: couleurs.panneau,
    borderColor: couleurs.violet,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  panneauOr: {
    borderColor: couleurs.or,
  },
  bouton: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutonTexte: {
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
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
export function EcranDefilant({ children, gap = 14 }: { children: ReactNode; gap?: number }) {
  const { top } = useSafeAreaInsets();
  return (
    <Fond>
      <ScrollView contentContainerStyle={[stylesEcran.contenu, { paddingTop: top + 16, gap }]}>{children}</ScrollView>
    </Fond>
  );
}

const stylesEcran = StyleSheet.create({
  contenu: {
    padding: 16,
    paddingBottom: 32,
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
});
