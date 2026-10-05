import { createContext, useContext, useEffect, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { aEtat, attaqueAuDe, bonusDeMatiere, CarteEnJeu, Partie } from '../../combat/partie';
import { CarteInclinable } from '../carte/CarteInclinable';
import { CarteVisuelle } from '../carte/CarteVisuelle';
import { useCarteEnGrand } from '../carte/contexteCarteEnGrand';
import { GABARIT } from '../carte/gabarit';
import { infosCarte, type InfosCarte } from '../carte/infosCarte';
import { couleurs } from '../../theme/theme';
import { FORMAT_CARTE_JEU } from './formats';

// Rôle de la carte dans ce que le joueur est en train de faire.
export type Surbrillance = 'selection' | 'cible' | null;

type Props = {
  partie: Partie;
  carte: CarteEnJeu;
  // Rareté dans laquelle la carte est dessinée (celle de la Collection).
  rarete: string;
  largeur?: number;
  surbrillance?: Surbrillance;
  // Carte grisée : elle ne peut pas servir pour ce qu'on est en train de faire.
  attenuee?: boolean;
  onPress?: () => void;
  // Bouton posé sur la zone de l'effet (carte choisie) : jouer l'effet ou le sort.
  boutonEffet?: { libelle: string; actif?: boolean; onPress: () => void };
};

export { FORMAT_CARTE_JEU };

// Carte survolée à la souris (PC) : l'écran de combat en montre les infos sans qu'on clique.
// `rect` : place de la carte dans la fenêtre du navigateur, pour poser la bulle à côté.
export type Survol = { uid: string; rarete: string; rect: { x: number; y: number; largeur: number; hauteur: number } | null };
export const SurvolCarte = createContext<{ montrer: (survol: Survol) => void; cacher: (uid: string) => void } | null>(null);

// Place d'un élément dans la fenêtre (web seulement).
function rectDe(evenement: unknown): Survol['rect'] {
  const cible = (evenement as { currentTarget?: { getBoundingClientRect?: () => DOMRect } }).currentTarget;
  const r = cible?.getBoundingClientRect?.();
  return r ? { x: r.left, y: r.top, largeur: r.width, hauteur: r.height } : null;
}

// La carte telle qu'elle est en partie : vie du moment, attaque avec le bonus de matière.
export function infosEnJeu(partie: Partie, carte: CarteEnJeu): InfosCarte | null {
  const base = infosCarte(carte.idCarte);
  if (!base) return null;
  const proprietaire = partie.joueurs.find((j) => j.salleDeClasse.some((c) => c?.uid === carte.uid));
  const bonus = proprietaire ? bonusDeMatiere(partie, proprietaire, carte) : 0;
  return { ...base, nom: carte.nom, attaque: carte.attaque + bonus, vie: carte.vie };
}

// États en cours d'une carte, en texte court pour l'affichage.
export function etatsDeCarte(partie: Partie, carte: CarteEnJeu): string[] {
  return [
    aEtat(partie, carte, 'endormie') && 'ne peut pas attaquer',
    aEtat(partie, carte, 'immunisee') && 'immunisée',
    aEtat(partie, carte, 'sans_effet') && 'effet bloqué',
    aEtat(partie, carte, 'condamnee') && 'condamnée',
    aEtat(partie, carte, 'vol_de_vie') && 'vole de la vie',
    attaqueAuDe(carte) !== null && `attaque au dé (1 à ${attaqueAuDe(carte)})`,
    carte.matiere && `matière : ${carte.matiere}`,
    carte.aAttaque && 'a attaqué',
    carte.genre === 'personnage' && carte.effetUtilise && 'effet utilisé',
  ].filter((e): e is string => typeof e === 'string');
}

// Une carte pendant une partie : la même que dans la Collection (CarteVisuelle, dans la rareté
// donnée, qui s'incline et brille sous le doigt ou la souris), avec sa vie et son attaque du
// moment, ses états en icônes et sa surbrillance quand on la choisit ou qu'on la vise.
export function CarteJeu({
  partie,
  carte,
  rarete,
  largeur = 100,
  surbrillance = null,
  attenuee = false,
  onPress,
  boutonEffet,
}: Props) {
  const f = largeur / 100;
  // Échelle du gabarit de la carte (260 de large), pour placer marqueurs et bouton sur son dessin.
  const g = largeur / GABARIT.largeur;
  const rayon = GABARIT.rayonCarte * (largeur / GABARIT.largeur);
  // Bonus de matière : un voisin de salle de classe qui enseigne la même matière.
  const proprietaire = partie.joueurs.find((j) => j.salleDeClasse.some((c) => c?.uid === carte.uid));
  const bonus = proprietaire ? bonusDeMatiere(partie, proprietaire, carte) : 0;
  const attaque = carte.attaque + bonus;
  const infos = useMemo(() => {
    const base = infosCarte(carte.idCarte);
    return base ? { ...base, nom: carte.nom, attaque, vie: carte.vie } : null;
  }, [carte.idCarte, carte.nom, attaque, carte.vie]);
  const enGrand = useCarteEnGrand();
  const survoler = useContext(SurvolCarte);
  // La carte en grand, avec sa vie et son attaque du moment et ses états en toutes lettres ;
  // aucune action de jeu.
  const agrandir =
    infos && enGrand
      ? () => {
          const etats = etatsDeCarte(partie, carte);
          enGrand.montrer({ carte: infos, rarete, legende: etats.length > 0 ? etats.join(' · ') : undefined });
        }
      : undefined;
  const web = Platform.OS === 'web';
  // Web : survoler la carte en montre les infos (PC) ; le téléphone garde l'appui long.
  const survol =
    web && survoler && infos
      ? {
          onHoverIn: (e: unknown) => survoler.montrer({ uid: carte.uid, rarete, rect: rectDe(e) }),
          onHoverOut: () => survoler.cacher(carte.uid),
        }
      : {};
  // Une carte qui quitte l'écran sous la souris (licenciée, jouée) n'y laisse pas son aperçu.
  const uid = carte.uid;
  useEffect(() => () => survoler?.cacher(uid), [survoler, uid]);
  // Web : clic droit, à la place du menu du navigateur. Téléphone : appui long.
  const clicDroit =
    web && agrandir
      ? {
          onContextMenu: (e: { preventDefault: () => void; stopPropagation: () => void }) => {
            e.preventDefault();
            e.stopPropagation();
            agrandir();
          },
        }
      : {};
  // Marqueurs d'état, chacun dans une pastille de sa couleur.
  const marqueurs = MARQUEURS.filter((m) =>
    m.etat === 'de' ? attaqueAuDe(carte) !== null : m.etat === 'matiere' ? bonus > 0 : aEtat(partie, carte, m.etat),
  );
  const pastille = Math.max(13, 30 * g);
  // Haut de l'illustration et de la zone de l'effet, d'après le gabarit.
  const bord = (GABARIT.cadre + GABARIT.marge) * g;
  const hautIllustration = bord + (GABARIT.entete.hauteur + GABARIT.espace) * g;
  const hautEffet = hautIllustration + (GABARIT.illustration.hauteur + GABARIT.espace) * g;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={web ? undefined : agrandir}
      disabled={!onPress && (web ? !survoler : !agrandir)}
      {...clicDroit}
      {...survol}
      accessibilityLabel={`${carte.nom}${surbrillance === 'cible' ? ', cible possible' : ''}`}
      style={[
        { width: largeur, height: largeur * FORMAT_CARTE_JEU, borderRadius: rayon },
        surbrillance === 'selection' && styles.selection,
        surbrillance === 'cible' && styles.cible,
        attenuee && styles.attenuee,
        web && !onPress && styles.sansMain,
      ]}
    >
      {infos ? (
        <CarteInclinable rarete={rarete} largeur={largeur}>
          <CarteVisuelle carte={infos} rarete={rarete} largeur={largeur} agrandissable={false} />
        </CarteInclinable>
      ) : null}
      {marqueurs.length > 0 ? (
        <View style={[styles.etats, { top: hautIllustration + 4 * g, right: bord + 4 * g, gap: 4 * g }]}>
          {marqueurs.map((m) => (
            <View
              key={m.etat}
              style={[
                styles.marqueur,
                { width: pastille, height: pastille, borderRadius: pastille / 2, backgroundColor: m.couleur },
              ]}
            >
              <Text style={[styles.marqueurTexte, { fontSize: pastille * 0.58 }]}>{m.symbole}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {boutonEffet ? (
        <Pressable
          onPress={boutonEffet.onPress}
          accessibilityRole="button"
          accessibilityLabel={boutonEffet.libelle}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.zoneEffet,
            {
              top: hautEffet,
              left: bord,
              right: bord,
              bottom: bord + (GABARIT.pied.hauteur + GABARIT.espace) * g,
              borderRadius: GABARIT.effet.rayon * g,
            },
            boutonEffet.actif && styles.zoneEffetActive,
            (pressed || hovered) && styles.zoneEffetSurvolee,
          ]}
        >
          <View style={[styles.boutonEffet, boutonEffet.actif && styles.boutonEffetActif]}>
            <Text
              style={[styles.boutonEffetTexte, boutonEffet.actif && styles.boutonEffetTexteActif, { fontSize: Math.max(9, 13 * g) }]}
              numberOfLines={1}
            >
              {boutonEffet.actif ? '' : '▶ '}
              {boutonEffet.libelle}
            </Text>
          </View>
        </Pressable>
      ) : null}
      {/* En dessous de 80 de large, la carte de la Collection n'a plus son en-tête : on garde
          l'attaque et la vie lisibles en bas. */}
      {largeur < 80 && carte.genre === 'personnage' ? (
        <View style={[styles.stats, { bottom: 3, borderRadius: 6 }]}>
          <Text style={styles.statsTexte}>
            ⚔{attaque} <Text style={carte.vie < carte.vieBase && styles.blessee}>♥{carte.vie}</Text>
          </Text>
        </View>
      ) : null}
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

// Marqueurs d'état affichés sur le bord droit de l'illustration.
const MARQUEURS: { etat: Parameters<typeof aEtat>[2] | 'de' | 'matiere'; symbole: string; couleur: string }[] = [
  { etat: 'endormie', symbole: 'z', couleur: '#4C6FD6' },
  { etat: 'immunisee', symbole: '🛡', couleur: '#2FA98C' },
  { etat: 'sans_effet', symbole: '⊘', couleur: '#7A7488' },
  { etat: 'condamnee', symbole: '⚖', couleur: '#C2412D' },
  { etat: 'vol_de_vie', symbole: '🩸', couleur: '#8E1F4A' },
  { etat: 'de', symbole: '🎲', couleur: '#D99A2B' },
  { etat: 'matiere', symbole: '📚', couleur: '#8A5BD6' },
];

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
  // Carte qu'on survole sans pouvoir la toucher : pas de main sous la souris.
  sansMain: { cursor: 'auto' },
  selection: {
    boxShadow: `0px 0px 0px 3px ${couleurs.orClair}, 0px 0px 18px ${couleurs.or}`,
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
  etats: {
    position: 'absolute',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  marqueur: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.85)',
    boxShadow: '0px 1px 4px rgba(0,0,0,0.6)',
  },
  marqueurTexte: {
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  zoneEffet: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: couleurs.orClair,
    backgroundColor: 'rgba(20,8,28,0.35)',
  },
  zoneEffetActive: {
    borderColor: couleurs.rouge,
  },
  zoneEffetSurvolee: {
    backgroundColor: 'rgba(216,169,59,0.25)',
  },
  boutonEffet: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: couleurs.or,
    boxShadow: '0px 2px 8px rgba(0,0,0,0.5)',
  },
  boutonEffetActif: {
    backgroundColor: couleurs.rouge,
  },
  boutonEffetTexte: {
    color: couleurs.encre,
    fontWeight: '900',
  },
  boutonEffetTexteActif: {
    color: '#FFFFFF',
  },
  stats: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 5,
    paddingVertical: 1,
    backgroundColor: 'rgba(20,8,28,0.85)',
    borderWidth: 1,
    borderColor: couleurs.bordOr,
    pointerEvents: 'none',
  },
  statsTexte: {
    color: couleurs.orClair,
    fontSize: 11,
    fontWeight: '900',
  },
  blessee: {
    color: '#F07A8C',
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
