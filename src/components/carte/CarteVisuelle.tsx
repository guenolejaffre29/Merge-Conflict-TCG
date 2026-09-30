import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { couleurs, degradeIllustration, StyleRarete, styleRarete, STYLES_TYPE_SORT } from '../../theme/theme';
import { Coeur, Etincelle, IconeCategorie, IconeMerge, Points, Rayures, Silhouette } from './dessins';
import { GABARIT as G, tailleNom } from './gabarit';
import { illustrationDe } from './illustrations';
import { initiales, InfosCarte } from './infosCarte';

type Props = {
  carte: InfosCarte;
  rarete: string;
  // Largeur en pixels ; la hauteur suit le format d'une carte.
  largeur?: number;
  // Version réduite : nom, badges et illustration seulement.
  miniature?: boolean;
};

export const FORMAT_CARTE = G.format;

// Une carte dessinée dans le style des cartes d'exemple (voir docs/graphisme.md).
// Les cotes viennent de gabarit.ts ; tant qu'une carte n'a pas d'illustration (illustrations.ts),
// sa place est réservée par une silhouette et les initiales.
export function CarteVisuelle({ carte, rarete, largeur = G.largeur, miniature = false }: Props) {
  const style = styleRarete(rarete);
  const f = largeur / G.largeur;
  // En petit, les textes et badges gardent une taille lisible.
  const t = (taille: number, minimum: number) => Math.max(minimum, taille * f);
  const hauteur = largeur * G.format;
  const bord = Math.max(3, G.cadre * f);
  const rayon = G.rayon * f;
  const plein = style.pleineIllustration;
  const sort = carte.genre === 'sort';
  const numero = `${String(carte.numero).padStart(3, '0')}/${carte.total}`;
  const couleurPied = plein ? couleurs.lavandeClaire : style.texte;
  const fb = Math.max(f, miniature ? 0.42 : 0.6);
  const typeSort = carte.typeSort ? STYLES_TYPE_SORT[carte.typeSort] : null;
  const nom = tailleNom(carte.nom);
  const petit = largeur < 80;

  const entete = (
    <View style={[styles.ligne, { height: G.entete.hauteur * fb, gap: 5 * f }]}>
      <BadgeCarre f={fb} style={style}>
        {sort ? (
          <IconeCategorie categorie={carte.categorie ?? 'autres'} taille={17 * fb} couleur={style.badgeTexte} />
        ) : (
          <Text style={[styles.badgeTexte, { fontSize: 15 * fb, color: style.badgeTexte }]}>{carte.attaque ?? '?'}</Text>
        )}
      </BadgeCarre>
      <Text
        style={[
          styles.nom,
          {
            fontSize: t(nom.taille, miniature ? 6 : 8),
            lineHeight: t(nom.taille, miniature ? 6 : 8) * 1.08,
            color: style.titre,
          },
          (plein || style.or) && styles.ombre,
        ]}
        numberOfLines={miniature ? 1 : nom.lignes}
      >
        {carte.nom.toUpperCase()}
      </Text>
      {sort ? (
        typeSort && !miniature ? (
          <LinearGradient
            colors={typeSort.couleurs}
            style={[styles.typeSort, { borderRadius: 4 * f, paddingHorizontal: 4 * f, paddingVertical: 2 * f }]}
          >
            <Text style={[styles.typeSortTexte, { fontSize: t(7, 5.5), color: typeSort.texte }]}>{typeSort.libelle}</Text>
          </LinearGradient>
        ) : (
          <View style={{ width: G.entete.badge * fb }} />
        )
      ) : (
        <BadgeCoeur f={fb} style={style}>
          {carte.vie ?? '?'}
        </BadgeCoeur>
      )}
    </View>
  );

  const texteEffet = carte.texte ?? '';
  const long = texteEffet.length > 100;
  const couleurTexte = plein ? couleurs.lavandeClaire : style.texte;
  const effet =
    !miniature && (carte.texte || carte.description) ? (
      <View
        style={[
          styles.effet,
          !plein && styles.remplissage,
          !carte.texte && styles.centreVertical,
          {
            borderRadius: G.effet.rayon * f,
            padding: G.effet.marge * f,
            gap: 4 * f,
            borderColor: style.or ? couleurs.or : 'rgba(110,47,142,0.45)',
            backgroundColor: style.effet,
          },
        ]}
      >
        {/* Filigrane de l'emblème, comme sur les cartes imprimées. */}
        <View pointerEvents="none" style={[styles.filigrane, { right: 4 * f, bottom: 2 * f }]}>
          <IconeMerge taille={64 * f} couleur={style.or || plein ? couleurs.orClair : couleurs.violet} />
        </View>
        {carte.texte ? (
          <>
            <View style={[styles.ligne, { gap: 6 * f }]}>
              <LinearGradient
                colors={style.badge}
                style={[styles.pastille, { borderRadius: 4 * f, paddingHorizontal: 5 * f, paddingVertical: 1.5 * f }]}
              >
                <Text style={[styles.pastilleTexte, { fontSize: t(G.effet.pastille, 5.5), color: style.badgeTexte }]}>
                  {sort ? 'SORT' : 'EFFET'}
                </Text>
              </LinearGradient>
              {carte.etiquette ? (
                <Text
                  style={[styles.effetNom, { fontSize: G.effet.titre * f, color: plein ? '#FFFFFF' : style.titre }]}
                  numberOfLines={1}
                >
                  {carte.etiquette}
                </Text>
              ) : null}
            </View>
            <Text
              style={{
                fontSize: (long ? G.effet.texte - 1 : G.effet.texte) * f,
                lineHeight: (long ? G.effet.interligne - 1.5 : G.effet.interligne) * f,
                color: couleurTexte,
              }}
              numberOfLines={long ? 6 : 5}
            >
              {texteEffet}
            </Text>
          </>
        ) : null}
        {carte.description ? (
          <View style={[styles.citationBloc, !plein && carte.texte ? styles.enBas : null, { gap: 4 * f }]}>
            {carte.texte ? <View style={[styles.separateur, { backgroundColor: style.accent }]} /> : null}
            <Text
              style={[
                styles.citation,
                {
                  fontSize: G.effet.citation * (carte.texte ? 1 : 1.25) * f,
                  lineHeight: G.effet.citation * (carte.texte ? 1.3 : 1.6) * f,
                  color: couleurTexte,
                },
                !carte.texte && styles.citationSeule,
              ]}
              numberOfLines={carte.texte ? 2 : 4}
            >
              « {carte.description} »
            </Text>
          </View>
        ) : null}
      </View>
    ) : null;

  const pied = !miniature ? (
    <View style={[styles.pied, { height: G.pied.hauteur * f }]}>
      <Text style={[styles.piedTexte, { fontSize: G.pied.texte * f, color: couleurPied }]}>
        <Text style={{ color: style.or ? couleurs.orClair : style.accent }}>{style.symbole} </Text>
        {rarete.toUpperCase()}
      </Text>
      <Text style={[styles.piedTexte, { fontSize: G.pied.texte * f, color: couleurPied }]}>{numero}</Text>
      <Text style={[styles.piedTexte, { fontSize: G.pied.texte * f, color: couleurPied }]}>MERGE CONFLICT TCG</Text>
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
            colors={['rgba(0,0,0,0.5)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(10,3,14,0.85)']}
            locations={[0, 0.2, 0.42, 1]}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View style={[styles.contenu, { padding: (petit ? 4 : G.marge) * f, gap: G.espace * f }]}>
          {!petit ? entete : null}
          {plein ? (
            <View style={styles.remplissage} />
          ) : (
            <View
              style={[
                styles.cadreIllustration,
                miniature ? styles.remplissage : { height: G.illustration.hauteur * f },
                {
                  borderRadius: G.illustration.rayon * f,
                  borderWidth: Math.max(1.5, G.illustration.bordure * f),
                  borderColor: style.accent,
                },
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

// Illustration de la carte, ou sa place réservée : silhouette de prof (ou étincelle de sort) et initiales.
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
  const sort = carte.genre === 'sort';
  const image = illustrationDe(carte.id);
  const encre = style.or ? couleurs.orClair : '#FFFFFF';
  const taille = (plein ? 190 : 150) * f;
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={degradeIllustration(sort, style.or)}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {image ? (
        <Image source={image} resizeMode="cover" style={StyleSheet.absoluteFill} />
      ) : (
        <>
          <Points couleur={encre} ecart={Math.max(6, 11 * f)} opacite={0.18} />
          <View
            style={[StyleSheet.absoluteFill, sort ? styles.centre : styles.basCentre, plein && { bottom: '38%' }]}
          >
            {sort ? (
              <Etincelle taille={taille * 0.85} couleur={encre} opacite={0.55} />
            ) : (
              <Silhouette taille={taille * 0.95} couleur={encre} opacite={0.22} />
            )}
          </View>
          {!sort ? (
            <View
              style={[
                StyleSheet.absoluteFill,
                styles.basCentre,
                { paddingBottom: taille * 0.14 },
                plein && { bottom: '38%' },
              ]}
            >
              <Text
                style={[
                  styles.initiales,
                  { fontSize: (plein ? 44 : 30) * f, color: encre, letterSpacing: 3 * f },
                  styles.ombre,
                ]}
              >
                {initiales(carte.nom)}
              </Text>
            </View>
          ) : null}
        </>
      )}
      {style.holo ? (
        <LinearGradient
          colors={style.holo}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { opacity: image ? 0.3 : 0.42 }]}
        />
      ) : null}
    </View>
  );
}

function BadgeCarre({ f, style, children }: { f: number; style: StyleRarete; children: ReactNode }) {
  const taille = G.entete.badge * f;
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
      {children}
    </LinearGradient>
  );
}

function BadgeCoeur({ f, style, children }: { f: number; style: StyleRarete; children: ReactNode }) {
  const taille = G.entete.coeur * f;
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
  centreVertical: {
    justifyContent: 'center',
  },
  basCentre: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nom: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  ombre: {
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 1 },
  },
  badgeTexte: {
    fontWeight: '900',
  },
  typeSort: {
    alignSelf: 'center',
  },
  typeSortTexte: {
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  cadreIllustration: {
    overflow: 'hidden',
  },
  initiales: {
    fontWeight: '900',
  },
  remplissage: {
    flex: 1,
  },
  effet: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  filigrane: {
    position: 'absolute',
    opacity: 0.06,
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
  citationBloc: {},
  enBas: {
    marginTop: 'auto',
  },
  separateur: {
    height: StyleSheet.hairlineWidth,
    opacity: 0.5,
  },
  citation: {
    fontStyle: 'italic',
    opacity: 0.85,
  },
  citationSeule: {
    textAlign: 'center',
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
