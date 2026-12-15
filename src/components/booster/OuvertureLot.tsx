import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { arriveCachee } from '../../boosters/ouverture';
import { CarteRegroupee, compterParRarete, regrouperCartes } from '../../boosters/plusieurs';
import { retourDeCarte } from '../../sons/retours';
import { jouerSon, vibrer } from '../../sons/sons';
import { couleurs, gemme, styleRarete } from '../../theme/theme';
import { ParPaquets } from '../affichageProgressif';
import { CarteVisuelle } from '../carte/CarteVisuelle';
import { useCarteEnGrand } from '../carte/contexteCarteEnGrand';
import { infosCarte } from '../carte/infosCarte';
import { FORMAT_PAQUET, Paquet } from '../carte/Paquet';
import { Bouton, Gemme } from '../ui';
import type { CarteOuverte } from './OuvertureBooster';

const NATIF = Platform.OS !== 'web';

// Ouverture de plusieurs boosters d'un coup (bouton « Ouvrir 10 » de l'accueil, GornSoup, 2026-12-15).
// Pas de pile à lancer carte par carte (50 cartes, ce serait long) : le sachet « ×10 » s'ouvre d'un
// toucher ou du bouton, un éclair, puis un récapitulatif de tout le lot : chiffres par rareté, les
// cartes Full Art et plus rares en grand, les autres regroupées en dessous (×N quand on l'a eue
// plusieurs fois). Toucher une carte l'affiche en grand. Fermer avant d'ouvrir ne coûte rien.
// À monter seulement pendant une ouverture.
type Props = {
  // Raretés de data/boosters.json, de la plus commune à la plus rare.
  raretes: string[];
  nombre: number;
  // Ouvre vraiment les boosters (compteur, collection, quêtes, succès) ; null s'il n'y en a plus assez.
  ouvrir: () => { boosters: CarteOuverte[][]; godPacks: number } | null;
  // Encore assez de boosters pour un autre lot après celui-ci ?
  encore: boolean;
  onFermer: () => void;
};

export function OuvertureLot({ raretes, nombre, ouvrir, encore, onFermer }: Props) {
  const { width: W, height: H } = useWindowDimensions();
  const marges = useSafeAreaInsets();
  const [lot, setLot] = useState<{ boosters: CarteOuverte[][]; godPacks: number } | null>(null);
  const [numero, setNumero] = useState(0);
  const [ouverture] = useState(() => new Animated.Value(0));
  const [eclair] = useState(() => new Animated.Value(0));
  const enCours = useRef(false);

  const largeurPaquet = Math.max(120, Math.min(240, W * 0.6, (H - 300) / FORMAT_PAQUET));

  const lancer = () => {
    if (enCours.current) return;
    enCours.current = true;
    const resultat = ouvrir();
    if (!resultat) {
      enCours.current = false;
      onFermer();
      return;
    }
    jouerSon('dechirure');
    vibrer('moyenne');
    ouverture.setValue(0);
    eclair.setValue(0);
    Animated.parallel([
      Animated.timing(ouverture, { toValue: 1, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: NATIF }),
      Animated.sequence([
        Animated.delay(240),
        Animated.timing(eclair, { toValue: 1, duration: 140, useNativeDriver: NATIF }),
        Animated.timing(eclair, { toValue: 0, duration: 420, useNativeDriver: NATIF }),
      ]),
    ]).start();
    setTimeout(() => {
      setLot(resultat);
      setNumero((n) => n + 1);
      enCours.current = false;
      // Le son et la vibration de la meilleure carte du lot.
      const meilleure = resultat.boosters
        .flat()
        .reduce((m, c) => Math.max(m, raretes.indexOf(c.rarete)), 0);
      const retour = retourDeCarte(raretes[meilleure], raretes);
      jouerSon(retour.son);
      vibrer(retour.vibration);
    }, 380);
  };

  const recommencer = () => {
    setLot(null);
    ouverture.setValue(0);
  };

  return (
    <Modal visible animationType="fade" onRequestClose={onFermer} statusBarTranslucent>
      <View style={[styles.scene, { paddingTop: marges.top + 12, paddingBottom: marges.bottom + 12 }]}>
        <LinearGradient
          colors={['#2B0F3D', couleurs.nuit, '#0B0410']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.barre}>
          <Pressable onPress={onFermer} accessibilityLabel="Fermer" hitSlop={12} style={styles.rond}>
            <Text style={styles.rondTexte}>✕</Text>
          </Pressable>
        </View>

        {lot === null ? (
          <View style={styles.milieu}>
            <Animated.View
              style={{
                opacity: ouverture.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
                transform: [{ scale: ouverture.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }],
              }}
            >
              <Pressable onPress={lancer} accessibilityRole="button" accessibilityLabel={`Ouvrir les ${nombre} boosters`}>
                <View>
                  {/* Deux sachets de dos derrière, pour dire « plusieurs ». */}
                  <View style={[styles.derriere, { transform: [{ rotate: '-9deg' }, { translateX: -largeurPaquet * 0.12 }] }]}>
                    <Paquet largeur={largeurPaquet} anime={false} />
                  </View>
                  <View style={[styles.derriere, { transform: [{ rotate: '8deg' }, { translateX: largeurPaquet * 0.12 }] }]}>
                    <Paquet largeur={largeurPaquet} anime={false} />
                  </View>
                  <Paquet largeur={largeurPaquet} />
                  <View style={styles.badge} pointerEvents="none">
                    <Text style={styles.badgeTexte}>×{nombre}</Text>
                  </View>
                </View>
              </Pressable>
            </Animated.View>
            <Text style={styles.consigne}>{nombre} boosters, {nombre * 5} cartes : touche le sachet</Text>
            <Bouton titre={`Ouvrir les ${nombre} boosters`} onPress={lancer} style={styles.boutonBas} />
          </View>
        ) : (
          <Recapitulatif
            key={numero}
            lot={lot}
            raretes={raretes}
            largeurEcran={W}
            encore={encore}
            onEncore={recommencer}
            onFermer={onFermer}
          />
        )}

        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.eclair, { opacity: eclair }]} />
      </View>
    </Modal>
  );
}

