// Carte sort, d'après la page « Sorts » du fichier Figma (cartes de 630 × 880) : cadre bleu nuit,
// nom dans un bandeau, hexagone + / − / ± du type, illustration en arche, ruban « SORT · BONUS »
// et effet centré. Trois versions : Commune, Holographique (reflet sur l'arche) et Full Art
// (l'illustration couvre toute la carte).

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient as Degrade, Polygon, RadialGradient, Stop } from 'react-native-svg';

import { useIllustrationEnLigne } from '../../cartesEnLigne/IllustrationsProvider';
import { STYLES_TYPE_SORT } from '../../theme/theme';
import { avecOpacite } from './decor';
import { Etincelle, IconeCategorie } from './dessins';
import { GABARIT } from './gabarit';
import { IMAGE_PLEINE, illustrationDe } from './illustrations';
import { EFFET_A_ECRIRE, InfosCarte, texteNumero } from './infosCarte';
import { POSITIONS_REFLET, refletDansLesCoins } from './reflet';
import { SymboleRarete } from './SymboleRarete';

type Props = {
  carte: InfosCarte;
  rarete: string;
  largeur: number;
  miniature?: boolean;
  // Voir CarteVisuelle : carte floutée, et largeur réelle à l'écran d'une carte réduite.
  floue?: boolean;
  largeurAffichee?: number;
};

// Repère du fichier Figma.
const L = 630;
const BORD = 18;

const IRISATION = ['#FF4FD8', '#6A5BFF', '#3FE0FF', '#7CFF8A', '#FFE45C', '#FF4FD8'] as const;
const NUIT = ['#2B3A7A', '#17204F', '#0E1433'] as const;
const CIEL = ['#8FB4E6', '#3E6FB0', '#1F3561'] as const;

// Couleurs du type : claire, foncée, texte, et signe de l'hexagone.
type Teinte = { c1: string; c2: string; texte: string; signe: string; libelle: string | null };
const SIGNES: Record<string, string> = { bonus: '+', malus: '−', au_choix: '±' };
const SANS_TYPE: Teinte = { c1: '#C3CCE0', c2: '#6B7A9E', texte: '#FFFFFF', signe: '?', libelle: null };

function teinteDuType(type: string | null): Teinte {
  const t = type ? STYLES_TYPE_SORT[type] : undefined;
  if (!t || !type) return SANS_TYPE;
  return { c1: t.couleurs[0], c2: t.couleurs[1], texte: t.texte, signe: SIGNES[type] ?? '?', libelle: t.libelle };
}

const LIBELLES: Record<string, string> = {
  moyenne: 'MOYENNE',
  actions: 'ACTIONS',
  bancs_adverses: 'BANCS ADVERSES',
  ses_bancs: 'SES BANCS',
  autres: 'AUTRE',
};

// Taille du nom et de l'effet selon leur longueur, comme dans Figma.
function tailleNomSort(nom: string): [number, number] {
  if (nom.length <= 14) return [42, 46];
  if (nom.length <= 22) return [32, 36];
  return [28, 32];
}
function tailleEffet(texte: string): [number, number] {
  if (texte.length <= 20) return [32, 40];
  if (texte.length <= 60) return [26, 34];
  if (texte.length <= 100) return [22, 30];
  return [19, 26];
}

// Petits points blancs dans le ciel de l'illustration, toujours au même endroit.
function points(nombre: number, largeur: number, hauteur: number, graine: number) {
  let s = graine;
  const suivant = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  return Array.from({ length: nombre }, () => ({
    x: suivant() * largeur,
    y: suivant() * hauteur,
    r: 1 + suivant() * 2.2,
    o: 0.2 + suivant() * 0.5,
  }));
}
const POINTS_ARCHE = points(40, 546, 370, 11);
const POINTS_PLEIN = points(60, 594, 844, 11);

