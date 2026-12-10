import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { useIllustrationEnLigne } from '../../cartesEnLigne/IllustrationsProvider';
import { estReserveeAuxAdmins } from '../../donnees';
import { useReglagesOuDefaut } from '../../sons/ReglagesProvider';
import { couleurs, degradeIllustration, StyleRarete, styleRarete, STYLES_TYPE_SORT } from '../../theme/theme';
import { CarteSort } from './CarteSort';
import { useCarteEnGrand } from './contexteCarteEnGrand';
import { avecOpacite, ContourCorps, Eclats, FondDecor } from './decor';
import { Coeur, Etincelle, IconeCategorie, Points, Silhouette } from './dessins';
import { GABARIT as G, tailleNom } from './gabarit';
import { BlocEffetLegendaire } from './BlocEffetLegendaire';
import { CalqueMelange } from './CalqueMelange';
import { blocEffetLegendaire, LARGEUR_FIGMA, TEXTES_FIGMA } from './dispositionsFigma';
import { IMAGE_PLEINE, illustrationDe } from './illustrations';
import { initiales, InfosCarte, texteNumero } from './infosCarte';
import { SymboleRarete } from './SymboleRarete';

type Props = {
  carte: InfosCarte;
  rarete: string;
  // Largeur en pixels ; la hauteur suit le format d'une carte.
  largeur?: number;
  // Version réduite : nom, badges et illustration seulement.
  miniature?: boolean;
  // Sur le web, un clic droit sur la carte l'affiche en grand (CarteEnGrandProvider). Faux pour
  // une carte qui ne doit pas se dévoiler (face cachée d'une carte à retourner) ou déjà en grand.
  agrandissable?: boolean;
  // Carte floutée (Collection, pas encore obtenue) : l'illustration est prise en version minuscule.
  floue?: boolean;
  // Largeur réelle à l'écran d'une carte dessinée plus grand puis réduite (CarteAEchelle) : c'est
  // elle qui choisit entre la miniature et l'image entière.
  largeurAffichee?: number;
};

export const FORMAT_CARTE = G.format;

const OR_PASTILLE = ['#FFF3C2', '#F0C75A', '#B88322'] as const;

// Une carte dessinée d'après les modèles du fichier Figma (une apparence par rareté, voir theme.ts
// et decor.tsx). Les cotes viennent de gabarit.ts ; tant qu'une carte n'a pas d'illustration
// (illustrations.ts), sa place est réservée par une silhouette et les initiales.
export function CarteVisuelle({ agrandissable = true, ...props }: Props) {
  const enGrand = useCarteEnGrand();
  const carte = <CarteAEchelle {...props} />;
  const dessin = estReserveeAuxAdmins(props.carte.id) ? (
    <ReperageAdmin largeur={props.largeur ?? G.largeur}>{carte}</ReperageAdmin>
  ) : (
    carte
  );
  if (Platform.OS !== 'web' || !agrandissable || !enGrand) return dessin;
  // Le clic droit n'est pas un geste du jeu : il ne fait qu'agrandir la carte, à la place du menu
  // du navigateur (react-native-web transmet `onContextMenu` à la balise).
  const clicDroit = {
    onContextMenu: (e: { preventDefault: () => void; stopPropagation: () => void }) => {
      e.preventDefault();
      e.stopPropagation();
      enGrand.montrer({ carte: props.carte, rarete: props.rarete });
    },
  };
  return <View {...clicDroit}>{dessin}</View>;
}

