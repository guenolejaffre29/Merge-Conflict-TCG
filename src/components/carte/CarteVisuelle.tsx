import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { couleurs, degrades, styleRarete } from '../../theme/theme';
import { initiales, InfosCarte } from './infosCarte';

type Props = {
  carte: InfosCarte;
  rarete: string;
  // Largeur en pixels ; la hauteur suit le format d'une carte.
  largeur?: number;
  // Version réduite : nom, badges et illustration seulement.
  miniature?: boolean;
};

export const FORMAT_CARTE = 1.4;

// Une carte dessinée dans le style des cartes d'exemple (voir docs/graphisme.md).
// En attendant les photos des profs, l'illustration montre les initiales.
export function CarteVisuelle({ carte, rarete, largeur = 260, miniature = false }: Props) {
  const style = styleRarete(rarete);
  const f = largeur / 260;
  const hauteur = largeur * FORMAT_CARTE;
  const bord = Math.max(3, 7 * f);
  const rayon = 14 * f;
  const plein = style.pleineIllustration;
  // En petit, les textes et badges gardent une taille lisible.
  const t = (taille: number, minimum: number) => Math.max(minimum, taille * f);
  const numero = `${String(carte.numero).padStart(3, '0')}/${carte.total}`;

  const illustration = (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={
          style.badge === couleurs.or ? [couleurs.violetFonce, '#120812'] : [couleurs.violetVif, couleurs.violetFonce]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {style.holo ? (
        <LinearGradient
          colors={style.holo}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { opacity: 0.55 }]}
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, styles.centre]}>
        <Text
          style={[
            styles.initiales,
            {
              fontSize: (plein ? 110 : 64) * f,
              color: style.badge === couleurs.or ? couleurs.orClair : 'rgba(255,255,255,0.85)',
            },
          ]}
        >
          {carte.genre === 'sort' ? '✦' : initiales(carte.nom)}
        </Text>
      </View>
    </View>
  );

  const badges = (
    <View style={[styles.entete, { gap: 6 * f }]}>
      <Badge f={Math.max(f, 0.6)} fond={style.badge} texte={style.badgeTexte} forme="carre">
        {carte.genre === 'sort' ? '✦' : (carte.attaque ?? '?')}
      </Badge>
      <Text
        style={[styles.nom, { fontSize: t(19, 10), color: style.titre }, plein && styles.ombre]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {carte.nom.toUpperCase()}
      </Text>
      {carte.genre === 'personnage' ? (
        <Badge f={Math.max(f, 0.6)} fond={style.badge} texte={style.badgeTexte} forme="coeur">
          {carte.vie ?? '?'}
        </Badge>
      ) : (
        <View style={{ width: 30 * Math.max(f, 0.6) }} />
      )}
    </View>
  );

  const effet =
    !miniature && carte.texte ? (
      <View
        style={[
          styles.effet,
          {
            borderRadius: 10 * f,
            padding: 9 * f,
            gap: 4 * f,
            borderColor: style.badge,
            backgroundColor: plein
              ? 'rgba(20,8,26,0.78)'
              : style.badge === couleurs.or
                ? '#2E1638'
                : couleurs.lavandeClaire,
          },
        ]}
      >
        <View style={[styles.ligne, { gap: 6 * f }]}>
          <View
            style={[
              styles.pastille,
              {
                backgroundColor: style.badge,
                borderRadius: 4 * f,
                paddingHorizontal: 5 * f,
              },
            ]}
          >
            <Text style={[styles.pastilleTexte, { fontSize: 8 * f, color: style.badgeTexte }]}>
              {carte.genre === 'sort' ? 'SORT' : 'EFFET'}
            </Text>
          </View>
          {carte.etiquette ? (
            <Text
              style={[styles.effetNom, { fontSize: 12 * f, color: plein ? '#FFFFFF' : style.titre }]}
              numberOfLines={1}
            >
              {carte.etiquette}
            </Text>
          ) : null}
        </View>
        <Text
          style={[
            {
              fontSize: 10.5 * f,
              color: plein ? couleurs.lavandeClaire : style.texte,
            },
          ]}
          numberOfLines={4}
        >
          {carte.texte}
        </Text>
        {carte.description ? (
          <Text
            style={[
              styles.citation,
              {
                fontSize: 9 * f,
                color: plein ? couleurs.texteDoux : style.texte,
              },
            ]}
            numberOfLines={2}
          >
            « {carte.description} »
          </Text>
        ) : null}
      </View>
    ) : null;

  const pied = !miniature ? (
    <View style={styles.pied}>
      <Text
        style={[
          styles.piedTexte,
          {
            fontSize: 7 * f,
            color: plein ? couleurs.lavandeClaire : style.texte,
          },
        ]}
      >
        ● {rarete.toUpperCase()}
      </Text>
      <Text
        style={[
          styles.piedTexte,
          {
            fontSize: 7 * f,
            color: plein ? couleurs.lavandeClaire : style.texte,
          },
        ]}
      >
        {numero}
      </Text>
      <Text
        style={[
          styles.piedTexte,
          {
            fontSize: 7 * f,
            color: plein ? couleurs.lavandeClaire : style.texte,
          },
        ]}
      >
        MERGE CONFLICT TCG
      </Text>
    </View>
  ) : null;

  return (
    <LinearGradient
      colors={style.cadre}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.carte,
        {
          width: largeur,
          height: hauteur,
          borderRadius: rayon + bord,
          padding: bord,
        },
      ]}
      accessibilityLabel={`${carte.nom}, ${rarete}`}
    >
      <View style={[styles.interieur, { borderRadius: rayon, backgroundColor: style.corps }]}>
        {plein ? illustration : null}
        {plein ? (
          <LinearGradient
            colors={['rgba(0,0,0,0.35)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']}
            locations={[0, 0.35, 1]}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View style={[styles.contenu, { padding: 9 * f, gap: 8 * f }]}>
          {largeur >= 80 ? badges : null}
          {plein ? (
            <View style={styles.remplissage} />
          ) : (
            <View
              style={[
                styles.cadreIllustration,
                {
                  borderRadius: 8 * f,
                  borderWidth: Math.max(1.5, 2.5 * f),
                  borderColor: style.badge,
                },
                styles.remplissage,
              ]}
            >
              {illustration}
            </View>
          )}
          {effet}
          {pied}
        </View>
      </View>
    </LinearGradient>
  );
}

