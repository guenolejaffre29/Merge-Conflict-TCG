import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  GestureResponderEvent,
  Modal,
  Platform,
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
// 1. « dechirer » : le sachet flotte au centre, on le découpe en glissant le doigt le long de la ligne du haut
//    (la bande se soulève à mesure) ;
// 2. « sortie » : la bande s'arrache, la pile de cartes glisse hors du sachet pendant qu'il tombe ;
// 3. « pile » : on lance les cartes une à une d'un glissement (elles gardent l'élan du doigt), ou d'un toucher ;
//    la suivante est déjà visible dessous et remonte en place. À partir de Full Art, la carte arrive face cachée
//    et se retourne en 3D avec un éclat ;
// 4. « resume » : les cartes obtenues, 3 en haut et 2 en bas, avec « Nouvelle » sur les nouvelles.
type Phase = 'dechirer' | 'sortie' | 'pile' | 'resume';

// Les transformations et opacités tournent hors du fil JavaScript sur téléphone (pas d'à-coups
// quand React redessine) ; le navigateur n'a pas ce mode.
const NATIF = Platform.OS !== 'web';

const anime = (valeur: Animated.Value, vers: number, duree: number, easing = Easing.out(Easing.cubic)) =>
  Animated.timing(valeur, { toValue: vers, duration: duree, easing, useNativeDriver: NATIF });
const ressort = (valeur: Animated.Value, vers: number, tension = 70, friction = 9) =>
  Animated.spring(valeur, { toValue: vers, tension, friction, useNativeDriver: NATIF });
const apres = (delai: number, animation: Animated.CompositeAnimation) =>
  Animated.sequence([Animated.delay(delai), animation]);

const couleurDe = (rarete: string) => (styleRarete(rarete).or ? couleurs.orClair : '#D9A8F5');

// Chaque carte de la pile a ses propres valeurs animées : celle qu'on lance garde les siennes
// jusqu'à sortir de l'écran pendant que la suivante prend la place.
type Animations = { glisse: Animated.ValueXY; face: Animated.Value; profondeur: Animated.Value };

// Nombre de cartes dessinées sous celle du dessus (les autres sont cachées dessous).
const DESSOUS = 2;