// Carte réservée aux admins (éditeur de cartes) : petite pastille « Admin » en bas, sur le cadre.
// Seuls les admins voient ces cartes, les autres joueurs ne voient jamais la pastille.
function ReperageAdmin({ largeur, children }: { largeur: number; children: ReactNode }) {
  const taille = Math.max(7, largeur * 0.034);
  return (
    <View>
      {children}
      {largeur >= 60 ? (
        <View pointerEvents="none" style={[styles.admin, { bottom: largeur * 0.006 }]}>
          <Text
            style={[
              styles.adminTexte,
              { fontSize: taille, paddingHorizontal: taille * 0.7, borderRadius: taille, lineHeight: taille * 1.5 },
            ]}
          >
            ADMIN
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// Largeur à laquelle une petite carte est dessinée avant d'être réduite. Au-dessus, aucune taille
// minimale (textes, bords, badges) ne joue : la carte en petit est la carte en grand, en plus petit.
const LARGEUR_DE_DESSIN = 400;

// Les sorts ont leur propre dessin (page « Sorts » du fichier Figma). Une carte plus petite que
// LARGEUR_DE_DESSIN est dessinée à cette largeur puis réduite d'un bloc (GornSoup, 2026-12-02) ;
// la miniature (nom, badges et illustration) garde son dessin à elle.
function CarteAEchelle(props: Props) {
  const largeur = props.largeur ?? G.largeur;
  const dessiner = (l: number) =>
    props.carte.genre === 'sort' ? (
      <CarteSort {...props} largeur={l} largeurAffichee={largeur} />
    ) : (
      <CartePersonnage {...props} largeur={l} largeurAffichee={largeur} />
    );
  if (props.miniature || largeur >= LARGEUR_DE_DESSIN) return dessiner(largeur);
  const echelle = largeur / LARGEUR_DE_DESSIN;
  const hauteur = largeur * G.format;
  const hauteurDessin = LARGEUR_DE_DESSIN * G.format;
  return (
    <View style={{ width: largeur, height: hauteur }}>
      <View
        style={{
          position: 'absolute',
          width: LARGEUR_DE_DESSIN,
          height: hauteurDessin,
          left: (largeur - LARGEUR_DE_DESSIN) / 2,
          top: (hauteur - hauteurDessin) / 2,
          transform: [{ scale: echelle }],
        }}
      >
        {dessiner(LARGEUR_DE_DESSIN)}
      </View>
    </View>
  );
}

function CartePersonnage({
  carte: carteComplete,
  rarete,
  largeur = G.largeur,
  miniature = false,
  floue = false,
  largeurAffichee,
}: Props) {
  const style = styleRarete(rarete);
  // Réglage « Cartes épurées » (Compte) : sur une carte à pleine illustration, plus d'effet écrit
  // au milieu, seulement le nom et la description. Le jeu garde l'effet (bulle au survol en combat).
  const epuree = useReglagesOuDefaut().cartesEpurees && style.pleineIllustration;
  const carte = epuree ? { ...carteComplete, texte: null, etiquette: null } : carteComplete;
  const f = largeur / G.largeur;
  // En petit, les textes et badges gardent une taille lisible.
  const t = (taille: number, minimum: number) => Math.max(minimum, taille * f);
  const hauteur = largeur * G.format;
  const bord = Math.max(2.5, G.cadre * f);
  const rayon = G.rayon * f;
  const plein = style.pleineIllustration;
  const sort = carte.genre === 'sort';
  const numero = texteNumero(carte, rarete);
  const fb = Math.max(f, miniature ? 0.42 : 0.6);
  const typeSort = carte.typeSort ? STYLES_TYPE_SORT[carte.typeSort] : null;
  const petit = largeur < 80;
  // Le nom s'écrit en entier, plus petit s'il le faut, dans la place laissée par les badges.
  // À droite du nom : le cœur de vie, ou pour un sort son bandeau BONUS / MALUS / AU CHOIX.
  const droite = !sort
    ? G.entete.coeur * fb
    : typeSort && !miniature
      ? typeSort.libelle.length * (t(7, 5.5) * 0.72 + 0.5) + 8 * f
      : G.entete.badge * fb;
  const placeNom = largeur - 2 * bord - 2 * (petit ? 4 : G.marge) * f - G.entete.badge * fb - droite - 12 * f;
  const nomCalcule = tailleNom(carte.nom, Math.max(0, placeNom), f);
  const nom = miniature
    ? { taille: Math.min(nomCalcule.taille, placeNom / (carte.nom.length * 0.78)), lignes: 1 }
    : nomCalcule;
  const legendaire = style.decor === 'etoilesLegendaire';
  const ombreTexte = plein || style.or;
  // Un Créateur (en grand comme dans la grille) suit le fichier Figma au pixel près : nom et
  // bloc de l'effet aux tailles et aux places de la page « Créateur » (dispositionsFigma.ts).
  const commeFigma = legendaire && !miniature;
  const kFigma = largeur / LARGEUR_FIGMA;
  const tailleNomFigma = Math.min(TEXTES_FIGMA.nom * kFigma, Math.max(0, placeNom) / (carte.nom.length * 0.74));
  const nomAffiche = commeFigma ? { taille: tailleNomFigma, lignes: 1 } : nom;

  const entete = (
    <View style={[styles.ligne, { height: G.entete.hauteur * fb, gap: 5 * f }]}>
      <BadgeCarre f={fb} style={style}>
        {sort ? (
          <IconeCategorie categorie={carte.categorie ?? 'autres'} taille={17 * fb} couleur={style.badgeTexte} />
        ) : (
          <Text style={[styles.badgeTexte, { fontSize: 16 * fb, color: style.badgeTexte }]}>{carte.attaque ?? '?'}</Text>
        )}
      </BadgeCarre>
      <Text
        style={[
          styles.nom,
          {
            fontSize: nomAffiche.taille,
            lineHeight: nomAffiche.taille * 1.08,
            letterSpacing: 0.6 * f,
            color: style.titre,
          },
          ombreTexte && styles.ombre,
          legendaire && styles.ombreLegendaire,
        ]}
        numberOfLines={nomAffiche.lignes}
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
  const separateur = style.or ? avecOpacite('#E3B347', 0.45) : plein ? 'rgba(255,255,255,0.35)' : style.effetBord;
  // Bloc de l'effet tel que dans les modèles Figma (calque « Texte », carte de 630 de large) :
  // contenu centré en hauteur, marges 20 / 26, 14 entre les lignes, pastille « EFFET » (11, gras),
  // nom de l'effet (24, gras), texte (19, interligne 1,4), trait de 2, citation (17, italique).
  // Pas de filigrane. En petit, les textes gardent une taille lisible.
  const k = largeur / LARGEUR_FIGMA;
  const tf = (taille: number, minimum: number) => Math.max(minimum, taille * k);
  const effet =
    !miniature && (!commeFigma || epuree) && (carte.texte || carte.description) ? (
      <View
        style={[
          styles.effet,
          !plein && styles.remplissage,
          {
            borderRadius: 18 * k,
            borderWidth: plein ? 0 : Math.max(1, 2 * k),
            paddingVertical: 20 * k,
            paddingHorizontal: 26 * k,
            gap: 14 * k,
            borderColor: style.effetBord,
            backgroundColor: style.effet,
          },
          !plein && { boxShadow: `0px ${4 * k}px ${12 * k}px rgba(0,0,0,${style.or ? 0.45 : 0.22})` },
        ]}
      >
        {carte.texte ? (
          <>
            <View style={[styles.ligne, { gap: 12 * k }]}>
              <LinearGradient
                colors={style.or ? OR_PASTILLE : [style.accent, style.accent]}
                style={[styles.pastille, { borderRadius: 8 * k, paddingHorizontal: 10 * k, paddingVertical: 4 * k }]}
              >
                <Text
                  style={[
                    styles.pastilleTexte,
                    {
                      fontSize: tf(11, 5),
                      lineHeight: tf(13, 6),
                      letterSpacing: tf(11, 5) * 0.18,
                      color: style.or ? '#2E0A2A' : '#FFFFFF',
                    },
                  ]}
                >
                  {sort ? 'SORT' : 'EFFET'}
                </Text>
              </LinearGradient>
              {carte.etiquette ? (
                <Text
                  style={[
                    styles.effetNom,
                    { fontSize: tf(24, 7), lineHeight: tf(29, 8.5), color: style.or ? couleurs.orClair : style.titre },
                    ombreTexte && styles.ombre,
                  ]}
                  numberOfLines={1}
                >
                  {carte.etiquette}
                </Text>
              ) : null}
            </View>
            <Text
              style={[
                {
                  fontSize: tf(long ? 17 : 19, 6),
                  lineHeight: tf(long ? 17 : 19, 6) * 1.4,
                  color: style.texte,
                },
                plein && styles.ombre,
              ]}
              numberOfLines={long ? 6 : 5}
            >
              {texteEffet}
            </Text>
          </>
        ) : null}
        {carte.description && carte.texte ? (
          <View style={[styles.separateur, { height: Math.max(1, 2 * k), backgroundColor: separateur }]} />
        ) : null}
        {carte.description ? (
          <Text
            style={[
              styles.citation,
              {
                fontSize: tf(17, 5.5) * (carte.texte ? 1 : 1.2),
                lineHeight: tf(17, 5.5) * (carte.texte ? 1.21 : 1.5),
                color: epuree ? '#FFFFFF' : style.citation,
              },
              !carte.texte && styles.citationSeule,
              plein && styles.ombre,
              epuree && styles.ombreForte,
            ]}
            numberOfLines={carte.texte ? 2 : 4}
          >
            « {carte.description} »
          </Text>
        ) : null}
      </View>
    ) : null;

  const pied = !miniature ? (
    <View style={[styles.pied, { height: G.pied.hauteur * f }]}>
      <View style={styles.piedRarete}>
        <SymboleRarete
          rarete={rarete}
          taille={G.pied.texte * f * 1.15}
          couleur={style.or ? couleurs.orClair : style.accent}
        />
        <Text style={[styles.piedTexte, { fontSize: G.pied.texte * f, color: style.pied, marginLeft: G.pied.texte * f * 0.45 }, epuree && styles.ombreForte]}>
          {rarete.toUpperCase()}
        </Text>
      </View>
      <Text style={[styles.piedTexte, { fontSize: G.pied.texte * f, color: style.pied }, epuree && styles.ombreForte]}>{numero}</Text>
      <Text style={[styles.piedTexte, { fontSize: G.pied.texte * f, color: style.pied }, epuree && styles.ombreForte]}>MERGE CONFLICT TCG</Text>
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
          borderRadius: G.rayonCarte * f,
          padding: bord,
          boxShadow: style.lueur,
        },
      ]}
      accessibilityLabel={`${carte.nom}, ${rarete}`}
    >
      <LinearGradient colors={style.corps} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.interieur, { borderRadius: rayon }]}>
        {plein ? <Illustration
            carte={carte}
            rarete={rarete}
            style={style}
            f={f}
            largeurImage={largeurAffichee ?? largeur}
            floue={floue}
            plein
          /> : <FondDecor style={style} />}
        {/* Carte épurée : plus de voiles, la photo se voit en entier (GornSoup). */}
        {plein && style.voile && !epuree ? (
          <Voiles couleur={style.voile} sansBas={commeFigma && !blocEffetLegendaire(carte.id).voileBas} />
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
                  borderWidth: Math.max(1.2, G.illustration.bordure * (style.or ? 1.3 : 1) * f),
                  borderColor: style.accent,
                },
              ]}
            >
              <Illustration
                carte={carte}
                rarete={rarete}
                style={style}
                f={f}
                largeurImage={largeurAffichee ?? largeur}
                floue={floue}
              />
            </View>
          )}
          {effet}
          {pied}
        </View>
        <ContourCorps style={style} epaisseur={style.decor === 'etoiles' || legendaire ? 4 : 2} />
        <Eclats style={style} />
        {commeFigma && !epuree ? <BlocEffetLegendaire carte={carte} largeur={largeur} /> : null}
      </LinearGradient>
      {style.brillance ? (
        <LinearGradient
          pointerEvents="none"
          colors={refletDansLesCoins(0.2)}
          locations={POSITIONS_REFLET}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: G.rayonCarte * f }]}
        />
      ) : null}
    </LinearGradient>
  );
}

