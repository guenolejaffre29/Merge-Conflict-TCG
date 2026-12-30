import { LinearGradient } from 'expo-linear-gradient';
import { memo, type ReactNode, useEffect, useRef, useState } from 'react';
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
  actionDePile,
  arriveCachee,
  avancerDecoupe,
  cranDeDecoupe,
  Decoupe,
  decoupeFinie,
  dureeDeLancer,
  dureeDeTremblement,
  ordreDeRevelation,
  revelationGrandiose,
  secousses,
} from '../../boosters/ouverture';
import { retourDeCarte } from '../../sons/retours';
import { jouerSon, prechargerSons, vibrer } from '../../sons/sons';
import { couleurs, styleRarete } from '../../theme/theme';
import { CarteVisuelle, DosDeCarte, FORMAT_CARTE } from '../carte/CarteVisuelle';
import { Rayons } from '../carte/dessins';
import { VoileNoel, VoileValentin } from '../../saisons/decors';
import {
  DUREE_FLASH,
  DUREE_ONDE,
  DUREE_POUSSIERE,
  EtapeGloire,
  FlashCreateur,
  GloireDerriere,
  GloireDevant,
  TitreCreateur,
  ValeursGloire,
} from './GloireCreateur';
import { useCarteEnGrand } from '../carte/contexteCarteEnGrand';
import { infosCarte } from '../carte/infosCarte';
import { FORMAT_PAQUET, LIGNE_OUVERTURE, Paquet } from '../carte/Paquet';
import { boucleVaEtVient } from '../boucles';
import { Tournant } from '../Tournant';
import { Bouton } from '../ui';
import { Recapitulatif } from './RecapitulatifLot';

export type CarteOuverte = { carte: { id: string }; rarete: string; nouvelle: boolean };
// Un booster ouvert ; `godPack` : c'était un god pack (annoncé en haut de l'écran).
export type BoosterOuvert = { cartes: CarteOuverte[]; godPack: boolean };

// À monter seulement pendant une ouverture : chaque montage repart d'un sachet fermé.
type Props = {
  // Raretés de data/boosters.json, de la plus commune à la plus rare.
  raretes: string[];
  // Nombre de boosters ouverts ensemble : 1, ou BOOSTERS_PAR_LOT avec « Ouvrir 5 » de l'accueil.
  nombre?: number;
  // Ouvre vraiment les boosters (compteur, collection, quêtes, succès), `nombre` à la fois ;
  // null s'il n'y en a plus assez.
  tirer: () => BoosterOuvert[] | null;
  // Encore assez de boosters pour recommencer après ceux-ci ?
  encore: boolean;
  onFermer: () => void;
};

// Déroulé, en plein écran :
// 1. « dechirer » : le sachet flotte au centre, on le découpe en glissant le doigt le long de la ligne du haut
//    (la bande se soulève à mesure), en le touchant ou avec le bouton « Ouvrir le booster » ;
// 2. « sortie » : la bande s'arrache, la pile de cartes glisse hors du sachet pendant qu'il tombe ;
// 3. « pile » : on lance les cartes une à une d'un glissement (elles gardent l'élan du doigt), d'un toucher
//    ou avec le bouton du bas ;
//    la suivante est déjà visible dessous et remonte en place. À partir de Full Art, la carte arrive face cachée
//    et se retourne en 3D avec un éclat ; à partir de Secrète, elle tremble d'abord de plus en plus fort ;
// 4. « resume » : les cartes obtenues, 3 en haut et 2 en bas, avec « Nouvelle » sur les nouvelles.
// Plusieurs boosters à la fois (« Ouvrir 5 », GornSoup, 2026-12-16, déroulé de la vidéo de Pokémon TCG
// Pocket qu'il a donnée en modèle, avec nos visuels) : éclair blanc, la tour de sachets arrive en biais
// du haut à gauche, déployée, puis se redresse face à nous ; une seule découpe ; le haut de chaque sachet
// s'envole puis le sachet tombe, l'un après l'autre ; écran vide, puis les cartes du premier booster
// montent du bas de l'écran. On les lance une à une ; après la dernière d'un booster, celles du suivant
// montent à leur tour. Pastille « Booster n° X » en haut à gauche, « NOUVELLE » sur les nouvelles cartes.
// Puis le récapitulatif du lot (RecapitulatifLot.tsx), une ligne par booster.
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

// Secousse de tout l'écran à l'explosion d'une carte Créateur (de fort à rien, d'où le retournement).
const SECOUSSE_X = (() => {
  const { entree, sortie } = secousses(16, 14);
  return { entree, sortie: sortie.slice().reverse() };
})();
const SECOUSSE_Y = (() => {
  const { entree, sortie } = secousses(13, 9);
  return { entree, sortie: sortie.slice().reverse() };
})();

const couleurDe = (rarete: string) => (styleRarete(rarete).or ? couleurs.orClair : '#D9A8F5');

// Chaque carte de la pile a ses propres valeurs animées : celle qu'on lance garde les siennes
// (position, carte soulevée, lueur) jusqu'à sortir de l'écran pendant que la suivante prend la place.
type Animations = {
  glisse: Animated.ValueXY;
  face: Animated.Value;
  profondeur: Animated.Value;
  prise: Animated.Value;
  lueur: Animated.Value;
  // Tremblement d'une carte secrète avant son retournement, de 0 à 1 (0 : immobile).
  tremble: Animated.Value;
};

// Web : le navigateur ne doit ni faire défiler la page ni lancer un geste à lui (retour, rafraîchir)
// pendant qu'on glisse sur le sachet ou une carte, sinon il interrompt le geste en cours.
const SANS_GESTE_NAVIGATEUR = Platform.OS === 'web' ? ({ touchAction: 'none' } as object) : null;

// Sur le web, garde une vue dans son propre calque (sans effet sur téléphone natif).
const CALQUE_A_PART = (Platform.OS === 'web' ? { willChange: 'transform' } : {}) as object;

// Nombre de cartes dessinées sous celle du dessus (les autres sont cachées dessous).
const DESSOUS = 2;

// Temps pendant lequel le récapitulatif ignore les touchers, après la dernière carte (ms).
const DELAI_RESUME = 700;

// Plusieurs boosters : les sachets sont les uns derrière les autres, en tour ; chacun dépasse de celui
// de devant, vers le haut, de cette part de sa hauteur (on voit le haut de chaque sachet).
const PAS_DE_PILE = 0.1;
// Ouverture de plusieurs boosters : délai entre deux sachets dont le haut s'envole puis qui tombent (ms).
const PAS_CASCADE = 200;

