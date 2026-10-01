import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { aEtat, CarteEnJeu, Partie } from '../../combat/partie';
import { Coeur } from '../carte/dessins';
import { initiales } from '../carte/infosCarte';
import { couleurs, degrades } from '../../theme/theme';
import { FORMAT_CARTE_JEU } from './formats';

// Rôle de la carte dans ce que le joueur est en train de faire.
export type Surbrillance = 'selection' | 'cible' | null;

type Props = {
  partie: Partie;
  carte: CarteEnJeu;
  // Vrai si la vie et l'attaque sont les valeurs d'essai de data/regles.json.
  essai: boolean;
  largeur?: number;
  surbrillance?: Surbrillance;
  // Carte grisée : elle ne peut pas servir pour ce qu'on est en train de faire.
  attenuee?: boolean;
  onPress?: () => void;
};

export { FORMAT_CARTE_JEU };

// États en cours d'une carte, en texte court pour l'affichage.
export function etatsDeCarte(partie: Partie, carte: CarteEnJeu): string[] {
  return [
    aEtat(partie, carte, 'endormie') && 'ne peut pas attaquer',
    aEtat(partie, carte, 'immunisee') && 'immunisée',
    aEtat(partie, carte, 'sans_effet') && 'effet bloqué',
    aEtat(partie, carte, 'condamnee') && 'condamnée',
    carte.aAttaque && 'a attaqué',
    carte.genre === 'personnage' && carte.effetUtilise && 'effet utilisé',
  ].filter((e): e is string => typeof e === 'string');
}