// Voiles sombres des cartes à illustration pleine : juste ce qu'il faut pour lire le nom et l'effet.
function Voiles({ couleur, sansBas = false }: { couleur: string; sansBas?: boolean }) {
  return (
    <>
      <LinearGradient
        pointerEvents="none"
        colors={[avecOpacite(couleur, 0.5), avecOpacite(couleur, 0)]}
        style={[styles.voile, { top: 0, height: '18%' }]}
      />
      {!sansBas ? (
        <LinearGradient
          pointerEvents="none"
          colors={[avecOpacite(couleur, 0), avecOpacite(couleur, 0.62), avecOpacite(couleur, 0.82)]}
          locations={[0, 0.3, 1]}
          style={[styles.voile, { bottom: 0, height: '36%' }]}
        />
      ) : null}
    </>
  );
}

// Bande de lumière du reflet, comme dans le Figma depuis le 2026-12-02 : deux bandes repoussées
// dans les coins (en haut à gauche, plus légère en bas à droite), pour ne plus passer sur le
// visage au milieu de l'illustration (GornSoup).
const POSITIONS_REFLET = [0, 0.036, 0.125, 0.214, 0.787, 0.876, 0.965, 1] as const;
function refletDansLesCoins(force: number) {
  const blanc = (a: number) => `rgba(255,255,255,${a})`;
  return [blanc(0), blanc(0), blanc(force), blanc(0), blanc(0), blanc(force * 0.65), blanc(0), blanc(0)] as const;
}

