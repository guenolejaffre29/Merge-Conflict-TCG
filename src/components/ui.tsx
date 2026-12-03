// Briques d'interface communes aux écrans, dans le thème des cartes.

import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import {
  ImageBackground,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { couleurs, degrades, gemme, polices } from '../theme/theme';
import { HAUTEUR_BARRE_ONGLETS } from './BarreOnglets';
import { usePleinEcran } from './PleinEcran';

// Fond des écrans : transparent, le ciel étoilé est peint une fois pour toute l'appli, derrière
// le bandeau, les écrans et la barre d'onglets (`FondEtoile`, dans `(onglets)/_layout.tsx`).
export function Fond({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.fond, style]}>{children}</View>;
}

// Ciel de nuit du fichier Figma (nébuleuses, poussière, étoiles, reflets en diagonale), en image.
// Sur le web, sans `imageStyle`, l'image garde sa taille d'origine (1440 × 900) : le navigateur
// d'un téléphone élargit alors la page à 1440 de large et tout s'affiche en tout petit.
export function FondEtoile({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <ImageBackground
      source={require('../../assets/fond-nuit.jpg')}
      resizeMode="cover"
      style={[styles.fond, styles.fondEtoile, style]}
      imageStyle={styles.imageFond}
    >
      {children}
    </ImageBackground>
  );
}

export function Titre({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const { width } = useWindowDimensions();
  return <Text style={[styles.titre, width >= 640 && styles.titreGrand, style]}>{children}</Text>;
}

// Petite ligne dorée en capitales, précédée d'un losange (« ◆ STATISTIQUES »).
export function Surtitre({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <View style={styles.surtitreLigne}>
      <Text style={styles.losange}>◆</Text>
      <Text style={[styles.surtitre, style]}>{children}</Text>
    </View>
  );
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

// Panneau des écrans Figma : fond sombre qui tourne au violet vers le bas, liseré doré en bas.
// `or` : panneau mis en valeur, brun doré avec un cadre d'or et un halo.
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
      <LinearGradient
        colors={or ? degrades.panneauOr : degrades.panneau}
        style={[StyleSheet.absoluteFill, styles.arrondi]}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}

// Pastille carrée d'icône (tuiles, quêtes, panneaux), violette ou dorée.
export function PastilleIcone({
  icone,
  or = false,
  taille = 34,
  style,
}: {
  icone: string;
  or?: boolean;
  taille?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <LinearGradient
      colors={or ? degrades.or : degrades.pastille}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[
        styles.pastilleIcone,
        { width: taille, height: taille, borderRadius: Math.round(taille * 0.3) },
        style,
      ]}
    >
      <Text style={[styles.pastilleIconeTexte, { fontSize: Math.round(taille * 0.46) }, or && { color: couleurs.violetFonce }]}>
        {icone}
      </Text>
    </LinearGradient>
  );
}

// Chiffre encadré (Figma « Accueil / Tuile stat ») : pastille d'icône, chiffre en gras,
// intitulé en petites capitales. `compact` : version téléphone, plus basse.
export function TuileStat({
  valeur,
  titre,
  icone,
  or = false,
  compact = false,
  petite = false,
  style,
}: {
  valeur: string | number;
  titre: string;
  icone?: string;
  or?: boolean;
  compact?: boolean;
  // Encore plus basse que `compact`, chiffre et intitulé côte à côte : chiffres de la page
  // principale sur téléphone, pour laisser la place au sachet.
  petite?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.tuile, compact && styles.tuileCompacte, petite && styles.tuilePetite, or && styles.tuileOr, style]}>
      <LinearGradient
        colors={or ? degrades.tuileOr : degrades.tuile}
        style={[StyleSheet.absoluteFill, { borderRadius: compact || petite ? 9 : 11 }]}
        pointerEvents="none"
      />
      {icone ? <PastilleIcone icone={icone} or={or} taille={petite ? 22 : 34} /> : null}
      <View style={[styles.tuileTextes, petite && styles.tuileTextesPetite]}>
        <Text
          style={[styles.tuileValeur, (compact || petite) && styles.tuileValeurCompacte, or && styles.tuileValeurOr]}
          // Jamais de « … » : sur téléphone le chiffre rétrécit pour tenir, sur le web la tuile
          // est assez large ; l'intitulé passe sur deux lignes s'il le faut.
          numberOfLines={Platform.OS === 'web' ? undefined : 1}
          adjustsFontSizeToFit
        >
          {valeur}
        </Text>
        <Text style={[styles.tuileTitre, compact && styles.tuileTitreCompact, petite && styles.tuileTitrePetit, or && styles.tuileTitreOr]}>
          {titre}
        </Text>
      </View>
    </View>
  );
}

