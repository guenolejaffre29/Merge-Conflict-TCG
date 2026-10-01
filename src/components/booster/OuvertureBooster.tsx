import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  GestureResponderEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  arriveCachee,
  avancerDecoupe,
  Decoupe,
  decoupeFinie,
  ordreDeRevelation,
} from '../../boosters/ouverture';
import { retourDeCarte } from '../../sons/retours';
import { jouerSon, vibrer } from '../../sons/sons';
import { couleurs, styleRarete } from '../../theme/theme';
import { CarteVisuelle, DosDeCarte, FORMAT_CARTE } from '../carte/CarteVisuelle';
import { Rayons } from '../carte/dessins';
import { infosCarte } from '../carte/infosCarte';
import { FORMAT_PAQUET, LIGNE_OUVERTURE, Paquet } from '../carte/Paquet';
import { Bouton } from '../ui';

export type CarteOuverte = { carte: { id: string }; rarete: string; nouvelle: boolean };

// À monter seulement pendant une ouverture : chaque montage repart d'un sachet fermé.
type Props = {
  // Raretés de data/boosters.json, de la plus commune à la plus rare.
  raretes: string[];
  // Ouvre vraiment le booster (compteur, collection, quêtes) ; null s'il n'y en a plus.
  tirer: () => CarteOuverte[] | null;
  // Encore un booster à ouvrir après celui-ci ?
  encore: boolean;
  onFermer: () => void;
};

// Déroulé, en plein écran :
// 1. « dechirer » : le sachet au centre, on le découpe en glissant le doigt le long de la ligne du haut ;
// 2. « sortie » : la bande du haut s'envole, le sachet tombe et la pile de cartes en sort ;
// 3. « pile » : on chasse les cartes une à une d'un glissement (ou d'un toucher), de la plus commune
//    à la plus rare ; à partir de Full Art, la carte arrive face cachée et se retourne avec un éclat ;
// 4. « resume » : les cartes obtenues, 3 en haut et 2 en bas, avec « Nouvelle » sur les nouvelles.
type Phase = 'dechirer' | 'sortie' | 'pile' | 'resume';

const anime = (valeur: Animated.Value, vers: number, duree: number, easing = Easing.out(Easing.cubic)) =>
  Animated.timing(valeur, { toValue: vers, duration: duree, easing, useNativeDriver: false });

const couleurDe = (rarete: string) => (styleRarete(rarete).or ? couleurs.orClair : '#D9A8F5');