// Reflet arc-en-ciel et bande de lumière des raretés brillantes, sur l'illustration seulement
// (demande de GornSoup du 1er octobre).
function Holo({
  couleurs: degrade,
  opacite,
  commeFigma = false,
}: {
  couleurs: NonNullable<StyleRarete['holo']>;
  opacite: number;
  // Créateur : vrais mélanges de Figma (incrustation à `opacite`, lumière tamisée à 70 %), dans
  // le sens du dégradé de Figma.
  commeFigma?: boolean;
}) {
  if (commeFigma) {
    // Sans conteneur : sur le web, chaque View fait un groupe à part (z-index 0) et le mélange ne
    // verrait plus la photo dessous.
    return (
      <>
        <CalqueMelange mode="overlay" opacite={opacite}>
          <LinearGradient colors={degrade} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
        </CalqueMelange>
        <CalqueMelange mode="soft-light" opacite={0.7}>
          <LinearGradient
            colors={refletDansLesCoins(0.85)}
            locations={POSITIONS_REFLET}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </CalqueMelange>
      </>
    );
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={degrade}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { opacity: opacite, mixBlendMode: 'overlay' }]}
      />
      <LinearGradient
        colors={refletDansLesCoins(0.55)}
        locations={POSITIONS_REFLET}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { mixBlendMode: 'soft-light' }]}
      />
    </View>
  );
}