export function CarteSort({ carte, rarete, largeur, miniature = false, floue = false, largeurAffichee }: Props) {
  const f = largeur / L;
  const hauteur = largeur * GABARIT.format;
  const H = hauteur / f; // hauteur dans le repère Figma (≈ 882)
  const holo = rarete === 'Holographique' || rarete === 'Full Art';
  const plein = rarete === 'Full Art';
  const teinte = teinteDuType(carte.typeSort);
  const petit = largeur < 100;
  const s = (v: number) => v * f;
  // Illustration envoyée depuis l'éditeur de cartes, sinon celle d'assets/, sinon l'étoile.
  const enLigne = useIllustrationEnLigne(carte.id);
  const image = illustrationDe(carte.id, rarete, largeurAffichee ?? largeur, floue);

  const [tNom, lNom] = tailleNomSort(carte.nom);
  const nomTaille = Math.max(petit ? 4 : 5, Math.min(tNom * f, (426 * f * 2) / (carte.nom.length * 0.64)));
  const aEcrire = !carte.texte || carte.texte === EFFET_A_ECRIRE;
  const texte = aEcrire ? 'Effet à écrire' : carte.texte!;
  const [tEffet, lEffet] = tailleEffet(texte);
  const numero = texteNumero(carte, rarete);

  // Bas de l'arche, du ruban et du bloc effet (la miniature n'a que le nom et l'illustration).
  const basArche = miniature ? H - 52 : 528;
  const hautRuban = plein ? (miniature ? H - 120 : 560) : basArche - 22;
  const hautEffet = plein ? 596 : 572;
  const libelleRuban = teinte.libelle ? `SORT · ${teinte.libelle}` : 'SORT';
  const libelleRarete = plein ? 'SORT · FULL ART' : holo ? 'SORT · HOLOGRAPHIQUE' : 'SORT';

  const ciel = (largeurCiel: number, hauteurCiel: number, pts: typeof POINTS_ARCHE, etoile: { x: number; y: number; t: number }) => (
    <>
      <LinearGradient colors={CIEL} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      {enLigne ? (
        <Image
          source={{ uri: enLigne.image }}
          contentFit="cover"
          contentPosition={{ top: `${enLigne.haut}%`, left: '50%' }}
          style={IMAGE_PLEINE}
        />
      ) : image ? (
        <Image source={image} contentFit="cover" style={IMAGE_PLEINE} />
      ) : (
        <Ciel largeur={largeurCiel} hauteur={hauteurCiel} points={pts} halo={{ x: etoile.x + etoile.t / 2, y: etoile.y + etoile.t / 2 }} />
      )}
      {/* Sur une photo, le reflet reste léger pour qu'on voie l'image (GornSoup). */}
      {holo ? <Holo opacite={(plein ? 0.5 : 0.55) * (enLigne || image ? 0.35 : 1)} /> : null}
      {!enLigne && !image ? (
        <View style={{ position: 'absolute', left: s(etoile.x), top: s(etoile.y) }}>
          <Etincelle taille={s(etoile.t)} couleur="#FFFFFF" opacite={0.75} />
        </View>
      ) : null}
    </>
  );

  return (
    <LinearGradient
      colors={NUIT}
      locations={[0, 0.5, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: largeur,
        height: hauteur,
        borderRadius: s(30),
        boxShadow: `0px ${s(12)}px ${s(30)}px rgba(14,20,51,0.35)`,
      }}
      accessibilityLabel={`${carte.nom}, ${rarete}`}
    >
      {/* Fond clair, liseré de la couleur du type. */}
      <View
        style={[
          styles.abs,
          styles.cache,
          {
            left: s(BORD),
            top: s(BORD),
            right: s(BORD),
            bottom: s(BORD),
            borderRadius: s(20),
          },
        ]}
      >
        {plein ? (
          ciel(594, H - 2 * BORD, POINTS_PLEIN, { x: 297 - 140, y: 340 - 140 - BORD, t: 280 })
        ) : (
          <>
            <LinearGradient colors={['#DCE3F2', '#B9C4DD']} style={StyleSheet.absoluteFill} />
            <Cercles />
          </>
        )}
        {plein ? <VoilesPlein /> : null}
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { borderRadius: s(20), borderWidth: Math.max(1, s(5)), borderColor: teinte.c2 }]}
        />
      </View>

      {/* Illustration en arche. */}
      {!plein ? (
        <View
          style={[
            styles.abs,
            styles.cache,
            {
              left: s(42),
              top: s(158),
              width: s(546),
              height: s(basArche - 158),
              borderTopLeftRadius: s(273),
              borderTopRightRadius: s(273),
              borderBottomLeftRadius: s(16),
              borderBottomRightRadius: s(16),
            },
          ]}
        >
          {ciel(546, basArche - 158, POINTS_ARCHE, { x: 158, y: 100, t: 230 })}
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderTopLeftRadius: s(273),
                borderTopRightRadius: s(273),
                borderBottomLeftRadius: s(16),
                borderBottomRightRadius: s(16),
                borderWidth: Math.max(1, s(5)),
                borderColor: teinte.c2,
              },
            ]}
          />
        </View>
      ) : null}

      {/* Bandeau du nom. */}
      <LinearGradient
        colors={[NUIT[0], NUIT[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.abs,
          {
            left: s(42),
            top: s(40),
            width: s(546),
            height: s(84),
            borderRadius: s(42),
            borderWidth: Math.max(0.8, s(3)),
            borderColor: teinte.c1,
          },
        ]}
      />
      <View style={[styles.abs, styles.centre, { left: s(64), top: s(40), width: s(426), height: s(84) }]}>
        <Text
          style={[
            styles.nom,
            { fontSize: nomTaille, lineHeight: nomTaille * (lNom / tNom), letterSpacing: -s(1) },
          ]}
          numberOfLines={2}
        >
          {carte.nom.toUpperCase()}
        </Text>
      </View>

      {/* Hexagone du type. */}
      <View style={[styles.abs, styles.centre, { left: s(498), top: s(30), width: s(104), height: s(104) }]}>
        <Hexagone c1={teinte.c1} c2={teinte.c2} taille={s(104)} />
        <Text style={[styles.signe, { fontSize: s(54), lineHeight: s(60), color: teinte.texte }]}>{teinte.signe}</Text>
      </View>

      {/* Ruban « SORT · BONUS ». */}
      {!petit ? (
        <LinearGradient
          colors={[teinte.c1, teinte.c2]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.abs,
            styles.centre,
            {
              left: s(205),
              top: s(hautRuban),
              width: s(220),
              height: s(44),
              borderRadius: s(22),
              borderWidth: Math.max(0.8, s(3)),
              borderColor: '#FFFFFF',
            },
          ]}
        >
          <Text
            style={[styles.ruban, { fontSize: s(17), letterSpacing: s(17 * 0.12), color: teinte.texte }]}
            numberOfLines={1}
          >
            {libelleRuban}
          </Text>
        </LinearGradient>
      ) : null}

      {/* Bloc effet. */}
      {!miniature ? (
        <View
          style={[
            styles.abs,
            styles.cache,
            {
              left: s(42),
              top: s(hautEffet),
              width: s(546),
              height: s(plein ? H - 60 - hautEffet : 236),
              borderRadius: s(18),
              paddingTop: s(18),
              paddingHorizontal: s(28),
              paddingBottom: s(14),
            },
            !plein && { backgroundColor: '#EEF2FA', borderWidth: Math.max(0.6, s(2)), borderColor: '#8FA2C8' },
          ]}
        >
          {!plein ? (
            <View pointerEvents="none" style={[styles.abs, { left: s(380), top: s(90), opacity: 0.08 }]}>
              <IconeCategorie categorie={carte.categorie ?? 'autres'} taille={s(150)} couleur="#3E6FB0" />
            </View>
          ) : null}
          {!petit ? (
            <Text
              style={[
                styles.categorie,
                { fontSize: s(13), letterSpacing: s(13 * 0.14), color: plein ? '#B9CCF2' : '#3E6FB0' },
              ]}
              numberOfLines={1}
            >
              CATÉGORIE · {LIBELLES[carte.categorie ?? 'autres']}
            </Text>
          ) : null}
          <View style={[styles.remplir, styles.centre]}>
            <Text
              style={[
                styles.effet,
                {
                  fontSize: Math.max(3, s(tEffet)),
                  lineHeight: Math.max(3.6, s(lEffet)),
                  color: plein ? '#FFFFFF' : '#17204F',
                },
                plein && styles.ombre,
                aEcrire && styles.aEcrire,
              ]}
              numberOfLines={5}
            >
              {texte}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Pied de carte. */}
      {!miniature && !petit ? (
        <View style={[styles.abs, styles.pied, { left: s(47), right: s(47), top: s(H - 48 - 8), height: s(16) }]}>
          <View style={styles.piedRarete}>
            <SymboleRarete rarete={rarete} taille={s(12)} couleur={teinte.c1} />
            <Text
              style={[
                styles.piedTexte,
                { fontSize: s(11), letterSpacing: s(11 * 0.14), color: plein ? '#E3E9F8' : '#3A4A78', marginLeft: s(7) },
              ]}
            >
              {libelleRarete}
            </Text>
          </View>
          <Text style={[styles.piedTexte, { fontSize: s(11), letterSpacing: s(11 * 0.14), color: plein ? '#E3E9F8' : '#3A4A78' }]}>
            {numero}
          </Text>
          <Text style={[styles.piedTexte, { fontSize: s(11), letterSpacing: s(11 * 0.14), color: plein ? '#E3E9F8' : '#3A4A78' }]}>
            MERGE CONFLICT TCG
          </Text>
        </View>
      ) : null}

      {/* Reflet sur toute la carte des sorts brillants, dans les coins comme les personnages. */}
      {holo ? (
        <LinearGradient
          pointerEvents="none"
          colors={refletDansLesCoins(0.16)}
          locations={POSITIONS_REFLET}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: s(30) }]}
        />
      ) : null}
    </LinearGradient>
  );
}

