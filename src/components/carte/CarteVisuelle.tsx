import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { couleurs, StyleRarete, styleRarete } from '../../theme/theme';
import { Coeur, IconeMerge, Rayures } from './dessins';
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
  // En petit, les textes et badges gardent une taille lisible.
  const t = (taille: number, minimum: number) => Math.max(minimum, taille * f);
  const hauteur = largeur * FORMAT_CARTE;
  const bord = Math.max(3, 8 * f);
  const rayon = 12 * f;
  const plein = style.pleineIllustration;
  const numero = `${String(carte.numero).padStart(3, '0')}/${carte.total}`;
  const couleurPied = plein ? couleurs.lavandeClaire : style.texte;

  const badges = (
    <View style={[styles.entete, { gap: 6 * f }]}>
      <BadgeCarre f={Math.max(f, 0.6)} style={style}>
        {carte.genre === 'sort' ? '✦' : (carte.attaque ?? '?')}
      </BadgeCarre>
      <Text
        style={[styles.nom, { fontSize: t(19, 10), color: style.titre }, (plein || style.or) && styles.ombre]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {carte.nom.toUpperCase()}
      </Text>
      {carte.genre === 'personnage' ? (
        <BadgeCoeur f={Math.max(f, 0.6)} style={style}>
          {carte.vie ?? '?'}
        </BadgeCoeur>
      ) : (
        <View style={{ width: 32 * Math.max(f, 0.6) }} />
      )}
    </View>
  );

  const effet =
    !miniature && carte.texte ? (
      <View
        style={[
          styles.effet,
          {
            borderRadius: 9 * f,
            padding: 9 * f,
            gap: 4 * f,
            borderColor: style.or ? couleurs.or : 'rgba(110,47,142,0.45)',
            backgroundColor: style.effet,
          },
        ]}
      >
        <View style={[styles.ligne, { gap: 6 * f }]}>
          <LinearGradient
            colors={style.badge}
            style={[styles.pastille, { borderRadius: 4 * f, paddingHorizontal: 5 * f, paddingVertical: 1.5 * f }]}
          >
            <Text style={[styles.pastilleTexte, { fontSize: t(7.5, 6), color: style.badgeTexte }]}>
              {carte.genre === 'sort' ? 'SORT' : 'EFFET'}
            </Text>
          </LinearGradient>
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
          style={{ fontSize: 10.5 * f, lineHeight: 14 * f, color: plein ? couleurs.lavandeClaire : style.texte }}
          numberOfLines={4}
        >
          {carte.texte}
        </Text>
        {carte.description ? (
          <>
            <View style={[styles.separateur, { backgroundColor: style.accent }]} />
            <Text
              style={[styles.citation, { fontSize: 9 * f, color: plein ? couleurs.texteDoux : style.texte }]}
              numberOfLines={2}
            >
              « {carte.description} »
            </Text>
          </>
        ) : null}
      </View>
    ) : null;

  const pied = !miniature ? (
    <View style={styles.pied}>
      <Text style={[styles.piedTexte, { fontSize: 6.5 * f, color: couleurPied }]}>
        <Text style={{ color: style.accent }}>◆ </Text>
        {rarete.toUpperCase()}
      </Text>
      <Text style={[styles.piedTexte, { fontSize: 6.5 * f, color: couleurPied }]}>{numero}</Text>
      <Text style={[styles.piedTexte, { fontSize: 6.5 * f, color: couleurPied }]}>MERGE CONFLICT TCG</Text>
    </View>
  ) : null;

  return (
    <LinearGradient
      colors={style.cadre}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.carte, { width: largeur, height: hauteur, borderRadius: rayon + bord, padding: bord }]}
      accessibilityLabel={`${carte.nom}, ${rarete}`}
    >
      <LinearGradient colors={style.corps} style={[styles.interieur, { borderRadius: rayon }]}>
        {plein ? <Illustration carte={carte} style={style} f={f} plein /> : null}
        {plein ? (
          <LinearGradient
            colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(10,3,14,0.85)']}
            locations={[0, 0.22, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View style={[styles.contenu, { padding: 8 * f, gap: 7 * f }]}>
          {largeur >= 80 ? badges : null}
          {plein ? (
            <View style={styles.remplissage} />
          ) : (
            <View
              style={[
                styles.cadreIllustration,
                styles.remplissage,
                { borderRadius: 7 * f, borderWidth: Math.max(1.5, 2.5 * f), borderColor: style.accent },
              ]}
            >
              <Illustration carte={carte} style={style} f={f} />
            </View>
          )}
          {effet}
          {pied}
        </View>
        {/* Liseré clair à l'intérieur du cadre, comme sur une carte imprimée. */}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: rayon,
              borderWidth: 1,
              borderColor: style.or ? 'rgba(251,231,161,0.55)' : 'rgba(255,255,255,0.45)',
            },
          ]}
        />
      </LinearGradient>
      {style.brillance ? (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
          locations={[0.3, 0.45, 0.6]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: rayon + bord }]}
        />
      ) : null}
    </LinearGradient>
  );
}