// Illustration de la carte, ou sa place réservée : silhouette de prof (ou étincelle de sort) et initiales.
function Illustration({
  carte,
  rarete,
  style,
  f,
  largeurImage,
  floue,
  plein = false,
}: {
  carte: InfosCarte;
  rarete: string;
  style: StyleRarete;
  f: number;
  // Largeur de la carte à l'écran (pas celle du dessin, plus grande quand la carte est réduite).
  largeurImage: number;
  floue: boolean;
  plein?: boolean;
}) {
  const sort = carte.genre === 'sort';
  const image = illustrationDe(carte.id, rarete, largeurImage, floue);
  // Image envoyée par un admin depuis l'éditeur de cartes : elle passe avant celle d'assets/.
  const enLigne = useIllustrationEnLigne(carte.id);
  const encre = style.or ? couleurs.orClair : '#FFFFFF';
  const taille = (plein ? 190 : 150) * f;
  const etoile = style.decor === 'etoiles' || style.decor === 'etoilesLegendaire';
  const fond = sort ? degradeIllustration(true, style.or) : etoile ? style.corps : style.illustration;
  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient colors={fond} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
      {plein ? <FondDecor style={style} /> : null}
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
        <>
          {!etoile ? <Points couleur={encre} ecart={Math.max(6, 11 * f)} opacite={0.14} /> : null}
          <View
            style={[StyleSheet.absoluteFill, sort ? styles.centre : styles.basCentre, plein && { bottom: '38%' }]}
          >
            {sort ? (
              <Etincelle taille={taille * 0.85} couleur={encre} opacite={0.55} />
            ) : (
              <Silhouette taille={taille * 0.95} couleur={encre} opacite={0.2} />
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
                  { fontSize: (plein ? 46 : 36) * f, color: style.initiales, letterSpacing: 3 * f },
                  etoile ? (style.decor === 'etoilesLegendaire' ? styles.ombreLegendaire : styles.ombreOr) : null,
                ]}
              >
                {initiales(carte.nom)}
              </Text>
            </View>
          ) : null}
        </>
      )}
      {/* Sur une photo, le reflet reste léger pour qu'on voie l'image (GornSoup), sauf sur une
          Créateur, teinté comme dans le Figma (irisation à 38,5 %). */}
      {style.holo ? (
        <Holo
          couleurs={style.holo}
          opacite={(enLigne || image) && !style.holoPleinSurPhoto ? style.opaciteHolo * 0.35 : style.opaciteHolo}
          commeFigma={style.holoPleinSurPhoto}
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
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.centre,
        {
          width: taille,
          height: taille,
          borderRadius: 7 * f,
          borderWidth: style.badgeContour ? Math.max(1, 1.3 * f) : 0,
          borderColor: style.badgeContour ?? 'transparent',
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
          haut={style.coeur[0]}
          bas={style.coeur[style.coeur.length - 1]}
          contour={style.coeurContour}
        />
      </View>
      <Text style={[styles.badgeTexte, { fontSize: 14 * f, color: style.coeurTexte, marginTop: -2 * f }]}>
        {children}
      </Text>
    </View>
  );
}

// Dos de carte : le dos du Figma (page 1), colonnes de code sur fond violet et logo C au centre.
// Image 630 × 880 (assets/dos-de-carte.webp) et sa miniature, d'après l'export du Figma.
const DOS = require('../../../assets/dos-de-carte.webp');
const DOS_MINI = require('../../../assets/dos-de-carte-mini.webp');

export function DosDeCarte({ largeur = 260 }: { largeur?: number }) {
  return (
    <View
      style={[
        styles.carte,
        { width: largeur, height: largeur * FORMAT_CARTE, borderRadius: (largeur * 30) / 630 },
      ]}
    >
      <Image
        source={largeur <= 210 ? DOS_MINI : DOS}
        contentFit="fill"
        style={StyleSheet.absoluteFill}
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const styles = StyleSheet.create({
  admin: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  adminTexte: {
    color: '#BFF3FF',
    fontWeight: '900',
    letterSpacing: 1,
    backgroundColor: 'rgba(12,40,56,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(120,220,255,0.8)',
    overflow: 'hidden',
  },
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
  },
  ombre: {
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 1 },
  },
  ombreForte: {
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  ombreOr: {
    textShadowColor: 'rgba(245,217,138,0.8)',
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 0 },
  },
  ombreLegendaire: {
    textShadowColor: 'rgba(255,111,216,0.85)',
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 0 },
  },
  voile: {
    position: 'absolute',
    left: 0,
    right: 0,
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
    justifyContent: 'center',
  },
  pastille: {
    alignSelf: 'center',
  },
  pastilleTexte: {
    fontWeight: '700',
  },
  effetNom: {
    flex: 1,
    fontWeight: '700',
  },
  separateur: {
    borderRadius: 1,
  },
  citation: {
    fontStyle: 'italic',
  },
  citationSeule: {
    textAlign: 'center',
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
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