export function OuvertureBooster({ raretes, tirer, encore, onFermer }: Props) {
  const { width: W, height: H } = useWindowDimensions();
  const marges = useSafeAreaInsets();

  const [phase, setPhase] = useState<Phase>('dechirer');
  const [pile, setPile] = useState<CarteOuverte[]>([]);
  const [indice, setIndice] = useState(0);
  // La carte du dessus, si elle est arrivée face cachée, a-t-elle été retournée ?
  const [retournee, setRetournee] = useState(false);

  const largeurPaquet = Math.min(280, W * 0.7, (H - 260) / FORMAT_PAQUET);
  const largeurCarte = Math.min(300, W * 0.76, (H - 230) / FORMAT_CARTE);
  const largeurResume = Math.min(130, (Math.min(W, 520) - 32 - 2 * 10) / 3);
  const gauchePaquet = (W - largeurPaquet) / 2;

  // Découpe : bornes du trait lumineux (0 à 1 de la largeur du sachet).
  const [debut] = useState(() => new Animated.Value(0));
  const [fin] = useState(() => new Animated.Value(0));
  const [flash] = useState(() => new Animated.Value(0));
  const [guide] = useState(() => new Animated.Value(0));
  const [dechirure] = useState(() => new Animated.Value(0));
  const [chute] = useState(() => new Animated.Value(0));
  // 2 : pile dans le sachet, 1 : sortie par le haut, 0 : au centre.
  const [montee] = useState(() => new Animated.Value(2));
  // Carte du dessus : glissement au doigt, retournement, éclat des cartes rares.
  const [glisse] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const [retournement] = useState(() => new Animated.Value(1));
  const [eclat] = useState(() => new Animated.Value(0));
  const [aura] = useState(() => new Animated.Value(0));
  const [tour] = useState(() => new Animated.Value(0));
  const [apparition] = useState(() => new Animated.Value(0));
  // Lus par les gestes, changés sans redessiner l'écran : découpe en cours, animation en cours, doigt.
  const decoupe = useRef<Decoupe | null>(null);
  const occupe = useRef(false);
  const doigt = useRef({ x0: 0, y0: 0, x: 0, y: 0, t: 0, vx: 0, vy: 0 });

  // Remise à zéro à chaque nouveau sachet.
  const preparer = () => {
    setPhase('dechirer');
    setPile([]);
    setIndice(0);
    setRetournee(false);
    decoupe.current = null;
    occupe.current = false;
    [debut, fin, flash, dechirure, chute, eclat, apparition].forEach((v) => v.setValue(0));
    montee.setValue(2);
    retournement.setValue(1);
    glisse.setValue({ x: 0, y: 0 });
  };

  // Animations en boucle : le doigt qui montre la ligne, l'aura des cartes cachées, les rayons.
  useEffect(() => {
    const boucles = [
      Animated.loop(
        Animated.sequence([
          anime(guide, 1, 1300, Easing.inOut(Easing.quad)),
          Animated.delay(500),
          Animated.timing(guide, { toValue: 0, duration: 0, useNativeDriver: false }),
        ]),
      ),
      Animated.loop(
        Animated.sequence([anime(aura, 1, 900, Easing.inOut(Easing.sin)), anime(aura, 0, 900, Easing.inOut(Easing.sin))]),
      ),
      Animated.loop(Animated.timing(tour, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: false })),
    ];
    boucles.forEach((b) => b.start());
    return () => boucles.forEach((b) => b.stop());
  }, [guide, aura, tour]);

  // Son et vibration quand une carte se montre face visible.
  const annoncer = (carte: CarteOuverte | undefined) => {
    if (!carte) return;
    const { son, vibration } = retourDeCarte(carte.rarete, raretes);
    jouerSon(son);
    vibrer(vibration);
  };

  // La découpe est faite : on ouvre vraiment le booster, puis le sachet laisse sortir les cartes.
  const couper = () => {
    if (occupe.current) return;
    occupe.current = true;
    const cartes = tirer();
    if (!cartes) {
      occupe.current = false;
      onFermer();
      return;
    }
    const ordre = ordreDeRevelation(cartes, raretes);
    setPile(ordre);
    setIndice(0);
    setRetournee(false);
    setPhase('sortie');
    jouerSon('dechirure');
    vibrer('moyenne');
    debut.setValue(0);
    fin.setValue(1);
    Animated.sequence([
      anime(flash, 1, 120, Easing.linear),
      Animated.parallel([anime(flash, 0, 300), anime(dechirure, 1, 520)]),
      // Les cartes sortent par le haut du sachet ouvert, puis le sachet tombe et la pile vient au centre.
      anime(montee, 1, 420),
      Animated.parallel([anime(chute, 1, 600, Easing.in(Easing.cubic)), anime(montee, 0, 600)]),
    ]).start(() => {
      occupe.current = false;
      setPhase('pile');
      if (!arriveCachee(ordre[0]?.rarete ?? '', raretes)) annoncer(ordre[0]);
    });
  };

  // Un simple toucher sur le sachet le découpe tout seul, d'un bord à l'autre.
  const decoupeAutomatique = () => {
    if (occupe.current) return;
    debut.setValue(0);
    fin.setValue(0);
    anime(fin, 1, 380, Easing.inOut(Easing.quad)).start(couper);
  };

  // Suivi du doigt (position de départ, déplacement, vitesse en px/ms), pour les deux gestes.
  const poser = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    doigt.current = { x0: pageX, y0: pageY, x: pageX, y: pageY, t: Date.now(), vx: 0, vy: 0 };
  };
  const bouger = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    const d = doigt.current;
    const t = Date.now();
    const dt = Math.max(1, t - d.t);
    doigt.current = { ...d, x: pageX, y: pageY, t, vx: (pageX - d.x) / dt, vy: (pageY - d.y) / dt };
    return { dx: pageX - d.x0, dy: pageY - d.y0 };
  };
  const ecart = () => ({ dx: doigt.current.x - doigt.current.x0, dy: doigt.current.y - doigt.current.y0 });
  const reponse = {
    onStartShouldSetResponder: () => !occupe.current,
    onMoveShouldSetResponder: () => !occupe.current,
    onResponderTerminationRequest: () => false,
  };

  const gesteSachet = {
    ...reponse,
    onResponderGrant: (e: GestureResponderEvent) => {
      poser(e);
      decoupe.current = avancerDecoupe(null, e.nativeEvent.pageX - gauchePaquet, largeurPaquet);
      debut.setValue(decoupe.current.debut);
      fin.setValue(decoupe.current.fin);
    },
    onResponderMove: (e: GestureResponderEvent) => {
      if (occupe.current) return;
      bouger(e);
      decoupe.current = avancerDecoupe(decoupe.current, e.nativeEvent.pageX - gauchePaquet, largeurPaquet);
      debut.setValue(decoupe.current.debut);
      fin.setValue(decoupe.current.fin);
      if (decoupeFinie(decoupe.current)) couper();
    },
    onResponderRelease: () => {
      if (occupe.current) return;
      const { dx, dy } = ecart();
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) {
        decoupeAutomatique();
        return;
      }
      // Pas assez loin : le trait s'efface, on recommence.
      decoupe.current = null;
      anime(fin, 0, 200).start();
      anime(debut, 0, 200).start();
    },
  };

  const dessus = pile[indice];
  const cachee = dessus ? arriveCachee(dessus.rarete, raretes) && !retournee : false;

  // Retourne la carte cachée du dessus, avec l'éclat de sa rareté.
  const retourner = () => {
    occupe.current = true;
    anime(retournement, 0, 180, Easing.in(Easing.quad)).start(() => {
      setRetournee(true);
      annoncer(dessus);
      eclat.setValue(0);
      Animated.parallel([anime(retournement, 1, 260), anime(eclat, 1, 600)]).start(() => {
        occupe.current = false;
      });
    });
  };

  // Chasse la carte du dessus dans la direction du geste ; la suivante devient la carte du dessus.
  const chasser = (dx: number, dy: number) => {
    occupe.current = true;
    const n = Math.hypot(dx, dy) || 1;
    const versX = dx === 0 && dy === 0 ? -1 : dx / n;
    const versY = dx === 0 && dy === 0 ? -0.15 : dy / n;
    Animated.timing(glisse, {
      toValue: { x: versX * W * 1.2, y: versY * H * 0.9 },
      duration: 240,
      easing: Easing.in(Easing.quad),
      useNativeDriver: false,
    }).start(() => {
      const suivante = indice + 1;
      glisse.setValue({ x: 0, y: 0 });
      eclat.setValue(0);
      retournement.setValue(1);
      setRetournee(false);
      occupe.current = false;
      if (suivante >= pile.length) {
        montrerResume();
        return;
      }
      setIndice(suivante);
      if (!arriveCachee(pile[suivante].rarete, raretes)) {
        annoncer(pile[suivante]);
        if (pile[suivante].rarete !== raretes[0]) anime(eclat, 1, 500).start();
      }
    });
  };

  const montrerResume = () => {
    apparition.setValue(0);
    setPhase('resume');
    anime(apparition, 1, 700).start();
  };

  const gesteCarte = {
    ...reponse,
    onResponderGrant: poser,
    onResponderMove: (e: GestureResponderEvent) => {
      const { dx, dy } = bouger(e);
      // Une carte cachée bouge à peine : il faut d'abord la retourner.
      const f = cachee ? 0.25 : 1;
      glisse.setValue({ x: dx * f, y: dy * f });
    },
    onResponderRelease: () => {
      const { dx, dy } = ecart();
      const { vx, vy } = doigt.current;
      const loin = Math.hypot(dx, dy) > 80 || Math.hypot(vx, vy) > 0.7;
      const toucher = Math.abs(dx) < 6 && Math.abs(dy) < 6;
      if (cachee) {
        Animated.spring(glisse, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
        if (loin || toucher) retourner();
        return;
      }
      if (toucher) chasser(0, 0);
      else if (loin) chasser(dx, dy);
      else Animated.spring(glisse, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
    },
  };

  const couleur = dessus ? couleurDe(dessus.rarete) : couleurs.violetVif;
  const brille = dessus ? dessus.rarete !== raretes[0] && !cachee : false;
  const rare = dessus ? arriveCachee(dessus.rarete, raretes) : false;
  const hauteurCarte = largeurCarte * FORMAT_CARTE;
  const ligne = largeurPaquet * FORMAT_PAQUET * LIGNE_OUVERTURE;

  const scene = (
    <View style={[styles.scene, { paddingTop: marges.top + 12, paddingBottom: marges.bottom + 16 }]}>
      <LinearGradient
        colors={['#2B0F3D', couleurs.nuit, '#0B0410']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Barre du haut : fermer avant l'ouverture, passer pendant les cartes */}
      <View style={styles.barre}>
        {phase === 'dechirer' ? (
          <Pressable onPress={onFermer} accessibilityLabel="Fermer" hitSlop={12} style={styles.rond}>
            <Text style={styles.rondTexte}>✕</Text>
          </Pressable>
        ) : (
          <View />
        )}
        {phase === 'pile' ? (
          <Pressable onPress={montrerResume} accessibilityLabel="Passer" hitSlop={12} style={styles.passer}>
            <Text style={styles.passerTexte}>Passer ›</Text>
          </Pressable>
        ) : null}
      </View>

      {phase !== 'resume' ? (
        <View style={styles.milieu}>
          {/* Lumière derrière le sachet ou la carte */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.absolu,
              {
                opacity: brille || rare ? eclat.interpolate({ inputRange: [0, 1], outputRange: [0.25, 1] }) : 0.25,
                transform: [{ rotate: tour.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }],
              },
            ]}
          >
            <Rayons taille={Math.max(W, H) * 1.1} couleur={phase === 'pile' ? couleur : '#B46BDB'} nombre={18} opacite={0.16} />
          </Animated.View>

          {/* Pile de cartes : sort du sachet, puis les cartes partent une à une */}
          {phase !== 'dechirer' ? (
            <Animated.View
              style={[
                styles.absolu,
                {
                  transform: [
                    {
                      translateY: montee.interpolate({
                        inputRange: [0, 1, 2],
                        outputRange: [0, -hauteurCarte * 0.42, hauteurCarte * 0.06],
                      }),
                    },
                    { scale: montee.interpolate({ inputRange: [0, 1, 2], outputRange: [1, 0.82, 0.82] }) },
                  ],
                },
              ]}
            >
              <View style={{ width: largeurCarte, height: hauteurCarte }}>
                {pile
                  .map((c, i) => ({ c, i }))
                  .filter(({ i }) => i > indice && i <= indice + 3)
                  .reverse()
                  .map(({ i }) => {
                    const p = i - indice;
                    return (
                      <View
                        key={i}
                        style={[styles.absoluCoin, { transform: [{ translateY: p * 7 }, { scale: 1 - p * 0.035 }] }]}
                      >
                        <DosDeCarte largeur={largeurCarte} />
                      </View>
                    );
                  })}
                {dessus ? (
                  <CarteDuDessus
                    key={indice}
                    carte={dessus}
                    cachee={cachee}
                    largeur={largeurCarte}
                    couleur={couleur}
                    glisse={glisse}
                    retournement={retournement}
                    aura={aura}
                    eclat={eclat}
                    brille={brille}
                    W={W}
                    geste={phase === 'pile' ? gesteCarte : undefined}
                  />
                ) : null}
              </View>
            </Animated.View>
          ) : null}

          {/* Le sachet, par-dessus la pile tant qu'il n'est pas tombé */}
          {phase === 'dechirer' || phase === 'sortie' ? (
            <Animated.View
              style={[
                styles.absolu,
                {
                  opacity: chute.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
                  transform: [
                    { translateY: chute.interpolate({ inputRange: [0, 1], outputRange: [0, H * 0.8] }) },
                    { rotate: chute.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-8deg'] }) },
                  ],
                },
              ]}
            >
              <View {...gesteSachet} style={styles.sansSelection}>
                <Paquet largeur={largeurPaquet} dechirure={dechirure} />
                {/* Trait de découpe qui suit le doigt */}
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.trait,
                    {
                      top: ligne - 2,
                      left: Animated.multiply(debut, largeurPaquet),
                      width: Animated.multiply(Animated.subtract(fin, debut), largeurPaquet),
                      opacity: dechirure.interpolate({ inputRange: [0, 0.3], outputRange: [1, 0], extrapolate: 'clamp' }),
                    },
                  ]}
                />
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.flash,
                    { top: ligne - 30, width: largeurPaquet, opacity: flash },
                  ]}
                />
                {/* Doigt qui montre le geste */}
                {phase === 'dechirer' ? (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.doigt,
                      {
                        top: ligne - 14,
                        opacity: guide.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] }),
                        transform: [
                          {
                            translateX: guide.interpolate({
                              inputRange: [0, 1],
                              outputRange: [largeurPaquet * 0.06, largeurPaquet * 0.9],
                            }),
                          },
                        ],
                      },
                    ]}
                  />
                ) : null}
              </View>
            </Animated.View>
          ) : null}
        </View>
      ) : (
        <Resume
          pile={pile}
          largeur={largeurResume}
          apparition={apparition}
          encore={encore}
          onEncore={preparer}
          onFermer={onFermer}
        />
      )}

      {/* Indications du bas */}
      {phase !== 'resume' ? (
        <View style={styles.bas}>
          {phase === 'pile' && dessus && rare && retournee ? (
            <Animated.Text style={[styles.rarete, { color: couleur, opacity: eclat }]}>
              ✦ {dessus.rarete.toUpperCase()} ✦
            </Animated.Text>
          ) : null}
          <Text style={styles.consigne}>
            {phase === 'dechirer'
              ? 'Glisse le doigt le long de la ligne pour ouvrir le sachet'
              : phase === 'pile'
                ? cachee
                  ? 'Touche la carte pour la retourner'
                  : 'Glisse la carte pour voir la suivante'
                : ' '}
          </Text>
          {phase === 'pile' ? (
            <Text style={styles.compte}>
              {indice + 1} / {pile.length}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <Modal visible animationType="fade" onRequestClose={onFermer} statusBarTranslucent>
      {scene}
    </Modal>
  );
}

function CarteDuDessus({
  carte,
  cachee,
  largeur,
  couleur,
  glisse,
  retournement,
  aura,
  eclat,
  brille,
  W,
  geste,
}: {
  carte: CarteOuverte;
  cachee: boolean;
  largeur: number;
  couleur: string;
  glisse: Animated.ValueXY;
  retournement: Animated.Value;
  aura: Animated.Value;
  eclat: Animated.Value;
  brille: boolean;
  W: number;
  geste?: object;
}) {
  const infos = infosCarte(carte.carte.id);
  const hauteur = largeur * FORMAT_CARTE;
  return (
    <Animated.View
      {...geste}
      style={[
        styles.absoluCoin,
        styles.sansSelection,
        {
          transform: [
            { translateX: glisse.x },
            { translateY: glisse.y },
            { rotate: glisse.x.interpolate({ inputRange: [-W, 0, W], outputRange: ['-24deg', '0deg', '24deg'] }) },
            { scaleX: retournement },
          ],
        },
      ]}
    >
      {/* Aura qui pulse autour d'une carte rare encore cachée */}
      {cachee ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.aura,
            {
              width: largeur,
              height: hauteur,
              borderRadius: largeur * 0.08,
              backgroundColor: couleur,
              boxShadow: `0px 0px 40px 14px ${couleur}`,
              opacity: aura.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] }),
            },
          ]}
        />
      ) : null}
      {brille ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.aura,
            {
              width: largeur,
              height: hauteur,
              borderRadius: largeur * 0.08,
              backgroundColor: couleur,
              boxShadow: `0px 0px 50px 18px ${couleur}`,
              opacity: eclat.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }),
            },
          ]}
        />
      ) : null}
      {cachee || !infos ? (
        <DosDeCarte largeur={largeur} />
      ) : (
        <CarteVisuelle carte={infos} rarete={carte.rarete} largeur={largeur} />
      )}
    </Animated.View>
  );
}