type VarianteBouton = 'or' | 'violet' | 'danger' | 'discret';

// Boutons des écrans Figma : doré en pilule et en capitales pour l'action principale,
// violet aux angles arrondis pour les autres.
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
      ? degrades.orBouton
      : variante === 'violet'
        ? degrades.violet
        : variante === 'danger'
          ? (['#E0607A', couleurs.rouge] as const)
          : null;
  const couleurTexte = variante === 'or' ? couleurs.violetFonce : variante === 'discret' ? couleurs.orClair : couleurs.texte;
  const majuscules = variante === 'or' && !petit;
  return (
    <Pressable
      onPress={onPress}
      disabled={desactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: desactive }}
      style={({ pressed }) => [
        styles.bouton,
        variante === 'or' && styles.boutonPilule,
        !desactive && variante === 'or' && styles.boutonOr,
        !desactive && variante === 'violet' && styles.boutonViolet,
        !desactive && variante === 'danger' && styles.boutonViolet,
        petit && styles.boutonPetit,
        desactive && styles.desactive,
        pressed && styles.appuye,
        style,
      ]}
    >
      {fond && !desactive ? (
        <LinearGradient colors={fond} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      ) : null}
      <Text
        style={[
          styles.boutonTexte,
          { color: desactive ? couleurs.texteDoux : couleurTexte },
          majuscules && styles.boutonMajuscules,
          variante === 'discret' && styles.boutonDiscret,
          petit && styles.boutonTextePetit,
        ]}
      >
        {majuscules ? `✦  ${titre}` : titre}
      </Text>
    </Pressable>
  );
}