function useIdSvg(prefixe: string): string {
  return prefixe + useId().replace(/[^a-zA-Z0-9]/g, '');
}

// Cercles fins du fond, comme un tracé de compas.
function Cercles() {
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox="0 0 594 844" preserveAspectRatio="none" pointerEvents="none">
      <G fill="none" stroke="#1F3561" strokeOpacity={0.1} strokeWidth={2}>
        <Circle cx={297} cy={300} r={290} />
        <Circle cx={297} cy={300} r={250} strokeDasharray="4 10" />
        <Circle cx={560} cy={800} r={140} />
        <Circle cx={30} cy={40} r={120} strokeDasharray="4 10" />
      </G>
    </Svg>
  );
}

// Halo blanc et petits points du ciel de l'illustration.
function Ciel({
  largeur,
  hauteur,
  points: pts,
  halo,
}: {
  largeur: number;
  hauteur: number;
  points: typeof POINTS_ARCHE;
  halo: { x: number; y: number };
}) {
  const id = useIdSvg('ciel');
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      viewBox={`0 0 ${largeur} ${hauteur}`}
      preserveAspectRatio="none"
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={id} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={halo.x} cy={halo.y} r={170} fill={`url(#${id})`} />
      {pts
        .filter((p) => p.y < hauteur)
        .map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#FFFFFF" opacity={p.o} />
        ))}
    </Svg>
  );
}