export function OuvertureBooster({ raretes, tirer, encore, onFermer }: Props) {
  const { width: W, height: H } = useWindowDimensions();
  const marges = useSafeAreaInsets();

  const [phase, setPhase] = useState<Phase>('dechirer');
  const [pile, setPile] = useState<CarteOuverte[]>([]);
  const [animations, setAnimations] = useState<Animations[]>([]);
  // Carte du dessus ; les cartes déjà lancées (en vol) restent dessinées jusqu'à sortir de l'écran.
  const [indice, setIndice] = useState(0);
  const [envol, setEnvol] = useState<number[]>([]);
  // Cartes cachées déjà retournées.
  const [retournees, setRetournees] = useState<number[]>([]);
  const [apparitions, setApparitions] = useState<Animated.Value[]>([]);

  const largeurPaquet = Math.min(280, W * 0.7, (H - 260) / FORMAT_PAQUET);
  const largeurCarte = Math.min(300, W * 0.76, (H - 230) / FORMAT_CARTE);
  const largeurResume = Math.min(130, (Math.min(W, 520) - 32 - 2 * 10) / 3);
  const gauchePaquet = (W - largeurPaquet) / 2;

  // Découpe : bornes du trait lumineux (0 à 1 de la largeur du sachet), animées sur le fil JavaScript.
  const [debut] = useState(() => new Animated.Value(0));
  const [fin] = useState(() => new Animated.Value(0));
  const [flash] = useState(() => new Animated.Value(0));
  const [guide] = useState(() => new Animated.Value(0));
  const [flotte] = useState(() => new Animated.Value(0));
  const [dechirure] = useState(() => new Animated.Value(0));
  const [chute] = useState(() => new Animated.Value(0));
  // 2 : pile dans le sachet, 1 : sortie par le haut, 0 : au centre.
  const [montee] = useState(() => new Animated.Value(2));
  // Carte du dessus soulevée par le doigt, éclat des cartes rares, aura des cartes cachées, rayons.
  const [prise] = useState(() => new Animated.Value(0));
  const [eclat] = useState(() => new Animated.Value(0));
  const [aura] = useState(() => new Animated.Value(0));
  const [tour] = useState(() => new Animated.Value(0));
  // Lus par les gestes, changés sans redessiner l'écran : découpe en cours, animation en cours, doigt.
  const decoupe = useRef<Decoupe | null>(null);
  const occupe = useRef(false);
  const doigt = useRef({ x0: 0, y0: 0, x: 0, y: 0, t: 0, vx: 0, vy: 0 });

  // Remise à zéro à chaque nouveau sachet.
  const preparer = () => {
    setPhase('dechirer');
    setPile([]);
    setAnimations([]);
    setIndice(0);
    setEnvol([]);
    setRetournees([]);
    decoupe.current = null;
    occupe.current = false;
    [debut, fin, flash, dechirure, chute, eclat, prise].forEach((v) => v.setValue(0));
    montee.setValue(2);
  };

  // Animations en boucle : le sachet qui flotte, le doigt qui montre la ligne, l'aura des cartes cachées, les rayons.
  useEffect(() => {
    const vague = (v: Animated.Value, duree: number) =>
      Animated.loop(
        Animated.sequence([anime(v, 1, duree, Easing.inOut(Easing.sin)), anime(v, 0, duree, Easing.inOut(Easing.sin))]),
      );
    const boucles = [
      vague(flotte, 1800),
      vague(aura, 900),
      Animated.loop(
        Animated.sequence([
          Animated.delay(400),
          anime(guide, 1, 1300, Easing.inOut(Easing.quad)),
          Animated.delay(300),
          Animated.timing(guide, { toValue: 0, duration: 0, useNativeDriver: NATIF }),
        ]),
      ),
      Animated.loop(Animated.timing(tour, { toValue: 1, duration: 16000, easing: Easing.linear, useNativeDriver: NATIF })),
    ];
    boucles.forEach((b) => b.start());
    return () => boucles.forEach((b) => b.stop());
  }, [flotte, guide, aura, tour]);

  // Son et vibration quand une carte se montre face visible.
  const annoncer = (carte: CarteOuverte | undefined) => {
    if (!carte) return;
    const { son, vibration } = retourDeCarte(carte.rarete, raretes);
    jouerSon(son);
    vibrer(vibration);
  };

  // Une carte du dessus face visible et brillante allume l'éclat derrière elle.
  const allumer = (carte: CarteOuverte | undefined) => {
    eclat.stopAnimation();
    eclat.setValue(0);
    if (carte && carte.rarete !== raretes[0]) anime(eclat, 1, 600).start();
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
    setAnimations(
      ordre.map((c, i) => ({
        glisse: new Animated.ValueXY({ x: 0, y: 0 }),
        face: new Animated.Value(arriveCachee(c.rarete, raretes) ? 0 : 1),
        profondeur: new Animated.Value(i),
      })),
    );
    setIndice(0);
    setPhase('sortie');
    jouerSon('dechirure');
    vibrer('moyenne');
    debut.stopAnimation();
    fin.stopAnimation();
    debut.setValue(0);
    fin.setValue(1);
    // Tout se chevauche : la bande s'arrache, les cartes glissent hors du sachet, le sachet tombe
    // et la pile vient se poser au centre avec un léger rebond.
    Animated.parallel([
      Animated.sequence([anime(flash, 1, 90, Easing.linear), anime(flash, 0, 380)]),
      ressort(dechirure, 1, 40, 8),
      apres(160, anime(montee, 1, 420, Easing.out(Easing.quad))),
      apres(380, anime(chute, 1, 440, Easing.in(Easing.quad))),
      // La pile ne grandit qu'une fois le sachet parti, pour ne pas déborder sur ses côtés.
      apres(680, ressort(montee, 0, 55, 8)),
    ]).start(() => {
      occupe.current = false;
      setPhase('pile');
    });
    // Le premier son de carte part quand la pile se pose.
    setTimeout(() => {
      if (!arriveCachee(ordre[0]?.rarete ?? '', raretes)) {
        annoncer(ordre[0]);
        allumer(ordre[0]);
      }
    }, 800);
  };

  // Un simple toucher sur le sachet le découpe tout seul, d'un bord à l'autre.
  const decoupeAutomatique = () => {
    if (occupe.current) return;
    debut.setValue(0);
    fin.setValue(0);
    Animated.parallel([
      Animated.timing(fin, { toValue: 1, duration: 360, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      anime(dechirure, 0.08, 360),
    ]).start(couper);
  };

  // Suivi du doigt : position de départ, déplacement, vitesse lissée (px/ms).
  const poser = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    doigt.current = { x0: pageX, y0: pageY, x: pageX, y: pageY, t: Date.now(), vx: 0, vy: 0 };
  };
  const bouger = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    const d = doigt.current;
    const t = Date.now();
    const dt = Math.max(1, t - d.t);
    const vx = 0.7 * ((pageX - d.x) / dt) + 0.3 * d.vx;
    const vy = 0.7 * ((pageY - d.y) / dt) + 0.3 * d.vy;
    doigt.current = { ...d, x: pageX, y: pageY, t, vx, vy };
    return { dx: pageX - d.x0, dy: pageY - d.y0 };
  };
  const ecart = () => ({ dx: doigt.current.x - doigt.current.x0, dy: doigt.current.y - doigt.current.y0 });
  // Un doigt immobile depuis un moment n'a plus d'élan.
  const elan = () => (Date.now() - doigt.current.t > 80 ? { vx: 0, vy: 0 } : doigt.current);
  const reponse = {
    onStartShouldSetResponder: () => !occupe.current,
    onMoveShouldSetResponder: () => !occupe.current,
    onResponderTerminationRequest: () => false,
  };

  const suivreDecoupe = (x: number) => {
    decoupe.current = avancerDecoupe(decoupe.current, x - gauchePaquet, largeurPaquet);
    debut.setValue(decoupe.current.debut);
    fin.setValue(decoupe.current.fin);
    // La bande se soulève un peu à mesure qu'on découpe.
    dechirure.setValue((decoupe.current.fin - decoupe.current.debut) * 0.08);
  };

  const gesteSachet = {
    ...reponse,
    onResponderGrant: (e: GestureResponderEvent) => {
      poser(e);
      decoupe.current = null;
      suivreDecoupe(e.nativeEvent.pageX);
    },
    onResponderMove: (e: GestureResponderEvent) => {
      if (occupe.current) return;
      bouger(e);
      suivreDecoupe(e.nativeEvent.pageX);
      if (decoupeFinie(decoupe.current)) couper();
    },
    onResponderRelease: () => {
      if (occupe.current) return;
      const { dx, dy } = ecart();
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) {
        decoupeAutomatique();
        return;
      }
      // Pas assez loin : le trait se referme, on recommence.
      const d = decoupe.current;
      const milieu = d ? (d.debut + d.fin) / 2 : 0;
      decoupe.current = null;
      Animated.parallel([
        Animated.timing(debut, { toValue: milieu, duration: 220, useNativeDriver: false }),
        Animated.timing(fin, { toValue: milieu, duration: 220, useNativeDriver: false }),
        ressort(dechirure, 0),
      ]).start();
    },
  };

  const dessus = pile[indice];
  const animDessus = animations[indice];
  const cachee = dessus ? arriveCachee(dessus.rarete, raretes) && !retournees.includes(indice) : false;

  // Retourne en 3D la carte cachée du dessus, avec l'éclat de sa rareté.
  const retourner = () => {
    if (!animDessus || occupe.current) return;
    occupe.current = true;
    const i = indice;
    setTimeout(() => {
      annoncer(pile[i]);
      allumer(pile[i]);
    }, 220);
    ressort(animDessus.face, 1, 45, 8).start(() => {
      occupe.current = false;
    });
    setRetournees((r) => [...r, i]);
  };

  // Lance la carte du dessus en gardant l'élan du doigt ; la suivante remonte aussitôt en place.
  const lancer = (dx: number, dy: number, vx: number, vy: number) => {
    if (!animDessus) return;
    const vitesse = Math.hypot(vx, vy);
    // Direction : l'élan s'il y en a, sinon le déplacement, sinon vers la gauche (toucher).
    let ux = dx;
    let uy = dy;
    if (vitesse > 0.25) {
      ux = vx;
      uy = vy;
    } else if (Math.hypot(dx, dy) < 6) {
      ux = -1;
      uy = -0.2;
    }
    const n = Math.hypot(ux, uy) || 1;
    const distance = Math.max(W, H) * 1.1;
    const duree = Math.min(380, Math.max(200, distance / Math.max(vitesse, 2.6)));
    const i = indice;
    const suivante = i + 1;
    setEnvol((e) => [...e, i]);
    setIndice(suivante);
    ressort(prise, 0).start();
    Animated.timing(animDessus.glisse, {
      toValue: { x: dx + (ux / n) * distance, y: dy + (uy / n) * distance },
      duration: duree,
      easing: Easing.out(Easing.quad),
      useNativeDriver: NATIF,
    }).start(() => {
      setEnvol((e) => e.filter((j) => j !== i));
      if (suivante >= pile.length) montrerResume();
    });
    // Les cartes dessous avancent d'un cran.
    animations.slice(suivante).forEach((a, k) => ressort(a.profondeur, k, 90, 11).start());
    if (suivante < pile.length) {
      if (arriveCachee(pile[suivante].rarete, raretes)) {
        eclat.stopAnimation();
        anime(eclat, 0, 200).start();
      } else {
        annoncer(pile[suivante]);
        allumer(pile[suivante]);
      }
    }
  };

  const montrerResume = () => {
    const valeurs = pile.map(() => new Animated.Value(0));
    setApparitions(valeurs);
    setPhase('resume');
    Animated.stagger(
      90,
      valeurs.map((v) => ressort(v, 1, 60, 7)),
    ).start();
  };

  const gesteCarte = {
    ...reponse,
    onResponderGrant: (e: GestureResponderEvent) => {
      poser(e);
      ressort(prise, 1, 120, 8).start();
    },
    onResponderMove: (e: GestureResponderEvent) => {
      if (!animDessus) return;
      const { dx, dy } = bouger(e);
      // Une carte cachée résiste : il faut d'abord la retourner.
      const f = cachee ? 0.22 : 1;
      animDessus.glisse.setValue({ x: dx * f, y: dy * f });
    },
    onResponderRelease: () => {
      if (!animDessus) return;
      const { dx, dy } = ecart();
      const { vx, vy } = elan();
      const loin = Math.hypot(dx, dy) > 90 || Math.hypot(vx, vy) > 0.6;
      const toucher = Math.abs(dx) < 6 && Math.abs(dy) < 6;
      const revenir = () => {
        Animated.spring(animDessus.glisse, {
          toValue: { x: 0, y: 0 },
          tension: 80,
          friction: 7,
          useNativeDriver: NATIF,
        }).start();
        ressort(prise, 0).start();
      };
      if (cachee) {
        revenir();
        if (loin || toucher) retourner();
        return;
      }
      if (toucher || loin) lancer(dx, dy, vx, vy);
      else revenir();
    },
  };

  const couleur = dessus ? couleurDe(dessus.rarete) : couleurs.violetVif;
  const brille = dessus ? dessus.rarete !== raretes[0] && !cachee : false;
  const rare = dessus ? arriveCachee(dessus.rarete, raretes) : false;
  const hauteurCarte = largeurCarte * FORMAT_CARTE;
  const ligne = largeurPaquet * FORMAT_PAQUET * LIGNE_OUVERTURE;

  // Cartes dessinées, du fond vers le dessus : quelques cartes dessous, celle du dessus, puis celles en vol.
  const dessinees = [
    ...pile
      .map((_, i) => i)
      .filter((i) => i >= indice && i <= indice + DESSOUS)
      .reverse(),
    ...envol,
  ];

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
                opacity: eclat.interpolate({ inputRange: [0, 1], outputRange: [0.25, brille || rare ? 1 : 0.25] }),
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
                {dessinees.map((i) => {
                  const a = animations[i];
                  const c = pile[i];
                  if (!a || !c) return null;
                  const estDessus = i === indice;
                  return (
                    <CarteDePile
                      key={i}
                      carte={c}
                      anim={a}
                      largeur={largeurCarte}
                      couleur={couleurDe(c.rarete)}
                      cachee={arriveCachee(c.rarete, raretes) && !retournees.includes(i)}
                      brille={estDessus && brille}
                      prise={estDessus ? prise : null}
                      aura={aura}
                      eclat={eclat}
                      W={W}
                      geste={estDessus && phase === 'pile' ? gesteCarte : undefined}
                    />
                  );
                })}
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
                    { translateY: flotte.interpolate({ inputRange: [0, 1], outputRange: [3, -5] }) },
                    { translateY: chute.interpolate({ inputRange: [0, 1], outputRange: [0, H * 0.85] }) },
                    { rotate: chute.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-10deg'] }) },
                    { rotate: flotte.interpolate({ inputRange: [0, 1], outputRange: ['-0.6deg', '0.6deg'] }) },
                  ],
                },
              ]}
            >
              <View {...gesteSachet} style={styles.sansSelection}>
                <Paquet largeur={largeurPaquet} dechirure={dechirure} />
                {/* Trait de découpe qui suit le doigt (le fil JavaScript le dessine, son calque s'efface avec la bande) */}
                <Animated.View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    { opacity: dechirure.interpolate({ inputRange: [0, 0.2, 0.45], outputRange: [1, 1, 0], extrapolate: 'clamp' }) },
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.trait,
                      {
                        top: ligne - 2,
                        left: Animated.multiply(debut, largeurPaquet),
                        width: Animated.multiply(Animated.subtract(fin, debut), largeurPaquet),
                      },
                    ]}
                  />
                </Animated.View>
                <Animated.View
                  pointerEvents="none"
                  style={[styles.flash, { top: ligne - 30, width: largeurPaquet, opacity: flash }]}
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
                          { scale: guide.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [1.4, 1, 1, 0.8] }) },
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
          apparitions={apparitions}
          encore={encore}
          onEncore={preparer}
          onFermer={onFermer}
        />
      )}

      {/* Indications du bas */}
      {phase !== 'resume' ? (
        <View style={styles.bas}>
          {phase === 'pile' && dessus && rare && !cachee ? (
            <Animated.Text
              style={[
                styles.rarete,
                {
                  color: couleur,
                  opacity: eclat,
                  transform: [{ scale: eclat.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }],
                },
              ]}
            >
              ✦ {dessus.rarete.toUpperCase()} ✦
            </Animated.Text>
          ) : null}
          <Text style={styles.consigne}>
            {phase === 'dechirer'
              ? 'Glisse le doigt le long de la ligne pour ouvrir le sachet'
              : phase === 'pile' && dessus
                ? cachee
                  ? 'Touche la carte pour la retourner'
                  : 'Glisse la carte pour voir la suivante'
                : ' '}
          </Text>
          {phase === 'pile' && dessus ? (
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

function CarteDePile({
  carte,
  anim,
  largeur,
  couleur,
  cachee,
  brille,
  prise,
  aura,
  eclat,
  W,
  geste,
}: {
  carte: CarteOuverte;
  anim: Animations;
  largeur: number;
  couleur: string;
  cachee: boolean;
  brille: boolean;
  prise: Animated.Value | null;
  aura: Animated.Value;
  eclat: Animated.Value;
  W: number;
  geste?: object;
}) {
  const infos = infosCarte(carte.carte.id);
  const hauteur = largeur * FORMAT_CARTE;
  const { glisse, face, profondeur } = anim;
  const rayon = largeur * 0.08;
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
            // Plus bas dans la pile, la carte est un peu plus petite et dépasse en dessous.
            { translateY: profondeur.interpolate({ inputRange: [0, 3], outputRange: [0, 24] }) },
            { scale: profondeur.interpolate({ inputRange: [0, 3], outputRange: [1, 0.9] }) },
            { scale: prise ? prise.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] }) : 1 },
            { rotate: glisse.x.interpolate({ inputRange: [-W, 0, W], outputRange: ['-22deg', '0deg', '22deg'] }) },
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
              borderRadius: rayon,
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
              borderRadius: rayon,
              backgroundColor: couleur,
              boxShadow: `0px 0px 50px 18px ${couleur}`,
              opacity: eclat.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }),
            },
          ]}
        />
      ) : null}
      {/* Retournement en 3D : le dos tourne jusqu'à la tranche, puis la face finit le tour. */}
      <Animated.View
        style={{
          width: largeur,
          height: hauteur,
          transform: [
            { perspective: 1000 },
            { scale: face.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.1, 1] }) },
          ],
        }}
      >
        <Animated.View
          style={[
            styles.absoluCoin,
            styles.dosCache,
            {
              opacity: face.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [1, 1, 0, 0] }),
              transform: [{ perspective: 1000 }, { rotateY: face.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }],
            },
          ]}
        >
          <DosDeCarte largeur={largeur} />
        </Animated.View>
        <Animated.View
          style={[
            styles.absoluCoin,
            styles.dosCache,
            {
              opacity: face.interpolate({ inputRange: [0, 0.499, 0.5, 1], outputRange: [0, 0, 1, 1] }),
              transform: [{ perspective: 1000 }, { rotateY: face.interpolate({ inputRange: [0, 1], outputRange: ['-180deg', '0deg'] }) }],
            },
          ]}
        >
          {infos ? <CarteVisuelle carte={infos} rarete={carte.rarete} largeur={largeur} /> : <DosDeCarte largeur={largeur} />}
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

function Resume({
  pile,
  largeur,
  apparitions,
  encore,
  onEncore,
  onFermer,
}: {
  pile: CarteOuverte[];
  largeur: number;
  apparitions: Animated.Value[];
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
              const v = apparitions[i];
              return (
                <Animated.View
                  key={i}
                  style={
                    v
                      ? {
                          opacity: v.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
                          transform: [
                            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) },
                            { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
                          ],
                        }
                      : null
                  }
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
  dosCache: {
    backfaceVisibility: 'hidden',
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