function Recapitulatif({
  lot,
  raretes,
  largeurEcran,
  encore,
  onEncore,
  onFermer,
}: {
  lot: { boosters: CarteOuverte[][]; godPacks: number };
  raretes: string[];
  largeurEcran: number;
  encore: boolean;
  onEncore: () => void;
  onFermer: () => void;
}) {
  const toutes = lot.boosters.flat();
  const groupes = regrouperCartes(toutes, raretes);
  const rares = groupes.filter((g) => arriveCachee(g.rarete, raretes));
  const autres = groupes.filter((g) => !arriveCachee(g.rarete, raretes));
  const parRarete = compterParRarete(toutes, raretes);
  const nouvelles = new Set(toutes.filter((c) => c.nouvelle).map((c) => `${c.carte.id}|${c.rarete}`)).size;

  // Largeur utile : toute la fenêtre sur téléphone, 960 au plus sur PC.
  const contenu = Math.min(largeurEcran - 32, 960);
  const telephone = largeurEcran < 640;
  const ecart = telephone ? 8 : 14;
  const parLigneRares = telephone ? 3 : Math.min(5, Math.max(3, rares.length));
  const largeurRare = Math.min(180, Math.floor((contenu - (parLigneRares - 1) * ecart - 1) / parLigneRares));
  const parLigneAutres = telephone ? 4 : contenu > 760 ? 8 : 6;
  const largeurAutre = Math.min(120, Math.floor((contenu - (parLigneAutres - 1) * ecart - 1) / parLigneAutres));

  return (
    <View style={styles.recap}>
      <ScrollView contentContainerStyle={styles.recapContenu} showsVerticalScrollIndicator={false}>
        <Text style={styles.titre}>{lot.boosters.length} boosters ouverts</Text>
        {lot.godPacks > 0 ? (
          <Text style={styles.godPack}>
            ✦ {lot.godPacks > 1 ? `${lot.godPacks} GOD PACKS` : 'GOD PACK'} ✦
          </Text>
        ) : null}
        <View style={styles.chiffres}>
          {parRarete.map((r) => (
            <View key={r.rarete} style={styles.puce}>
              <Gemme rarete={r.rarete} taille={10} />
              <Text style={[styles.puceTexte, styleRarete(r.rarete).or && styles.or]}>
                {r.nombre} {r.rarete}
              </Text>
            </View>
          ))}
          {nouvelles > 0 ? (
            <View style={[styles.puce, styles.puceNouvelles]}>
              <Text style={[styles.puceTexte, styles.or]}>
                {nouvelles} nouvelle{nouvelles > 1 ? 's' : ''}
              </Text>
            </View>
          ) : null}
        </View>

        {rares.length > 0 ? (
          <>
            <Text style={styles.section}>Les plus rares</Text>
            <View style={[styles.grille, { gap: ecart, maxWidth: contenu }]}>
              {rares.map((g, i) => (
                <CarteDuLot key={`${g.carte.id}|${g.rarete}`} groupe={g} largeur={largeurRare} rare indice={i} />
              ))}
            </View>
          </>
        ) : null}

        <Text style={styles.section}>{rares.length > 0 ? 'Les autres cartes' : 'Cartes obtenues'}</Text>
        <View style={[styles.grille, { gap: ecart, maxWidth: contenu }]}>
          <ParPaquets
            elements={autres}
            cle="lot"
            rendu={(g) => (
              <CarteDuLot key={`${g.carte.id}|${g.rarete}`} groupe={g} largeur={largeurAutre} rare={false} indice={0} />
            )}
          />
        </View>
      </ScrollView>
      <View style={styles.boutons}>
        {encore ? <Bouton titre={`Ouvrir encore ${lot.boosters.length}`} onPress={onEncore} /> : null}
        <Bouton titre="Terminer" variante={encore ? 'discret' : 'or'} onPress={onFermer} />
      </View>
    </View>
  );
}