export function OuvertureBooster({ raretes, nombre = 1, tirer, encore, onFermer }: Props) {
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
  // Boosters ouverts, et pour chaque carte de la pile, le booster d'où elle vient.
  const [ouverts, setOuverts] = useState<BoosterOuvert[]>([]);
  const [boosterDe, setBoosterDe] = useState<number[]>([]);

  // Place laissée en bas pour la consigne et le bouton.
  const largeurPaquet = Math.min(280, W * 0.7, (H - 320) / (FORMAT_PAQUET * (1 + PAS_DE_PILE * (nombre - 1))));
  // Décalage d'un sachet à l'autre dans la pile de sachets.
  const pasSachets = largeurPaquet * FORMAT_PAQUET * PAS_DE_PILE;
  const largeurCarte = Math.min(300, W * 0.76, (H - 300) / FORMAT_CARTE);
  const largeurResume = Math.min(130, (Math.min(W, 520) - 32 - 2 * 10) / 3);
  const gauchePaquet = (W - largeurPaquet) / 2;

  // Découpe : bornes du trait lumineux (0 à 1 de la largeur du sachet), animées sur le fil JavaScript.
  const [debut] = useState(() => new Animated.Value(0));
  const [fin] = useState(() => new Animated.Value(0));
  const [flash] = useState(() => new Animated.Value(0));
  const [flotte] = useState(() => new Animated.Value(0));
  const [dechirure] = useState(() => new Animated.Value(0));
  const [chute] = useState(() => new Animated.Value(0));
  // Plusieurs boosters : déchirure et chute de chaque sachet de derrière (indice k - 1 pour le k-ième),
  // en cascade après celui de devant, pour que la pile ne parte pas d'un bloc.
  const [dechiruresDerriere] = useState(() => Array.from({ length: Math.max(0, nombre - 1) }, () => new Animated.Value(0)));
  const [chutesDerriere] = useState(() => Array.from({ length: Math.max(0, nombre - 1) }, () => new Animated.Value(0)));
  // Plusieurs boosters : arrivée de la tour de sachets (0 → 1) et éclair blanc du début.
  const [arrivee] = useState(() => new Animated.Value(nombre > 1 ? 0 : 1));
  const [blanc] = useState(() => new Animated.Value(nombre > 1 ? 1 : 0));
  // Plusieurs boosters : montée des cartes de chaque booster depuis le bas de l'écran (0 : en bas, 1 : en place).
  const [entrees] = useState(() => Array.from({ length: nombre }, () => new Animated.Value(nombre > 1 ? 0 : 1)));
  // 2 : pile dans le sachet, 1 : sortie par le haut, 0 : au centre.
  const [montee] = useState(() => new Animated.Value(nombre > 1 ? 0 : 2));
  // 0 → 1 : le sachet gonfle au moment où il s'ouvre, assez pour cacher les cartes à leur vraie taille.
  const [gonfle] = useState(() => new Animated.Value(0));
  // Éclat des cartes brillantes (rayons, nom de la rareté), aura des cartes cachées, rayons, gerbe d'étincelles.
  const [eclat] = useState(() => new Animated.Value(0));
  const [gerbe] = useState(() => new Animated.Value(0));
  const [couleurGerbe, setCouleurGerbe] = useState<string>(couleurs.orClair);
  const [aura] = useState(() => new Animated.Value(0));
  // Révélation d'une carte Créateur (GloireCreateur.tsx) : montée seulement quand il y en a une.
  const [gloire] = useState<ValeursGloire>(() => ({
    voile: new Animated.Value(0),
    aspiration: new Animated.Value(0),
    flash: new Animated.Value(0),
    onde: new Animated.Value(0),
    gloire: new Animated.Value(0),
    poussiere: new Animated.Value(0),
  }));
  // Étape de la révélation (null : pas de carte Créateur à l'écran) et durée de l'aspiration.
  const [etapeGloire, setEtapeGloire] = useState<EtapeGloire | null>(null);
  const [dureeAspiration, setDureeAspiration] = useState(0);
  const gloireActive = etapeGloire !== null;
  const [secousse] = useState(() => new Animated.Value(0));
  const [hauteurMilieu, setHauteurMilieu] = useState(0);
  // Animations de la révélation en cours (arrêtées d'un coup si la carte part ou si on passe),
  // et numéro de la révélation : une extinction en retard ne coupe pas la révélation suivante
  // (god pack avec plusieurs cartes Créateur à la suite).
  const animsGloire = useRef<Animated.CompositeAnimation[]>([]);
  const numeroGloire = useRef(0);
  const gloireAllumee = useRef(false);
  const lancerGloire = (a: Animated.CompositeAnimation) => {
    animsGloire.current.push(a);
    a.start();
  };
  const arreterGloire = () => {
    animsGloire.current.forEach((a) => a.stop());
    animsGloire.current = [];
  };
  // Lus par les gestes, changés sans redessiner l'écran : découpe en cours, animation en cours, doigt.
  const decoupe = useRef<Decoupe | null>(null);
  const occupe = useRef(false);
  // Le sachet est découpé (le booster est tiré une seule fois) ; le récapitulatif est affiché.
  const coupe = useRef(false);
  const resumeMontre = useRef(false);
  const cran = useRef(0);
  const doigt = useRef({ x0: 0, y0: 0, x: 0, y: 0, t: 0, vx: 0, vy: 0 });
  // Minuteurs en attente, arrêtés si on ferme ou si on recommence.
  const minuteurs = useRef<ReturnType<typeof setTimeout>[]>([]);
  const plusTard = (f: () => void, delai: number) => {
    minuteurs.current.push(setTimeout(f, delai));
  };
  const arreterMinuteurs = () => {
    minuteurs.current.forEach(clearTimeout);
    minuteurs.current = [];
  };
  useEffect(
    () => () => {
      arreterMinuteurs();
      arreterGloire();
    },
    [],
  );
  // Sons de l'ouverture prêts avant la découpe (sinon le premier arrivait en retard).
  useEffect(() => {
    prechargerSons(['dechirure', 'retourne', 'rare', 'tres-rare', 'secrete']);
  }, []);

  // Remise à zéro à chaque nouveau sachet.
  const preparer = () => {
    setPhase('dechirer');
    setPile([]);
    setAnimations([]);
    setIndice(0);
    setEnvol([]);
    setRetournees([]);
    setOuverts([]);
    setBoosterDe([]);
    decoupe.current = null;
    occupe.current = false;
    coupe.current = false;
    resumeMontre.current = false;
    cran.current = 0;
    arreterMinuteurs();
    arreterGloire();
    gloireAllumee.current = false;
    setEtapeGloire(null);
    [debut, fin, flash, dechirure, chute, eclat, gerbe, gonfle, ...dechiruresDerriere, ...chutesDerriere].forEach((v) =>
      v.setValue(0),
    );
    montee.setValue(nombre > 1 ? 0 : 2);
    entrees.forEach((v) => v.setValue(nombre > 1 ? 0 : 1));
    faireArriver();
  };

  // Plusieurs boosters : éclair blanc, puis la tour de sachets arrive en biais et se redresse.
  const faireArriver = () => {
    if (nombre === 1) return;
    occupe.current = true;
    arrivee.setValue(0);
    blanc.setValue(1);
    Animated.parallel([
      apres(150, anime(blanc, 0, 650, Easing.out(Easing.quad))),
      apres(250, anime(arrivee, 1, 1100, Easing.out(Easing.cubic))),
    ]).start(() => {
      if (!coupe.current) occupe.current = false;
    });
  };
  // Au montage : le premier lot arrive.
  const arriveeLancee = useRef(false);
  useEffect(() => {
    if (arriveeLancee.current) return;
    arriveeLancee.current = true;
    faireArriver();
  });

  // Plusieurs boosters : les cartes d'un booster montent du bas de l'écran, puis la première s'annonce.
  const faireMonter = (n: number, ensuite?: () => void) => {
    occupe.current = true;
    plusTard(() => {
      anime(entrees[n], 1, 560, Easing.out(Easing.cubic)).start(() => {
        occupe.current = false;
        ensuite?.();
      });
    }, 260);
  };

  // Animations en boucle : le sachet qui flotte, l'aura des cartes cachées
  // (les rayons tournent dans `Tournant`). Sur le web, les va-et-vient avancent à 30 images par
  // seconde (src/components/boucles.ts) : moins de travail pendant l'ouverture.
  useEffect(() => {
    const vague = (v: Animated.Value, duree: number) =>
      Platform.OS === 'web'
        ? boucleVaEtVient(v, duree)
        : Animated.loop(
            Animated.sequence([anime(v, 1, duree, Easing.inOut(Easing.sin)), anime(v, 0, duree, Easing.inOut(Easing.sin))]),
          );
    const boucles = [
      vague(flotte, 1800),
      vague(aura, 900),
    ];
    boucles.forEach((b) => b.start());
    return () => boucles.forEach((b) => b.stop());
  }, [flotte, aura]);

  // Son et vibration quand une carte se montre face visible.
  const annoncer = (carte: CarteOuverte | undefined) => {
    if (!carte) return;
    const { son, vibration } = retourDeCarte(carte.rarete, raretes);
    jouerSon(son);
    vibrer(vibration);
  };

  // Une carte du dessus face visible et brillante allume l'éclat derrière elle et sa propre lueur ;
  // une carte rare (retournée) lance en plus une gerbe d'étincelles.
  const allumer = (carte: CarteOuverte | undefined, anim: Animations | undefined) => {
    eclat.stopAnimation();
    eclat.setValue(0);
    if (!carte || carte.rarete === raretes[0]) return;
    anime(eclat, 1, 600).start();
    if (anim) anime(anim.lueur, 1, 500).start();
    if (arriveCachee(carte.rarete, raretes)) {
      setCouleurGerbe(couleurDe(carte.rarete));
      gerbe.stopAnimation();
      gerbe.setValue(0);
      anime(gerbe, 1, 900, Easing.out(Easing.cubic)).start();
    }
  };

  // La découpe est faite : on ouvre vraiment le booster, puis le sachet laisse sortir les cartes.
  const couper = () => {
    if (coupe.current) return;
    coupe.current = true;
    occupe.current = true;
    const ouvert = tirer();
    if (!ouvert) {
      occupe.current = false;
      onFermer();
      return;
    }
    setOuverts(ouvert);
    // Booster après booster, chacun de sa carte la plus commune à la plus rare.
    const ordre = ouvert.flatMap((b) => ordreDeRevelation(b.cartes, raretes));
    setBoosterDe(ouvert.flatMap((b, n) => b.cartes.map(() => n)));
    const anims = ordre.map((c, i) => ({
      glisse: new Animated.ValueXY({ x: 0, y: 0 }),
      face: new Animated.Value(arriveCachee(c.rarete, raretes) ? 0 : 1),
      profondeur: new Animated.Value(i),
      prise: new Animated.Value(0),
      lueur: new Animated.Value(0),
      tremble: new Animated.Value(0),
    }));
    setPile(ordre);
    setAnimations(anims);
    setIndice(0);
    setPhase('sortie');
    jouerSon('dechirure');
    vibrer('moyenne');
    debut.stopAnimation();
    fin.stopAnimation();
    debut.setValue(0);
    fin.setValue(1);
    const premiereCarte = () => {
      if (!arriveCachee(ordre[0]?.rarete ?? '', raretes)) {
        annoncer(ordre[0]);
        allumer(ordre[0], anims[0]);
      }
    };
    if (nombre > 1) {
      // Plusieurs boosters, l'un après l'autre en partant de celui de devant : le haut du sachet
      // s'envole, puis le sachet tombe tout droit. Chaque animation est lancée à part : elle va
      // jusqu'au bout même si une autre est interrompue.
      Animated.sequence([anime(flash, 1, 90, Easing.linear), anime(flash, 0, 380)]).start();
      const sachets = [{ dechire: dechirure, tombe: chute }, ...dechiruresDerriere.map((d, j) => ({ dechire: d, tombe: chutesDerriere[j] }))];
      sachets.forEach(({ dechire, tombe }, k) => {
        apres(PAS_CASCADE * k, anime(dechire, 1, 560, Easing.out(Easing.quad))).start();
        const dernier = k === sachets.length - 1;
        apres(PAS_CASCADE * k + 260, anime(tombe, 1, 460, Easing.in(Easing.quad))).start(
          dernier
            ? () => {
                // Écran vide un instant, puis les cartes du premier booster montent du bas.
                setPhase('pile');
                faireMonter(0, premiereCarte);
              }
            : undefined,
        );
        if (k > 0) plusTard(() => vibrer('legere'), PAS_CASCADE * k);
      });
      return;
    }
    // Tout se chevauche : la bande s'arrache, les cartes glissent hors du sachet, le sachet tombe
    // et la pile vient se poser au centre avec un léger rebond.
    Animated.parallel([
      Animated.sequence([anime(flash, 1, 90, Easing.linear), anime(flash, 0, 380)]),
      ressort(dechirure, 1, 40, 8),
      anime(gonfle, 1, 140, Easing.out(Easing.quad)),
      apres(160, anime(montee, 1, 420, Easing.out(Easing.quad))),
      apres(380, anime(chute, 1, 440, Easing.in(Easing.quad))),
      // La pile ne grandit qu'une fois le sachet parti, pour ne pas déborder sur ses côtés.
      apres(680, ressort(montee, 0, 55, 8)),
    ]).start();
    // On peut prendre la première carte dès que le sachet est parti, sans attendre la fin du rebond.
    plusTard(() => {
      occupe.current = false;
      setPhase('pile');
    }, 840);
    // Le premier son de carte part quand la pile se pose.
    plusTard(premiereCarte, 800);
  };

  // Un simple toucher sur le sachet, ou le bouton, le découpe tout seul d'un bord à l'autre.
  const decoupeAutomatique = () => {
    if (occupe.current || coupe.current) return;
    occupe.current = true;
    decoupe.current = null;
    debut.setValue(0);
    fin.setValue(0);
    vibrer('legere');
    Animated.parallel([
      Animated.timing(fin, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      anime(dechirure, 0.08, 420),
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
    // La bande se soulève un peu à mesure qu'on découpe, et le téléphone cliquette à chaque cran.
    dechirure.setValue((decoupe.current.fin - decoupe.current.debut) * 0.08);
    const c = cranDeDecoupe(decoupe.current);
    if (c > cran.current) vibrer('selection');
    cran.current = c;
  };

  // Doigt levé (ou geste repris par le système) sans découpe finie.
  const lacherSachet = () => {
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
    cran.current = 0;
    Animated.parallel([
      Animated.timing(debut, { toValue: milieu, duration: 220, useNativeDriver: false }),
      Animated.timing(fin, { toValue: milieu, duration: 220, useNativeDriver: false }),
      ressort(dechirure, 0),
    ]).start();
  };

  const gesteSachet = {
    ...reponse,
    onResponderGrant: (e: GestureResponderEvent) => {
      poser(e);
      decoupe.current = null;
      cran.current = 0;
      suivreDecoupe(e.nativeEvent.pageX);
    },
    onResponderMove: (e: GestureResponderEvent) => {
      if (occupe.current) return;
      bouger(e);
      suivreDecoupe(e.nativeEvent.pageX);
      if (decoupeFinie(decoupe.current)) couper();
    },
    onResponderRelease: lacherSachet,
    onResponderTerminate: lacherSachet,
  };

  const dessus = pile[indice];
  const animDessus = animations[indice];
  const cachee = dessus ? arriveCachee(dessus.rarete, raretes) && !retournees.includes(indice) : false;

  // Carte Créateur, avant le retournement : l'écran s'assombrit, anneaux et grains de lumière
  // sont aspirés vers la carte pendant qu'elle tremble, un son monte.
  const aspirer = (duree: number) => {
    arreterGloire();
    numeroGloire.current += 1;
    gloireAllumee.current = true;
    setDureeAspiration(duree);
    setEtapeGloire('aspiration');
    jouerSon('createur-montee');
    Object.values(gloire).forEach((v) => v.setValue(0));
    secousse.setValue(0);
    lancerGloire(anime(gloire.voile, 0.9, duree * 0.8, Easing.inOut(Easing.quad)));
    // Anneaux et grains : valeur animée sur téléphone seulement (animations CSS sur le web).
    if (NATIF) {
      lancerGloire(Animated.timing(gloire.aspiration, { toValue: 1, duration: duree, easing: Easing.in(Easing.quad), useNativeDriver: true }));
    }
  };

  // Carte Créateur, au retournement : éclair blanc, onde de choc, l'écran tremble, puis la couronne
  // de rayons, le titre et la poussière d'or restent tant que la carte est sur la pile.
  const exploser = () => {
    arreterGloire();
    const numero = numeroGloire.current;
    gloireAllumee.current = true;
    setEtapeGloire('eclat');
    gloire.aspiration.setValue(0);
    secousse.setValue(0);
    lancerGloire(Animated.timing(secousse, { toValue: 1, duration: 650, easing: Easing.linear, useNativeDriver: NATIF }));
    lancerGloire(anime(gloire.voile, 0.72, 900));
    lancerGloire(apres(180, ressort(gloire.gloire, 1, 40, 7)));
    // Éclair, onde et poussière : valeurs animées sur téléphone seulement (CSS sur le web).
    if (NATIF) {
      gloire.flash.setValue(0);
      gloire.onde.setValue(0);
      gloire.poussiere.setValue(0);
      lancerGloire(
        Animated.sequence([
          anime(gloire.flash, 1, DUREE_FLASH.montee, Easing.linear),
          anime(gloire.flash, 0, DUREE_FLASH.descente, Easing.out(Easing.quad)),
        ]),
      );
      lancerGloire(anime(gloire.onde, 1, DUREE_ONDE, Easing.out(Easing.cubic)));
      lancerGloire(
        Animated.loop(Animated.timing(gloire.poussiere, { toValue: 1, duration: DUREE_POUSSIERE, easing: Easing.linear, useNativeDriver: true })),
      );
    }
    // L'éclair et l'onde finis, on les démonte.
    plusTard(() => {
      if (numeroGloire.current === numero && gloireAllumee.current) setEtapeGloire('gloire');
    }, DUREE_ONDE + 50);
    // Deuxième gerbe d'étincelles, plus large, un peu après la première.
    plusTard(() => {
      gerbe.stopAnimation();
      gerbe.setValue(0);
      anime(gerbe, 1, 1300, Easing.out(Easing.cubic)).start();
    }, 650);
    [0, 140, 320].forEach((t) => plusTard(() => vibrer('forte'), t));
  };

  // La carte Créateur quitte la pile : tout s'éteint.
  const eteindreGloire = () => {
    if (!gloireAllumee.current) return;
    gloireAllumee.current = false;
    const numero = numeroGloire.current;
    arreterGloire();
    secousse.setValue(0);
    gloire.flash.setValue(0);
    lancerGloire(
      Animated.parallel([anime(gloire.gloire, 0, 350), anime(gloire.voile, 0, 450)]),
    );
    // Démontée à la fin du fondu, sauf si une autre carte Créateur a pris la suite entre-temps.
    plusTard(() => {
      if (numeroGloire.current === numero && !gloireAllumee.current) setEtapeGloire(null);
    }, 460);
  };

  // Retourne en 3D la carte cachée du dessus, avec l'éclat de sa rareté.
  // Une carte secrète (ou plus rare) tremble d'abord de plus en plus fort, pour le suspense.
  const retourner = () => {
    if (!animDessus || occupe.current) return;
    occupe.current = true;
    const i = indice;
    const anim = animDessus;
    const suspense = dureeDeTremblement(pile[i].rarete, raretes);
    const grandiose = revelationGrandiose(pile[i].rarete, raretes);
    const retournerVraiment = () => {
      vibrer(grandiose ? 'forte' : 'legere');
      if (grandiose) exploser();
      plusTard(() => {
        annoncer(pile[i]);
        allumer(pile[i], anim);
      }, 220);
      ressort(anim.face, 1, 45, 8).start(() => {
        occupe.current = false;
      });
      setRetournees((r) => [...r, i]);
    };
    if (suspense === 0) {
      retournerVraiment();
      return;
    }
    if (grandiose) aspirer(suspense);
    // Petits coups au doigt de plus en plus rapprochés pendant le tremblement (téléphone).
    [0, 0.35, 0.6, 0.78, 0.9].forEach((t) => plusTard(() => vibrer(t < 0.7 ? 'legere' : 'moyenne'), suspense * t));
    anim.tremble.setValue(0);
    Animated.timing(anim.tremble, {
      toValue: 1,
      duration: suspense,
      easing: Easing.linear,
      useNativeDriver: NATIF,
    }).start(({ finished }) => {
      anim.tremble.setValue(0);
      // « Passer » pendant le tremblement : le récapitulatif est là, plus rien à révéler.
      if (finished && !resumeMontre.current) retournerVraiment();
      else occupe.current = false;
    });
  };

  // Lance la carte du dessus en gardant l'élan du doigt ; la suivante remonte aussitôt en place.
  const lancer = (dx: number, dy: number, vx: number, vy: number) => {
    if (!animDessus) return;
    const vitesse = Math.hypot(vx, vy);
    // Direction : l'élan s'il y en a, sinon le déplacement, sinon vers la gauche en remontant un peu
    // (toucher ou bouton).
    let ux = dx;
    let uy = dy;
    if (vitesse > 0.25) {
      ux = vx;
      uy = vy;
    } else if (Math.hypot(dx, dy) < 6) {
      // Plusieurs boosters : tout droit vers la gauche, comme dans Pokémon TCG Pocket.
      ux = -1;
      uy = nombre > 1 ? 0 : -0.25;
    }
    const n = Math.hypot(ux, uy) || 1;
    // Juste assez loin pour sortir de l'écran : la carte reste visible pendant tout son vol.
    const distance = Math.hypot(W, H) * 0.55 + largeurCarte * FORMAT_CARTE * 0.6;
    const duree = dureeDeLancer(distance, vitesse);
    const anim = animDessus;
    const i = indice;
    const suivante = i + 1;
    setEnvol((e) => [...e, i]);
    setIndice(suivante);
    eteindreGloire();
    vibrer('legere');
    ressort(anim.prise, 0).start();
    Animated.parallel([
      Animated.timing(anim.glisse, {
        toValue: { x: dx + (ux / n) * distance, y: dy + (uy / n) * distance },
        duration: duree,
        // Lancée du doigt : part avec son élan puis ralentit à peine (pas d'arrêt net au bord de l'écran).
        // Toucher ou bouton : la carte démarre en douceur et glisse hors de l'écran.
        easing: vitesse > 0.25 ? Easing.out(Easing.sin) : Easing.bezier(0.4, 0, 0.7, 1),
        useNativeDriver: NATIF,
      }),
      apres(duree * 0.4, anime(anim.lueur, 0, duree * 0.6)),
    ]).start(() => {
      setEnvol((e) => e.filter((j) => j !== i));
      if (suivante >= pile.length) montrerResume();
    });
    // Les cartes dessous avancent d'un cran.
    animations.slice(suivante).forEach((a, k) => ressort(a.profondeur, k, 90, 11).start());
    // Dernière carte d'un booster : les cartes du booster suivant montent du bas de l'écran.
    if (suivante < pile.length && boosterDe[suivante] !== boosterDe[i]) {
      eclat.stopAnimation();
      anime(eclat, 0, 200).start();
      faireMonter(boosterDe[suivante], () => {
        if (!arriveCachee(pile[suivante].rarete, raretes)) {
          annoncer(pile[suivante]);
          allumer(pile[suivante], animations[suivante]);
        }
      });
    } else if (suivante < pile.length) {
      if (arriveCachee(pile[suivante].rarete, raretes)) {
        eclat.stopAnimation();
        anime(eclat, 0, 200).start();
      } else {
        annoncer(pile[suivante]);
        allumer(pile[suivante], animations[suivante]);
      }
    }
  };

  const montrerResume = () => {
    if (resumeMontre.current) return;
    resumeMontre.current = true;
    arreterMinuteurs();
    eteindreGloire();
    occupe.current = false;
    const valeurs = pile.map(() => new Animated.Value(0));
    setApparitions(valeurs);
    setPhase('resume');
    Animated.stagger(
      90,
      valeurs.map((v) => ressort(v, 1, 60, 7)),
    ).start();
  };

  // Doigt levé sur la carte du dessus (ou geste repris par le système).
  const lacherCarte = () => {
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
      ressort(animDessus.prise, 0).start();
    };
    if (cachee) {
      revenir();
      if (loin || toucher) retourner();
      return;
    }
    if (toucher || loin) lancer(dx, dy, vx, vy);
    else revenir();
  };

  // Bouton du bas : même effet qu'un toucher sur la carte.
  const action = dessus ? actionDePile(indice, pile.length, cachee) : null;
  const appuyer = () => {
    if (!dessus || occupe.current) return;
    if (cachee) retourner();
    else lancer(0, 0, 0, 0);
  };

  const gesteCarte = {
    ...reponse,
    onResponderGrant: (e: GestureResponderEvent) => {
      poser(e);
      if (animDessus) ressort(animDessus.prise, 1, 120, 8).start();
    },
    onResponderMove: (e: GestureResponderEvent) => {
      if (!animDessus) return;
      const { dx, dy } = bouger(e);
      // Une carte cachée résiste : il faut d'abord la retourner.
      const f = cachee ? 0.22 : 1;
      animDessus.glisse.setValue({ x: dx * f, y: dy * f });
    },
    onResponderRelease: lacherCarte,
    onResponderTerminate: lacherCarte,
  };

  // Booster de la carte du dessus (plusieurs boosters) ; god pack annoncé tant que ses cartes passent.
  const boosterDuDessus = dessus ? (boosterDe[indice] ?? 0) : null;
  const godPack =
    phase === 'resume' && nombre > 1
      ? false
      : boosterDuDessus !== null
        ? (ouverts[boosterDuDessus]?.godPack ?? false)
        : ouverts.some((b) => b.godPack);

  // Clavier (PC) : Espace, Entrée ou → font comme le bouton du bas (ouvrir, retourner, carte suivante),
  // Échap ferme avant l'ouverture. La dernière version des fonctions est lue au moment de la touche.
  const clavier = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    clavier.current = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phase === 'dechirer') {
        e.preventDefault();
        onFermer();
        return;
      }
      if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'ArrowRight') return;
      if (phase !== 'dechirer' && phase !== 'pile') return;
      // Avant le bouton qui a le focus (✕, bouton du bas) : la touche ne le déclenche pas en plus.
      e.preventDefault();
      e.stopPropagation();
      if (phase === 'dechirer') decoupeAutomatique();
      else appuyer();
    };
  });
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const touche = (e: KeyboardEvent) => clavier.current(e);
    window.addEventListener('keydown', touche, true);
    return () => window.removeEventListener('keydown', touche, true);
  }, []);

  const couleur = dessus ? couleurDe(dessus.rarete) : couleurs.violetVif;
  const brille = dessus ? dessus.rarete !== raretes[0] && !cachee : false;
  const rare = dessus ? arriveCachee(dessus.rarete, raretes) : false;
  const hauteurCarte = largeurCarte * FORMAT_CARTE;
  const ligne = largeurPaquet * FORMAT_PAQUET * LIGNE_OUVERTURE;
  // La pile garde toujours sa taille : sur les téléphones, Chrome redessinait les cartes quand elle
  // grandissait de 82 à 100 %, et pendant une image la carte du dessus disparaissait (GornSoup).
  // C'est donc le sachet qui gonfle pour les contenir pendant qu'elles en sortent.
  const sachetGonfle = Math.max(1, (largeurCarte * 1.08) / largeurPaquet, (hauteurCarte * 1.04) / (largeurPaquet * FORMAT_PAQUET));
  // Hauteur de la sortie, sans que le haut de la carte quitte l'écran quand il est bas (barre d'adresse).
  // Rayons juste assez grands pour couvrir l'écran en tournant : du centre de la zone du milieu
  // jusqu'au coin le plus loin. Deux fois la diagonale (avant) faisait un calque d'environ
  // 6 500 px sur un téléphone (écran très dense) : Chrome ne finissait pas de le peindre à temps
  // et laissait des trous pendant la sortie des cartes (mesuré sur le téléphone de GornSoup).
  const centreMilieu = marges.top + 52 + hauteurMilieu / 2;
  const tailleRayons =
    hauteurMilieu > 0
      ? 2 * Math.hypot(W / 2, Math.max(centreMilieu, H - centreMilieu)) + 24
      : Math.hypot(W, H) * 1.3;
  const sortieHaut = Math.max(hauteurCarte * 0.15, Math.min(hauteurCarte * 0.42, (hauteurMilieu - hauteurCarte) / 2 + marges.top + 4));

  // Cartes dessinées, du fond vers le dessus : quelques cartes dessous, celle du dessus, puis celles en vol.
  // Toujours par numéro décroissant (une carte lancée avant les autres est la plus haute) : l'ordre des
  // cartes à l'écran ne change jamais. Avant, les cartes en vol étaient ajoutées dans l'ordre des lancers ;
  // en touchant vite, deux cartes en vol échangeaient leur place, Chrome refaisait leur calque et, sur
  // téléphone, la carte lancée disparaissait quelques images puis revenait à moitié peinte (GornSoup).
  const dessinees = [
    ...new Set([
      ...pile
        .map((_, i) => i)
        .filter((i) => i >= indice && i <= indice + DESSOUS)
        // Plusieurs boosters : seulement les cartes du booster en cours, les suivants sont des piles de dos.
        .filter((i) => boosterDe[i] === boosterDe[indice]),
      ...envol,
    ]),
  ].sort((a, b) => b - a);

  const scene = (
    <View style={[styles.scene, { paddingTop: marges.top + 12, paddingBottom: marges.bottom + 16 }]}>
      <LinearGradient
        colors={['#2B0F3D', couleurs.nuit, '#0B0410']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Voile des thèmes sur tout l'écran : dans la zone du milieu seulement, il laissait deux bandes
          sombres en haut et en bas (GornSoup). Pas de neige ici : ses flocons (calques flous animés)
          laissaient des zones non peintes et des images sautées sur le téléphone de GornSoup pendant
          la sortie des cartes, devant comme derrière elles (mesuré par adb le 2026-12-17). */}
      <VoileNoel />
      <VoileValentin />

      {/* Barre du haut : fermer avant l'ouverture, passer pendant les cartes. Comme le bas, toujours devant
          les cartes et dans son propre calque : sinon, quand les cartes d'un booster montent du bas de l'écran,
          Chrome les regroupait dans un nouveau calque pas encore peint et, sur téléphone, la barre et le bas
          disparaissaient une image sur deux (vu sur la vidéo de l'écran de GornSoup, « Ouvrir 5 »). */}
      <View style={[styles.barre, CALQUE_A_PART]}>
        {phase === 'dechirer' ? (
          <Pressable onPress={onFermer} accessibilityLabel="Fermer" hitSlop={12} style={styles.rond}>
            <Text style={styles.rondTexte}>✕</Text>
          </Pressable>
        ) : phase === 'pile' && nombre > 1 && boosterDuDessus !== null ? (
          <View style={styles.passer}>
            <Text style={styles.passerTexte}>Booster n° {boosterDuDessus + 1}</Text>
          </View>
        ) : (
          <View />
        )}
        {godPack ? (
          <View pointerEvents="none" style={styles.godPack}>
            <Text style={styles.godPackTexte}>✦ GOD PACK ✦</Text>
          </View>
        ) : null}
        {phase === 'pile' ? (
          <Pressable onPress={montrerResume} accessibilityLabel="Passer" hitSlop={12} style={styles.passer}>
            <Text style={styles.passerTexte}>Passer ›</Text>
          </Pressable>
        ) : null}
      </View>

      {phase !== 'resume' ? (
        <Animated.View
          onLayout={(e) => setHauteurMilieu(e.nativeEvent.layout.height)}
          style={[
            styles.milieu,
            gloireActive && {
              transform: [
                { translateX: secousse.interpolate({ inputRange: SECOUSSE_X.entree, outputRange: SECOUSSE_X.sortie }) },
                { translateY: secousse.interpolate({ inputRange: SECOUSSE_Y.entree, outputRange: SECOUSSE_Y.sortie }) },
              ],
            },
          ]}
        >
          {/* Lumière derrière le sachet ou la carte */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.absolu,
              {
                opacity: eclat.interpolate({ inputRange: [0, 1], outputRange: [0.25, brille || rare ? 1 : 0.25] }),
              },
            ]}
          >
            {/* Rotation confiée à la carte graphique sur le web (Tournant). Rayons deux fois plus
                longs que la diagonale de l'écran : leur bout n'est jamais visible, d'où que parte le centre. */}
            {/* Cachés derrière la couronne d'une carte Créateur, dès l'éclair : pas dessinés. */}
            {etapeGloire === 'eclat' || etapeGloire === 'gloire' ? null : (
              <Tournant duree={16000}>
                <Rayons taille={tailleRayons} couleur={phase === 'pile' ? couleur : '#B46BDB'} nombre={18} opacite={0.16} />
              </Tournant>
            )}
          </Animated.View>

          {etapeGloire ? (
            <GloireDerriere v={gloire} etape={etapeGloire} duree={dureeAspiration} largeur={largeurCarte} W={W} H={H} />
          ) : null}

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
                        outputRange: [0, -sortieHaut, 0],
                      }),
                    },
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
                  const enVol = i < indice;
                  const cacheeIci = arriveCachee(c.rarete, raretes) && !retournees.includes(i);
                  return (
                    <CarteDePile
                      key={i}
                      carte={c}
                      anim={a}
                      largeur={largeurCarte}
                      couleur={couleurDe(c.rarete)}
                      cachee={cacheeIci}
                      // L'aura ne pulse que sur la carte du dessus, pas sous la pile.
                      aura={estDessus && cacheeIci ? aura : null}
                      brille={c.rarete !== raretes[0] && !cacheeIci}
                      enVol={enVol}
                      W={W}
                      H={H}
                      entree={entrees[boosterDe[i] ?? 0]}
                      nouvelle={nombre > 1 && c.nouvelle}
                      geste={estDessus && phase === 'pile' ? gesteCarte : undefined}
                    />
                  );
                })}
              </View>
            </Animated.View>
          ) : null}

          {/* Étincelles qui jaillissent quand une carte rare se retourne */}
          {etapeGloire ? (
            <GloireDevant v={gloire} etape={etapeGloire} largeur={largeurCarte} hauteur={hauteurCarte} W={W} H={H} />
          ) : null}
          {phase === 'pile' ? (
            <Gerbe valeur={gerbe} couleur={couleurGerbe} rayon={largeurCarte * (gloireActive ? 1.7 : 0.95)} />
          ) : null}
          {etapeGloire && etapeGloire !== 'aspiration' ? (
            <TitreCreateur v={gloire} place={(hauteurMilieu - hauteurCarte) / 2} />
          ) : null}

          {/* Le sachet, par-dessus la pile tant qu'il n'est pas tombé */}
          {phase === 'dechirer' || phase === 'sortie' ? (
            <Animated.View
              style={[
                styles.absolu,
                // Calque à part dès le départ : quand il gonfle, la carte graphique l'agrandit sans le repeindre.
                CALQUE_A_PART,
                {
                  transform: [
                    { translateY: flotte.interpolate({ inputRange: [0, 1], outputRange: [3, -5] }) },
                    { rotate: flotte.interpolate({ inputRange: [0, 1], outputRange: ['-0.6deg', '0.6deg'] }) },
                  ],
                },
              ]}
            >
              <Animated.View
                {...gesteSachet}
                style={[
                  styles.sansSelection,
                  SANS_GESTE_NAVIGATEUR,
                  // Tour de sachets centrée : ceux de derrière dépassent vers le haut. Elle arrive du haut à
                  // gauche, penchée et plus petite, puis se redresse face à nous.
                  nombre > 1 && {
                    transform: [
                      { translateY: (pasSachets * (nombre - 1)) / 2 },
                      { translateX: arrivee.interpolate({ inputRange: [0, 1], outputRange: [-W * 0.55, 0] }) },
                      { translateY: arrivee.interpolate({ inputRange: [0, 1], outputRange: [-H * 0.4, 0] }) },
                      { perspective: 900 },
                      { rotateY: arrivee.interpolate({ inputRange: [0, 1], outputRange: ['38deg', '0deg'] }) },
                      { rotate: arrivee.interpolate({ inputRange: [0, 1], outputRange: ['-24deg', '0deg'] }) },
                      { scale: arrivee.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
                    ],
                  },
                ]}
              >
                {/* Plusieurs boosters : les autres sachets empilés derrière, un peu plus petits et plus
                    sombres, qui se déchirent en même temps que celui de devant. */}
                {Array.from({ length: nombre - 1 }, (_, j) => nombre - 1 - j).map((k) => {
                  const tombe = chutesDerriere[k - 1];
                  // En tombant, un sachet sur deux penche à droite, l'autre à gauche.
                  const sens = k % 2 === 0 ? -1 : 1;
                  return (
                    <Animated.View
                      key={k}
                      pointerEvents="none"
                      style={[
                        styles.sachetDerriere,
                        {
                          opacity: tombe.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
                          transform: [
                            // Pendant l'arrivée, la tour est déployée en profondeur vers la droite.
                            { translateX: arrivee.interpolate({ inputRange: [0, 1], outputRange: [largeurPaquet * 0.1 * k, 0] }) },
                            { translateY: -pasSachets * k },
                            { translateY: tombe.interpolate({ inputRange: [0, 1], outputRange: [0, H * 0.85] }) },
                            { rotate: tombe.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${sens * 5}deg`] }) },
                            { scale: 1 - 0.02 * k },
                          ],
                        },
                      ]}
                    >
                      <Paquet largeur={largeurPaquet} dechirure={dechiruresDerriere[k - 1]} anime={false} />
                      <View style={[StyleSheet.absoluteFill, styles.ombreSachet, { opacity: Math.min(0.5, 0.12 * k) }]} />
                    </Animated.View>
                  );
                })}
                <Animated.View
                  style={{
                    opacity: chute.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
                    transform: [
                      { translateY: chute.interpolate({ inputRange: [0, 1], outputRange: [0, H * 0.85] }) },
                      { rotate: chute.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-10deg'] }) },
                      { scale: gonfle.interpolate({ inputRange: [0, 1], outputRange: [1, sachetGonfle] }) },
                    ],
                  }}
                >
                  <Paquet largeur={largeurPaquet} dechirure={dechirure} anime={nombre === 1} />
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
                        // Sans longueur, sa lueur laissait un point lumineux au bord du sachet.
                        opacity: Animated.subtract(fin, debut).interpolate({
                          inputRange: [0, 0.02],
                          outputRange: [0, 1],
                          extrapolate: 'clamp',
                        }),
                      },
                    ]}
                  />
                </Animated.View>
                <Animated.View
                  pointerEvents="none"
                  style={[styles.flash, { top: ligne - 30, width: largeurPaquet, opacity: flash }]}
                />
                </Animated.View>
              </Animated.View>
            </Animated.View>
          ) : null}
        </Animated.View>
      ) : (
        // Les touchers des joueurs qui enchaînent vite les cartes ne doivent ni ouvrir une carte en grand
        // ni lancer « Ouvrir encore » à l'arrivée du récapitulatif : il ne répond qu'après un court instant.
        <ApresUnInstant>
          {nombre > 1 ? (
            <Recapitulatif
              // Dans l'ordre où les cartes sont sorties, booster par booster.
              lot={{ boosters: ouverts.map((_, n) => pile.filter((_c, i) => boosterDe[i] === n)), godPacks: ouverts.filter((b) => b.godPack).length }}
              raretes={raretes}
              largeurEcran={W}
              hauteurEcran={H}
              encore={encore}
              onEncore={preparer}
              onFermer={onFermer}
            />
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
        </ApresUnInstant>
      )}

      {/* Indications du bas */}
      {phase !== 'resume' ? (
        <View style={[styles.bas, CALQUE_A_PART]}>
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
              ? nombre > 1
                ? `${nombre} boosters empilés : glisse le doigt le long de la ligne, ou touche le bouton`
                : 'Glisse le doigt le long de la ligne, ou touche le bouton'
              : phase === 'pile' && dessus
                ? cachee
                  ? 'Touche la carte pour la retourner'
                  : 'Glisse la carte pour voir la suivante'
                : ' '}
          </Text>
          {phase === 'pile' && dessus ? (
            <Text style={styles.compte}>
              {nombre > 1 && boosterDuDessus !== null ? `Booster ${boosterDuDessus + 1}/${nombre} · ` : ''}
              {indice + 1} / {pile.length}
            </Text>
          ) : null}
          {/* Bouton pour tout faire sans glisser : ouvrir le sachet, retourner, passer à la suivante */}
          <View style={styles.boutonBas}>
            {phase === 'dechirer' ? (
              <Bouton
                titre={nombre > 1 ? `Ouvrir les ${nombre} boosters` : 'Ouvrir le booster'}
                onPress={decoupeAutomatique}
              />
            ) : phase === 'pile' && action ? (
              <Bouton
                titre={action === 'retourner' ? 'Retourner la carte' : action === 'voir' ? 'Voir mes cartes' : 'Carte suivante'}
                variante={action === 'retourner' ? 'or' : 'violet'}
                onPress={appuyer}
              />
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Plusieurs boosters : éclair blanc au début, avant l'arrivée de la tour de sachets. */}
      {nombre > 1 && phase === 'dechirer' ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.blanc, { opacity: blanc }]} />
      ) : null}
    </View>
  );

  return (
    <Modal visible animationType="fade" onRequestClose={onFermer} statusBarTranslucent>
      {scene}
      {etapeGloire === 'eclat' ? <FlashCreateur v={gloire} /> : null}
    </Modal>
  );
}

// Ne laisse passer les touchers qu'après DELAI_RESUME (récapitulatif tout juste arrivé).
function ApresUnInstant({ children }: { children: ReactNode }) {
  const [actif, setActif] = useState(false);
  useEffect(() => {
    const minuteur = setTimeout(() => setActif(true), DELAI_RESUME);
    return () => clearTimeout(minuteur);
  }, []);
  return (
    <View style={styles.resumeConteneur} pointerEvents={actif ? 'auto' : 'none'}>
      {children}
    </View>
  );
}

// Mémorisée : quand la carte du dessus change, les autres cartes (lourdes à dessiner) ne sont pas redessinées
// en plein vol, ce qui évitait des à-coups.
const CarteDePile = memo(function CarteDePile({
  carte,
  anim,
  largeur,
  couleur,
  cachee,
  aura,
  brille,
  enVol,
  W,
  H,
  entree,
  nouvelle,
  geste,
}: {
  carte: CarteOuverte;
  anim: Animations;
  largeur: number;
  couleur: string;
  cachee: boolean;
  // Aura qui pulse (carte rare encore cachée, sur le dessus de la pile) ; null sinon.
  aura: Animated.Value | null;
  // Carte brillante face visible : sa lueur (anim.lueur) s'allume quand elle arrive sur le dessus.
  brille: boolean;
  // Carte lancée : elle ne prend plus les touchers, la suivante dessous les reçoit.
  enVol: boolean;
  W: number;
  H: number;
  // Montée du bas de l'écran (plusieurs boosters : une par booster ; 1 sinon).
  entree: Animated.Value;
  // Pastille « NOUVELLE » au-dessus de la carte, une fois face visible.
  nouvelle: boolean;
  geste?: object;
}) {
  const infos = infosCarte(carte.carte.id);
  const hauteur = largeur * FORMAT_CARTE;
  const { glisse, face, profondeur, prise, lueur, tremble } = anim;
  const rayon = largeur * 0.08;
  // Tremblement d'une carte secrète : environ 13 secousses par seconde, toujours plus loin.
  const allers = 30;
  const decalage = secousses(allers, largeur * 0.035);
  const penche = secousses(allers, 3.5);
  return (
    <Animated.View
      {...geste}
      style={[
        styles.absoluCoin,
        styles.sansSelection,
        SANS_GESTE_NAVIGATEUR,
        // Calque à part : quand la carte grandit en remontant dans la pile (ou qu'on la soulève),
        // la carte graphique l'agrandit sans que Chrome la repeigne à chaque image.
        CALQUE_A_PART,
        enVol && styles.sansToucher,
        {
          transform: [
            { translateY: entree.interpolate({ inputRange: [0, 1], outputRange: [H, 0] }) },
            { translateX: glisse.x },
            { translateY: glisse.y },
            // Plus bas dans la pile, la carte est un peu plus petite, dépasse en dessous et penche
            // d'un côté puis de l'autre, comme une vraie pile.
            { translateY: profondeur.interpolate({ inputRange: [0, 1, 2, 3], outputRange: [0, 20, 34, 44] }) },
            { scale: profondeur.interpolate({ inputRange: [0, 1, 2, 3], outputRange: [1, 0.96, 0.92, 0.9] }) },
            {
              rotate: profondeur.interpolate({
                inputRange: [0, 1, 2, 3],
                outputRange: ['0deg', '-2.5deg', '3deg', '0deg'],
              }),
            },
            { scale: prise.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) },
            { rotate: glisse.x.interpolate({ inputRange: [-W, 0, W], outputRange: ['-22deg', '0deg', '22deg'] }) },
            { translateX: tremble.interpolate({ inputRange: decalage.entree, outputRange: decalage.sortie }) },
            {
              rotate: tremble.interpolate({
                inputRange: penche.entree,
                outputRange: penche.sortie.map((d) => `${-d}deg`),
              }),
            },
            { scale: tremble.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1.07, 1.07] }) },
          ],
        },
      ]}
    >
      {/* Ombre sous la carte, plus marquée quand on la soulève */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.aura,
          styles.ombre,
          {
            width: largeur,
            height: hauteur,
            borderRadius: rayon,
            opacity: prise.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.9] }),
          },
        ]}
      />
      {/* Aura qui pulse autour d'une carte rare encore cachée */}
      {aura ? (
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
      {/* Lumière qui monte pendant le tremblement d'une carte secrète */}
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
              boxShadow: `0px 0px 70px 26px ${couleur}`,
              opacity: tremble.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.2, 1] }),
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
              opacity: lueur.interpolate({ inputRange: [0, 1], outputRange: [0, 0.6] }),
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
          {/* Tant qu'elle est face cachée, un clic droit ne doit pas la dévoiler. */}
          {infos ? (
            <CarteVisuelle carte={infos} rarete={carte.rarete} largeur={largeur} agrandissable={!cachee} />
          ) : (
            <DosDeCarte largeur={largeur} />
          )}
          {/* Éclair blanc au moment où la face d'une carte cachée apparaît */}
          {/* (une carte arrivée face visible est déjà à 1 : l'éclair reste éteint) */}
          {infos ? (
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  borderRadius: rayon,
                  backgroundColor: '#FFFFFF',
                  opacity: face.interpolate({ inputRange: [0, 0.5, 0.56, 1], outputRange: [0, 0, 0.9, 0], extrapolate: 'clamp' }),
                },
              ]}
            />
          ) : null}
        </Animated.View>
      </Animated.View>
      {nouvelle && !cachee ? (
        <View pointerEvents="none" style={[styles.nouvelle, styles.nouvellePile]}>
          <Text style={styles.nouvelleTexte}>NOUVELLE</Text>
        </View>
      ) : null}
    </Animated.View>
  );
});

// Gerbe d'étincelles qui part du centre de la carte (une seule valeur animée pour toutes).
const ETINCELLES = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * 2 * Math.PI + (i % 2) * 0.2;
  return { dx: Math.cos(angle), dy: Math.sin(angle), loin: i % 3 === 0 ? 1 : i % 3 === 1 ? 0.75 : 0.55, taille: 6 + (i % 4) * 2 };
});

function Gerbe({ valeur, couleur, rayon }: { valeur: Animated.Value; couleur: string; rayon: number }) {
  return (
    <View pointerEvents="none" style={styles.absolu}>
      {ETINCELLES.map((e, i) => (
        <Animated.View
          key={i}
          style={[
            styles.etincelle,
            {
              width: e.taille,
              height: e.taille,
              borderRadius: e.taille / 2,
              backgroundColor: couleur,
              boxShadow: `0px 0px 8px 2px ${couleur}`,
              opacity: valeur.interpolate({ inputRange: [0, 0.05, 0.6, 1], outputRange: [0, 1, 0.8, 0] }),
              transform: [
                { translateX: valeur.interpolate({ inputRange: [0, 1], outputRange: [0, e.dx * rayon * e.loin] }) },
                { translateY: valeur.interpolate({ inputRange: [0, 1], outputRange: [0, e.dy * rayon * e.loin] }) },
                { scale: valeur.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1.2, 0.3] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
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
  const enGrand = useCarteEnGrand();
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
                  {infos ? (
                    // Toucher une carte l'ouvre en grand, comme dans la Collection.
                    <Pressable
                      onPress={() => enGrand?.montrer({ carte: infos, rarete: c.rarete, legende: c.rarete })}
                      accessibilityRole="button"
                      accessibilityLabel={`${infos.nom}, ${c.rarete}`}
                    >
                      <CarteVisuelle carte={infos} rarete={c.rarete} largeur={largeur} />
                    </Pressable>
                  ) : null}
                  {c.nouvelle ? (
                    <View style={styles.nouvelle} pointerEvents="none">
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
  // Annonce discrète d'un god pack, centrée dans la barre du haut.
  godPack: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  godPackTexte: {
    color: couleurs.orClair,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 3,
    textShadowColor: 'rgba(216,169,59,0.8)',
    textShadowRadius: 10,
  },
  passerTexte: {
    color: couleurs.texte,
    fontWeight: '800',
    fontSize: 14,
  },
  resumeConteneur: {
    flex: 1,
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
  sachetDerriere: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  // Assombrit un sachet du fond de la pile (même forme que le sachet, coins arrondis).
  ombreSachet: {
    backgroundColor: '#0B0410',
    borderRadius: 10,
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
  aura: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  ombre: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    boxShadow: '0px 18px 30px 4px rgba(0,0,0,0.55)',
  },
  sansToucher: {
    pointerEvents: 'none',
  },
  etincelle: {
    position: 'absolute',
  },
  boutonBas: {
    alignSelf: 'stretch',
    maxWidth: 320,
    width: '100%',
    marginHorizontal: 'auto',
    minHeight: 48,
    marginTop: 6,
    justifyContent: 'center',
  },
  bas: {
    zIndex: 2,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 24,
    minHeight: 130,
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
  // Sur la carte en cours (plusieurs boosters) : en haut à gauche, comme dans Pokémon TCG Pocket.
  nouvellePile: {
    top: -10,
    left: 10,
    alignSelf: 'auto',
  },
  blanc: {
    backgroundColor: '#FFFFFF',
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