function Illustration({
  carte,
  style,
  f,
  plein = false,
}: {
  carte: InfosCarte;
  style: StyleRarete;
  f: number;
  plein?: boolean;
}) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={style.or ? ['#4A2340', '#1A0A16'] : ['#B98ED0', '#6E2F8E', '#3B1450']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {style.holo ? (
        <LinearGradient
          colors={style.holo}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { opacity: 0.6 }]}
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, styles.centre]}>
        <Text
          style={[
            styles.initiales,
            {
              fontSize: (plein ? 110 : 64) * f,
              color: style.or ? couleurs.orClair : 'rgba(255,255,255,0.9)',
            },
          ]}
        >
          {carte.genre === 'sort' ? '✦' : initiales(carte.nom)}
        </Text>
      </View>
    </View>
  );
}

function BadgeCarre({ f, style, children }: { f: number; style: StyleRarete; children: ReactNode }) {
  const taille = 30 * f;
  return (
    <LinearGradient
      colors={style.badge}
      style={[
        styles.centre,
        {
          width: taille,
          height: taille,
          borderRadius: 6 * f,
          borderWidth: 1,
          borderColor: style.or ? '#FBE7A1' : 'rgba(255,255,255,0.35)',
        },
      ]}
    >
      <Text style={[styles.badgeTexte, { fontSize: 15 * f, color: style.badgeTexte }]}>{children}</Text>
    </LinearGradient>
  );
}

function BadgeCoeur({ f, style, children }: { f: number; style: StyleRarete; children: ReactNode }) {
  const taille = 32 * f;
  return (
    <View style={[styles.centre, { width: taille, height: taille }]}>
      <View style={StyleSheet.absoluteFill}>
        <Coeur
          taille={taille}
          haut={style.badge[0]}
          bas={style.badge[style.badge.length - 1]}
          contour={style.or ? '#FBE7A1' : 'rgba(255,255,255,0.5)'}
        />
      </View>
      <Text style={[styles.badgeTexte, { fontSize: 13 * f, color: style.badgeTexte, marginTop: -2 * f }]}>
        {children}
      </Text>
    </View>
  );
}

// Dos de carte : violet à rayures, emblème rond au centre (d'après la maquette de Mity).
export function DosDeCarte({ largeur = 260 }: { largeur?: number }) {
  const f = largeur / 260;
  const rond = 150 * f;
  return (
    <LinearGradient
      colors={['#5C1F73', '#2A0E38', '#4A1860']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.carte, { width: largeur, height: largeur * FORMAT_CARTE, borderRadius: 20 * f, padding: 8 * f }]}
    >
      <LinearGradient
        colors={['#7B2FA0', '#4A1860', '#6A2590']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.interieur, styles.centre, { borderRadius: 13 * f }]}
      >
        <Rayures couleur="#FFFFFF" ecart={16 * f} opacite={0.07} />
        <View
          style={[
            styles.centre,
            styles.embleme,
            { width: rond, height: rond, borderRadius: rond / 2, borderWidth: Math.max(2, 4 * f), gap: 2 * f },
          ]}
        >
          <IconeMerge taille={46 * f} couleur="#FFFFFF" />
          <Text style={[styles.dosTitre, { fontSize: 17 * f, lineHeight: 18 * f }]}>MERGE</Text>
          <Text style={[styles.dosTitre, { fontSize: 17 * f, lineHeight: 18 * f }]}>CONFLICT</Text>
          <Text style={[styles.dosSous, { fontSize: 8 * f }]}>TCG</Text>
        </View>
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: 13 * f, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
          ]}
        />
      </LinearGradient>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  carte: {
    boxShadow: '0px 6px 14px rgba(0,0,0,0.45)',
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
    letterSpacing: 0.8,
  },
  ombre: {
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 1 },
  },
  badgeTexte: {
    fontWeight: '900',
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
    alignSelf: 'center',
  },
  pastilleTexte: {
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  effetNom: {
    flex: 1,
    fontWeight: '800',
  },
  separateur: {
    height: StyleSheet.hairlineWidth,
    opacity: 0.5,
  },
  citation: {
    fontStyle: 'italic',
    opacity: 0.85,
  },
  pied: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  piedTexte: {
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  embleme: {
    backgroundColor: '#1E0A28',
    borderColor: '#FFFFFF',
  },
  dosTitre: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  dosSous: {
    color: couleurs.lavande,
    fontWeight: '700',
    letterSpacing: 4,
  },
});