function Resume({
  pile,
  largeur,
  apparition,
  encore,
  onEncore,
  onFermer,
}: {
  pile: CarteOuverte[];
  largeur: number;
  apparition: Animated.Value;
  encore: boolean;
  onEncore: () => void;
  onFermer: () => void;
}) {
  // 3 cartes en haut, le reste en dessous, comme on les a découvertes.
  const lignes = [pile.slice(0, 3), pile.slice(3)].filter((l) => l.length > 0);
  return (
    <View style={styles.resume}>
      <Text style={styles.resumeTitre}>Cartes obtenues</Text>
      <View style={styles.resumeCartes}>
        {lignes.map((ligne, l) => (
          <View key={l} style={styles.resumeLigne}>
            {ligne.map((c, j) => {
              const i = l * 3 + j;
              const infos = infosCarte(c.carte.id);
              const debut = Math.min(0.8, i * 0.12);
              return (
                <Animated.View
                  key={i}
                  style={{
                    opacity: apparition.interpolate({
                      inputRange: [0, debut, Math.min(1, debut + 0.2), 1],
                      outputRange: [0, 0, 1, 1],
                    }),
                    transform: [
                      {
                        scale: apparition.interpolate({
                          inputRange: [0, debut, Math.min(1, debut + 0.2), 1],
                          outputRange: [0.6, 0.6, 1, 1],
                        }),
                      },
                    ],
                  }}
                >
                  {infos ? <CarteVisuelle carte={infos} rarete={c.rarete} largeur={largeur} /> : null}
                  {c.nouvelle ? (
                    <View style={styles.nouvelle}>
                      <Text style={styles.nouvelleTexte}>NOUVELLE</Text>
                    </View>
                  ) : null}
                </Animated.View>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.resumeBoutons}>
        {encore ? <Bouton titre="Ouvrir un autre booster" onPress={onEncore} /> : null}
        <Bouton titre="Terminer" variante={encore ? 'discret' : 'or'} onPress={onFermer} />
      </View>
    </View>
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
    justifyContent: 'space-between',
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
  passer: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  passerTexte: {
    color: couleurs.texte,
    fontWeight: '800',
    fontSize: 14,
  },
  milieu: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  absolu: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  absoluCoin: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  sansSelection: {
    userSelect: 'none',
  } as object,
  trait: {
    position: 'absolute',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    boxShadow: '0px 0px 10px 3px rgba(245,217,138,0.9)',
  },
  flash: {
    position: 'absolute',
    left: 0,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.85)',
    boxShadow: '0px 0px 40px 20px rgba(255,255,255,0.7)',
  },
  doigt: {
    position: 'absolute',
    left: 0,
    width: 28,
    height: 28,
    marginLeft: -14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 3,
    borderColor: couleurs.orClair,
    boxShadow: '0px 0px 14px 4px rgba(245,217,138,0.7)',
  },
  aura: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  bas: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 24,
    minHeight: 76,
    justifyContent: 'flex-end',
  },
  rarete: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 3,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowRadius: 8,
  },
  consigne: {
    color: couleurs.texte,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  compte: {
    color: couleurs.texteDoux,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },
  resume: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    paddingHorizontal: 16,
  },
  resumeTitre: {
    color: couleurs.texte,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
  },
  resumeCartes: {
    gap: 14,
    alignItems: 'center',
  },
  resumeLigne: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
  },
  nouvelle: {
    position: 'absolute',
    top: -8,
    alignSelf: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: couleurs.orClair,
    borderWidth: 1.5,
    borderColor: couleurs.orFonce,
  },
  nouvelleTexte: {
    color: couleurs.encre,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  resumeBoutons: {
    alignSelf: 'stretch',
    maxWidth: 360,
    width: '100%',
    marginHorizontal: 'auto',
    gap: 10,
  },
});