// Reflet arc-en-ciel et bande de lumière des versions Holographique et Full Art.
function Holo({ opacite }: { opacite: number }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={IRISATION}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { opacity: opacite, mixBlendMode: 'overlay' }]}
      />
      <LinearGradient
        colors={refletDansLesCoins(0.85)}
        locations={POSITIONS_REFLET}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { mixBlendMode: 'soft-light' }]}
      />
    </View>
  );
}

// Voiles sombres du Full Art, pour lire le nom en haut et l'effet en bas.
function VoilesPlein() {
  return (
    <>
      <LinearGradient
        pointerEvents="none"
        colors={[avecOpacite('#0E1433', 0.55), avecOpacite('#0E1433', 0)]}
        style={[styles.abs, { left: 0, right: 0, top: 0, height: '20%' }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={[avecOpacite('#0E1433', 0), avecOpacite('#0E1433', 0.62), avecOpacite('#0E1433', 0.85)]}
        locations={[0, 0.3, 1]}
        style={[styles.abs, { left: 0, right: 0, bottom: 0, height: '39%' }]}
      />
    </>
  );
}

// Hexagone pointe en haut, dégradé de la couleur du type, bord blanc.
function Hexagone({ c1, c2, taille }: { c1: string; c2: string; taille: number }) {
  const id = useIdSvg('hexa');
  const sommets = Array.from({ length: 6 }, (_, i) => {
    const a = ((-90 + 60 * i) * Math.PI) / 180;
    return `${52 + 48 * Math.cos(a)},${52 + 48 * Math.sin(a)}`;
  }).join(' ');
  return (
    <Svg style={StyleSheet.absoluteFill} width={taille} height={taille} viewBox="0 0 104 104">
      <Defs>
        <Degrade id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c1} />
          <Stop offset="1" stopColor={c2} />
        </Degrade>
      </Defs>
      <Polygon points={sommets} fill={`url(#${id})`} stroke="#FFFFFF" strokeWidth={4} strokeLinejoin="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  abs: {
    position: 'absolute',
  },
  cache: {
    overflow: 'hidden',
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  remplir: {
    flex: 1,
  },
  nom: {
    color: '#FFFFFF',
    fontWeight: '800',
    textAlign: 'center',
  },
  signe: {
    fontWeight: '900',
    textAlign: 'center',
  },
  ruban: {
    fontWeight: '900',
  },
  categorie: {
    fontWeight: '700',
    textAlign: 'center',
  },
  effet: {
    fontWeight: '700',
    textAlign: 'center',
  },
  aEcrire: {
    opacity: 0.5,
    fontStyle: 'italic',
  },
  ombre: {
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 1 },
  },
  pied: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  piedRarete: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  piedTexte: {
    fontWeight: '600',
  },
});