function CarteDuLot({ groupe, largeur, rare, indice }: { groupe: CarteRegroupee; largeur: number; rare: boolean; indice: number }) {
  const enGrand = useCarteEnGrand();
  const infos = infosCarte(groupe.carte.id);
  // Les cartes rares arrivent l'une après l'autre, avec une lueur de leur rareté.
  const [apparition] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(apparition, {
      toValue: 1,
      duration: 380,
      delay: rare ? 120 + indice * 140 : 0,
      easing: Easing.out(Easing.back(1.4)),
      useNativeDriver: NATIF,
    });
    animation.start();
    return () => animation.stop();
  }, [apparition, rare, indice]);
  if (!infos) return null;
  const lueur = gemme(groupe.rarete).lueur;
  return (
    <Animated.View
      style={{
        opacity: apparition.interpolate({ inputRange: [0, 0.5], outputRange: [0, 1], extrapolate: 'clamp' }),
        transform: [{ scale: apparition.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
      }}
    >
      <Pressable
        onPress={() =>
          enGrand?.montrer({
            carte: infos,
            rarete: groupe.rarete,
            legende: groupe.nombre > 1 ? `${groupe.rarete} · ×${groupe.nombre}` : groupe.rarete,
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`${infos.nom}, ${groupe.rarete}`}
        style={rare ? [styles.halo, { boxShadow: `0px 0px 22px 4px ${lueur}AA` }] : null}
      >
        <CarteVisuelle carte={infos} rarete={groupe.rarete} largeur={largeur} />
      </Pressable>
      {groupe.nouvelle ? (
        <View style={styles.nouvelle} pointerEvents="none">
          <Text style={styles.nouvelleTexte}>NOUVELLE</Text>
        </View>
      ) : null}
      {groupe.nombre > 1 ? (
        <View style={styles.nombre} pointerEvents="none">
          <Text style={styles.nombreTexte}>×{groupe.nombre}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
    backgroundColor: couleurs.nuit,
    overflow: 'hidden',
  },
  barre: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    minHeight: 40,
    zIndex: 2,
  },
  rond: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  rondTexte: {
    color: couleurs.texte,
    fontSize: 16,
    fontWeight: '800',
  },
  milieu: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
    paddingHorizontal: 24,
  },
  derriere: {
    position: 'absolute',
    top: 0,
    left: 0,
    opacity: 0.75,
  },
  badge: {
    position: 'absolute',
    right: -10,
    top: -10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: couleurs.orClair,
    borderWidth: 1.5,
    borderColor: couleurs.orFonce,
    boxShadow: '0px 4px 14px rgba(0,0,0,0.5), 0px 0px 16px rgba(216,169,59,0.6)',
  },
  badgeTexte: {
    color: couleurs.encre,
    fontSize: 18,
    fontWeight: '900',
  },
  consigne: {
    color: couleurs.texte,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  boutonBas: {
    alignSelf: 'stretch',
    maxWidth: 320,
    width: '100%',
    marginHorizontal: 'auto',
  },
  eclair: {
    backgroundColor: '#FFFFFF',
  },
  recap: {
    flex: 1,
  },
  recapContenu: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 14,
  },
  titre: {
    color: couleurs.texte,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },
  godPack: {
    color: couleurs.orClair,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 3,
    textShadowColor: 'rgba(216,169,59,0.8)',
    textShadowRadius: 10,
  },
  chiffres: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    maxWidth: 720,
  },
  puce: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  puceNouvelles: {
    borderColor: couleurs.or,
  },
  puceTexte: {
    color: couleurs.texte,
    fontSize: 12,
    fontWeight: '700',
  },
  or: {
    color: couleurs.orClair,
  },
  section: {
    color: couleurs.texteDoux,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 6,
  },
  grille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    width: '100%',
    paddingTop: 8,
  },
  halo: {
    borderRadius: 10,
  },
  nouvelle: {
    position: 'absolute',
    top: -8,
    alignSelf: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: couleurs.orClair,
    borderWidth: 1.5,
    borderColor: couleurs.orFonce,
  },
  nouvelleTexte: {
    color: couleurs.encre,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },
  nombre: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    minWidth: 24,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: couleurs.violetFonce,
    borderWidth: 1,
    borderColor: couleurs.orClair,
  },
  nombreTexte: {
    color: couleurs.orClair,
    fontSize: 11,
    fontWeight: '900',
  },
  boutons: {
    alignSelf: 'stretch',
    maxWidth: 360,
    width: '100%',
    marginHorizontal: 'auto',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
});