export function BarreProgression({ valeur, max }: { valeur: number; max: number }) {
  const part = max > 0 ? Math.min(1, valeur / max) : 0;
  return (
    <View style={styles.barre}>
      <LinearGradient
        colors={[couleurs.orFonce, couleurs.or, couleurs.orClair]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.barreRemplie, { width: `${part * 100}%` }]}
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

// Puce en pilule (filtres, types de quêtes) : dorée quand elle est choisie.
// `or` : texte et bord dorés (raretés noir et or).
export function Puce({
  titre,
  icone,
  choisie,
  or = false,
  pastille,
  onPress,
  accessibilityLabel,
}: {
  titre: string;
  icone?: string;
  choisie: boolean;
  or?: boolean;
  // Petit chiffre doré à droite (choses qui attendent).
  pastille?: number;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: choisie }}
      style={({ pressed }) => [styles.puce, or && styles.puceOr, choisie && styles.puceChoisie, pressed && styles.appuye]}
    >
      {choisie ? (
        <LinearGradient colors={degrades.choisi} style={[StyleSheet.absoluteFill, styles.puceFond]} pointerEvents="none" />
      ) : null}
      {icone ? <Text style={[styles.puceTexte, (choisie || or) && styles.puceTexteOr]}>{icone}</Text> : null}
      <Text style={[styles.puceTexte, (choisie || or) && styles.puceTexteOr]}>{titre}</Text>
      {pastille ? (
        <View style={styles.pucePastille}>
          <Text style={styles.pucePastilleTexte}>{pastille}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

// Losange de couleur d'une rareté, qui brille un peu.
export function Gemme({ rarete, taille = 12 }: { rarete: string; taille?: number }) {
  const { couleurs: teintes, lueur } = gemme(rarete);
  const cote = Math.round(taille * 0.72);
  return (
    <View style={{ width: taille, height: taille + 2, alignItems: 'center', justifyContent: 'center' }}>
      <LinearGradient
        colors={teintes}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: cote,
          height: cote,
          borderRadius: 1.5,
          transform: [{ rotate: '45deg' }, { scaleY: 1.12 }],
          boxShadow: `0px 0px 6px ${lueur}B3`,
        }}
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
  fondEtoile: {
    backgroundColor: couleurs.nuit,
    overflow: 'hidden',
  },
  imageFond: {
    width: '100%',
    height: '100%',
  },
  arrondi: {
    borderRadius: 15,
  },
  // Marges en haut et en bas pour que le halo de la puce choisie ne soit pas coupé.
  rangee: {
    marginHorizontal: -16,
    marginVertical: -10,
    flexGrow: 0,
  },
  rangeeContenu: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 30,
    lineHeight: 40,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  titreGrand: {
    fontSize: 38,
    lineHeight: 51,
  },
  surtitreLigne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  losange: {
    color: couleurs.or,
    fontSize: 7,
    fontWeight: '700',
  },
  surtitre: {
    color: couleurs.orClair,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  sousTitre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 22,
    lineHeight: 29,
  },
  texte: {
    color: couleurs.texte,
    fontSize: 14,
    fontWeight: '600',
  },
  doux: {
    color: couleurs.texteDoux,
    fontWeight: '500',
  },
  panneau: {
    borderRadius: 16,
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    borderLeftColor: 'rgba(255,255,255,0.10)',
    borderRightColor: 'rgba(255,255,255,0.10)',
    borderBottomColor: 'rgba(216,169,59,0.70)',
    paddingVertical: 18,
    paddingHorizontal: 18,
    gap: 10,
    boxShadow: '0px 16px 40px rgba(0,0,0,0.55)',
  },
  panneauOr: {
    borderTopColor: couleurs.orClair,
    borderLeftColor: couleurs.or,
    borderRightColor: couleurs.or,
    borderBottomColor: couleurs.orFonce,
    boxShadow: '0px 16px 40px rgba(0,0,0,0.55), 0px 0px 18px rgba(216,169,59,0.30)',
  },
  pastilleIcone: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  pastilleIconeTexte: {
    color: couleurs.texte,
    fontWeight: '700',
    textAlign: 'center',
  },
  tuile: {
    minWidth: 0,
    flexGrow: 1,
    flexBasis: 140,
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.04)',
    borderLeftColor: 'rgba(255,255,255,0.12)',
    borderRightColor: 'rgba(255,255,255,0.12)',
    borderBottomColor: 'rgba(255,255,255,0.22)',
    boxShadow: '0px 8px 20px rgba(0,0,0,0.45)',
  },
  tuileCompacte: {
    height: 52,
    gap: 8,
    paddingLeft: 8,
    paddingRight: 6,
    borderRadius: 10,
  },
  tuilePetite: {
    height: 38,
    gap: 8,
    paddingLeft: 8,
    paddingRight: 8,
    borderRadius: 10,
  },
  tuileTextesPetite: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: 6,
  },
  tuileTitrePetit: {
    fontSize: 8,
    letterSpacing: 0.8,
  },
  tuileOr: {
    borderTopColor: couleurs.orClair,
    borderLeftColor: couleurs.or,
    borderRightColor: couleurs.or,
    borderBottomColor: couleurs.orFonce,
    boxShadow: '0px 8px 20px rgba(0,0,0,0.45), 0px 0px 18px rgba(216,169,59,0.35)',
  },
  tuileTextes: {
    flex: 1,
    minWidth: 0,
  },
  tuileValeur: {
    color: couleurs.texte,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  tuileValeurCompacte: {
    fontSize: 15,
    lineHeight: 18,
  },
  tuileValeurOr: {
    color: couleurs.orClair,
  },
  tuileTitre: {
    color: couleurs.texteDoux,
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  tuileTitreCompact: {
    fontSize: 7,
    letterSpacing: 0.6,
  },
  tuileTitreOr: {
    color: 'rgba(245,217,138,0.8)',
  },
  bouton: {
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutonPilule: {
    minHeight: 46,
    borderRadius: 999,
    paddingHorizontal: 28,
  },
  boutonTexte: {
    fontSize: 13,
    fontWeight: '700',
  },
  boutonMajuscules: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  boutonOr: {
    borderWidth: 1,
    borderColor: 'rgba(255,247,217,0.8)',
    boxShadow: '0px 8px 18px rgba(0,0,0,0.45), 0px 0px 24px rgba(216,169,59,0.45)',
  },
  boutonViolet: {
    borderWidth: 1,
    borderTopColor: 'rgba(217,178,255,0.6)',
    borderLeftColor: 'rgba(217,178,255,0.3)',
    borderRightColor: 'rgba(217,178,255,0.3)',
    borderBottomColor: 'rgba(255,255,255,0.08)',
    boxShadow: '0px 6px 16px rgba(0,0,0,0.4)',
  },
  boutonPetit: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: 10,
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
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(230,220,238,0.08)',
  },
  barreRemplie: {
    height: '100%',
    borderRadius: 4,
    boxShadow: '0px 0px 8px rgba(216,169,59,0.5)',
  },
  puce: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(43,17,56,0.70)',
  },
  puceOr: {
    borderColor: 'rgba(216,169,59,0.55)',
  },
  puceChoisie: {
    backgroundColor: 'transparent',
    borderColor: 'rgba(216,169,59,0.45)',
    borderBottomColor: couleurs.orClair,
    boxShadow: '0px 0px 16px rgba(216,169,59,0.40)',
  },
  puceFond: {
    borderRadius: 999,
  },
  puceTexte: {
    color: couleurs.texteDoux,
    fontSize: 13,
    fontWeight: '700',
  },
  puceTexteOr: {
    color: couleurs.orClair,
  },
  pucePastille: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: couleurs.or,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pucePastilleTexte: {
    color: '#2A0F38',
    fontSize: 11,
    fontWeight: '900',
  },
  pastille: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(139,63,178,0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  pastilleOr: {
    backgroundColor: couleurs.orClair,
    borderColor: 'transparent',
    borderRadius: 999,
    paddingHorizontal: 10,
  },
  pastilleTexte: {
    color: couleurs.texte,
    fontSize: 11,
    fontWeight: '800',
  },
  pastilleTexteOr: {
    color: couleurs.violetFonce,
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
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
  const { top, bottom } = useSafeAreaInsets();
  // La barre d'onglets flotte au-dessus du bas de l'écran : le contenu s'arrête avant elle.
  const pleinEcran = usePleinEcran();
  const sousLaBarre = pleinEcran ? 16 : HAUTEUR_BARRE_ONGLETS + bottom + 20;
  return (
    <Fond>
      <ScrollView
        contentContainerStyle={[
          stylesEcran.contenu,
          { paddingTop: top + 20, paddingBottom: sousLaBarre, gap },
          remplir && stylesEcran.remplir,
        ]}
      >
        {children}
      </ScrollView>
    </Fond>
  );
}

const stylesEcran = StyleSheet.create({
  remplir: {
    flexGrow: 1,
  },
  contenu: {
    paddingHorizontal: 16,
    width: '100%',
    maxWidth: 892,
    alignSelf: 'center',
  },
});