function Badge({
  f,
  fond,
  texte,
  forme,
  children,
}: {
  f: number;
  fond: string;
  texte: string;
  forme: 'carre' | 'coeur';
  children: React.ReactNode;
}) {
  const taille = 30 * f;
  if (forme === 'coeur') {
    return (
      <View style={[styles.centre, { width: taille, height: taille }]}>
        <Text style={[styles.coeur, { fontSize: 36 * f, lineHeight: 38 * f, color: fond }]}>♥</Text>
        <Text style={[styles.badgeTexte, { fontSize: 14 * f, color: texte, marginTop: -3 * f }]}>{children}</Text>
      </View>
    );
  }
  return (
    <View
      style={[
        styles.centre,
        {
          width: taille,
          height: taille,
          borderRadius: 6 * f,
          backgroundColor: fond,
        },
      ]}
    >
      <Text style={[styles.badgeTexte, { fontSize: 15 * f, color: texte }]}>{children}</Text>
    </View>
  );
}

// Dos de carte : pour les cartes pas encore retournées à l'ouverture d'un booster.
export function DosDeCarte({ largeur = 260 }: { largeur?: number }) {
  const f = largeur / 260;
  return (
    <LinearGradient
      colors={degrades.or}
      style={[
        styles.carte,
        {
          width: largeur,
          height: largeur * FORMAT_CARTE,
          borderRadius: 21 * f,
          padding: 7 * f,
        },
      ]}
    >
      <LinearGradient colors={degrades.violet} style={[styles.interieur, styles.centre, { borderRadius: 14 * f }]}>
        <Text style={[styles.dosTitre, { fontSize: 26 * f }]}>MERGE</Text>
        <Text style={[styles.dosTitre, { fontSize: 26 * f }]}>CONFLICT</Text>
        <Text style={[styles.dosSous, { fontSize: 11 * f }]}>TCG</Text>
      </LinearGradient>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  carte: {
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  interieur: {
    flex: 1,
    overflow: 'hidden',
  },
  contenu: {
    flex: 1,
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nom: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  ombre: {
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 1 },
  },
  badgeTexte: {
    fontWeight: '900',
    position: 'absolute',
  },
  coeur: {
    textAlign: 'center',
  },
  cadreIllustration: {
    overflow: 'hidden',
  },
  initiales: {
    fontWeight: '900',
    letterSpacing: 2,
  },
  remplissage: {
    flex: 1,
  },
  effet: {
    borderWidth: 1,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pastille: {
    paddingVertical: 1,
  },
  pastilleTexte: {
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  effetNom: {
    flex: 1,
    fontWeight: '800',
  },
  citation: {
    fontStyle: 'italic',
    opacity: 0.8,
  },
  pied: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  piedTexte: {
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  dosTitre: {
    color: couleurs.orClair,
    fontWeight: '900',
    letterSpacing: 3,
  },
  dosSous: {
    color: couleurs.lavande,
    fontWeight: '700',
    letterSpacing: 6,
    marginTop: 4,
  },
});