// Une carte pendant une partie, en petit, dans le style des cartes de la collection :
// attaque à gauche, vie dans le cœur à droite, états en pastilles.
export function CarteJeu({
  partie,
  carte,
  essai,
  largeur = 100,
  surbrillance = null,
  attenuee = false,
  onPress,
}: Props) {
  const f = largeur / 100;
  const sort = carte.genre === 'sort';
  const blessee = carte.genre === 'personnage' && carte.vie < carte.vieBase;
  const icones = [
    aEtat(partie, carte, 'endormie') && '💤',
    aEtat(partie, carte, 'immunisee') && '🛡',
    aEtat(partie, carte, 'sans_effet') && '⊘',
    aEtat(partie, carte, 'condamnee') && '⚖',
    carte.aAttaque && '✓',
  ].filter(Boolean);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={`${carte.nom}${surbrillance === 'cible' ? ', cible possible' : ''}`}
      style={({ pressed }) => [
        styles.cadre,
        {
          width: largeur,
          height: largeur * FORMAT_CARTE_JEU,
          borderRadius: 10 * f,
          padding: 4 * f,
        },
        surbrillance === 'selection' && styles.selection,
        surbrillance === 'cible' && styles.cible,
        attenuee && styles.attenuee,
        pressed && onPress ? styles.appuye : null,
      ]}
    >
      <LinearGradient
        colors={sort ? ['#3E6FB0', '#1F3561', '#152445'] : ['#9B4FC4', '#5C1F73', '#3B1450']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: 10 * f }]}
      />
      <LinearGradient
        colors={sort ? ['#E6EEF8', '#C4D3E8'] : ['#EFE8F4', '#D5C9E0']}
        style={[styles.corps, { borderRadius: 7 * f, padding: 4 * f }]}
      >
        <Text style={[styles.nom, { fontSize: Math.max(9, 11 * f) }]} numberOfLines={1}>
          {carte.nom}
        </Text>
        <LinearGradient
          colors={sort ? ['#6D9BD6', '#2B4C85'] : [couleurs.violetVif, couleurs.violetFonce]}
          style={[styles.illustration, { borderRadius: 5 * f }]}
        >
          <Text style={[styles.initiales, { fontSize: 22 * f }]}>{sort ? '✦' : initiales(carte.nom)}</Text>
          {icones.length > 0 ? (
            <View style={[styles.icones, { top: 2 * f, right: 3 * f }]}>
              <Text style={{ fontSize: 10 * f }}>{icones.join(' ')}</Text>
            </View>
          ) : null}
          {!sort && carte.nomEffet && !carte.effetUtilise && carte.regle ? (
            <View style={[styles.effetDispo, { bottom: 3 * f, left: 3 * f, paddingHorizontal: 4 * f }]}>
              <Text style={[styles.effetDispoTexte, { fontSize: Math.max(7, 8 * f) }]}>EFFET</Text>
            </View>
          ) : null}
        </LinearGradient>
        {sort ? (
          <Text style={[styles.sortTexte, { fontSize: Math.max(8, 9 * f) }]}>SORT</Text>
        ) : (
          <View style={styles.stats}>
            <LinearGradient
              colors={degrades.or}
              style={[styles.badge, { width: 24 * f, height: 24 * f, borderRadius: 5 * f }]}
            >
              <Text style={[styles.badgeTexte, { fontSize: 12 * f }]}>{carte.attaque}</Text>
            </LinearGradient>
            {essai ? <Text style={[styles.essai, { fontSize: Math.max(7, 8 * f) }]}>essai</Text> : null}
            <View style={{ width: 26 * f, height: 26 * f, alignItems: 'center', justifyContent: 'center' }}>
              <View style={StyleSheet.absoluteFill}>
                <Coeur
                  taille={26 * f}
                  haut={blessee ? '#F07A8C' : couleurs.violetVif}
                  bas={blessee ? '#A0263C' : '#5C1F73'}
                  contour="rgba(255,255,255,0.6)"
                />
              </View>
              <Text style={[styles.badgeTexteClair, { fontSize: 11 * f, marginTop: -2 * f }]}>{carte.vie}</Text>
            </View>
          </View>
        )}
      </LinearGradient>
      {surbrillance === 'cible' ? (
        <View
          style={[styles.viseur, { width: 24 * f, height: 24 * f, borderRadius: 12 * f, top: -9 * f, right: -9 * f }]}
        >
          <Text style={{ fontSize: 12 * f }}>🎯</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

// Place libre de la salle de classe ; en surbrillance quand on peut y envoyer la carte choisie.
export function PlaceVide({
  numero,
  largeur = 100,
  cible = false,
  onPress,
}: {
  numero: number;
  largeur?: number;
  cible?: boolean;
  onPress?: () => void;
}) {
  const f = largeur / 100;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityLabel={cible ? `Envoyer en place ${numero}` : `Place ${numero} libre`}
      style={[
        styles.vide,
        { width: largeur, height: largeur * FORMAT_CARTE_JEU, borderRadius: 10 * f },
        cible && styles.videCible,
      ]}
    >
      <Text style={[styles.videTexte, cible && styles.videTexteCible]}>{cible ? '＋' : numero}</Text>
      <Text style={[styles.videLegende, cible && styles.videTexteCible]}>{cible ? 'Placer ici' : 'Libre'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cadre: {
    boxShadow: '0px 3px 8px rgba(0,0,0,0.45)',
  },
  selection: {
    boxShadow: `0px 0px 0px 3px ${couleurs.orClair}, 0px 0px 18px ${couleurs.or}`,
    transform: [{ translateY: -4 }],
  },
  cible: {
    boxShadow: `0px 0px 0px 3px ${couleurs.rouge}, 0px 0px 18px ${couleurs.rouge}`,
  },
  attenuee: {
    opacity: 0.45,
  },
  appuye: {
    transform: [{ scale: 0.97 }],
  },
  corps: {
    flex: 1,
    gap: 3,
  },
  nom: {
    color: couleurs.encre,
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  illustration: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initiales: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '900',
  },
  icones: {
    position: 'absolute',
  },
  effetDispo: {
    position: 'absolute',
    backgroundColor: couleurs.or,
    borderRadius: 4,
  },
  effetDispoTexte: {
    color: couleurs.encre,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeTexte: {
    color: couleurs.encre,
    fontWeight: '900',
  },
  badgeTexteClair: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
  essai: {
    color: couleurs.violet,
    fontStyle: 'italic',
    fontWeight: '700',
  },
  sortTexte: {
    color: '#1F3561',
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 2,
  },
  viseur: {
    position: 'absolute',
    boxShadow: '0px 2px 6px rgba(0,0,0,0.5)',
    backgroundColor: couleurs.rouge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vide: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(185,166,200,0.45)',
    backgroundColor: 'rgba(58,27,77,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  videCible: {
    borderStyle: 'solid',
    borderColor: couleurs.orClair,
    backgroundColor: 'rgba(216,169,59,0.18)',
    boxShadow: `0px 0px 14px ${couleurs.or}`,
  },
  videTexte: {
    color: couleurs.texteDoux,
    fontSize: 20,
    fontWeight: '900',
  },
  videLegende: {
    color: couleurs.texteDoux,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  videTexteCible: {
    color: couleurs.orClair,
  },
});
