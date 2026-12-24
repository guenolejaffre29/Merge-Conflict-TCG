import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { aleatoireAvecGraine } from '../../boosters/tirage';
import { plusHauteRarete } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { carteDeLAction, carteParUid, libelleAction } from '../../combat/libelles';
import {
  Action,
  actionsPossibles,
  CarteEnJeu,
  cartesDuPlateau,
  creerPartie,
  enMortSubite,
  evenementEnCours,
  jouer,
  joueurQuiJoue,
  mainAdverseVisible as voitMainAdverse,
  Partie,
  prochainEvenement,
  raisonInterdite,
  semaineDuTour,
} from '../../combat/partie';
import { cartesDuDeck, catalogueDePartie, deckAuHasard, personnagesEnEssai } from '../../combat/preparation';
import {
  BarreAnimee,
  CarteAnimee,
  ChiffreFlottant,
  DEPART_DEFAUSSE,
  Direction,
  DUREE_SCENE,
  Position,
  SceneJouee,
  Secousse,
  Trajet,
} from '../../components/combat/Animations';
import { ApercuSurvol } from '../../components/combat/ApercuSurvol';
import { CarteJeu, PlaceVide, Surbrillance, Survol, SurvolCarte } from '../../components/combat/CarteJeu';
import { CLE_MOYENNE, clePlace } from '../../components/combat/cibles';
import {
  centre,
  disposer,
  eventail,
  noterEmplacements,
  rangerSalleDesProfs,
  Rect,
} from '../../components/combat/disposition';
import { FORMAT_CARTE_JEU } from '../../components/combat/formats';
import { actionsDuGeste, Geste, gestesPossibles, LIBELLES_GESTES } from '../../components/combat/gestes';
import { MenuCarte } from '../../components/combat/MenuCarte';
import { AvertissementEffet } from '../../components/combat/AvertissementEffet';
import { FriseSemaines } from '../../components/combat/FriseSemaines';
import { Journal } from '../../components/combat/Journal';
import { PoseAnimee } from '../../components/combat/PoseAnimee';
import {
  Avertissement,
  avertissementDEffet,
  cleMoyenneDe,
  evenementsVisuels,
  Mort,
  retourDAction,
  variationDe,
} from '../../components/combat/scene';
import { DosDeCarte } from '../../components/carte/CarteVisuelle';
import { EnLigneEnCours, PanneauEnLigne } from '../../components/combat/EnLigne';
import { useDemanderPleinEcran } from '../../components/PleinEcran';
import { Bouton, EcranDefilant, Fond, Panneau, Pastille, PastilleIcone, SousTitre, Texte, Titre } from '../../components/ui';
import { erreursDeck } from '../../decks/decks';
import { partieDuDefi } from '../../defi/defi';
import { useDefi } from '../../defi/DefiProvider';
import { useNotifications } from '../../notifications/NotificationsProvider';
import { useCombatEnRodage } from '../../combat/rodage';
import { useDecks } from '../../decks/DecksProvider';
import { donnees, raretesDeCarte } from '../../donnees';
import { useCompte } from '../../enLigne/CompteProvider';
import { useHistorique } from '../../historique/HistoriqueProvider';
import { jouerTourOrdinateur } from '../../ordinateur/ordinateur';
import { annuler, ecouterPartie, envoyerCoup, terminer } from '../../partiesEnLigne/enLigne';
import {
  aQuiApres,
  aQuiIncorrect,
  attenteDeLAutre,
  coupAEnvoyer,
  CoupLu,
  erreurDeckRecu,
  indiceDe,
  MINUTES_SANS_JOUER,
  PartieEnLigne,
  peutReclamerLaVictoire,
  POINTS_DEFAITE,
  POINTS_VICTOIRE,
  rejouer,
  avecPseudos,
  verifierCoup,
  versionDuJeu,
} from '../../partiesEnLigne/partieEnLigne';
import { usePartiesEnLigne } from '../../partiesEnLigne/PartiesEnLigneProvider';
import { useQuetes } from '../../quetes/QuetesProvider';
import { jouerSon, vibrer } from '../../sons/sons';
import { couleurs, degrades, polices } from '../../theme/theme';
import { actionAttendue, actionsDeLEtape, erreurDuTutoriel, partieDuTutoriel } from '../../tutoriel/tutoriel';
import { useTutorielVu } from '../../tutoriel/useTutorielVu';

type Mode = 'ordinateur' | 'deux' | 'en_ligne';

// Délai avant que l'ordinateur joue, pour laisser voir le plateau (ralenti à la demande de GornSoup).
const DELAI_ORDINATEUR = 1400;
// L'ordinateur joue ses actions une à une : un peu plus d'attente après un coup, pour le voir.
const DELAI_ACTION = 1200;
const DELAI_APRES_COUP = 1700;
// En ligne, l'adversaire a déjà pris son temps : ses coups s'enchaînent plus vite.
const DELAI_COUP_EN_LIGNE = 500;

// Scène de la dernière action, avec la place qu'avaient les cartes de la salle des profs
// (une carte licenciée s'efface là où elle était).
// `journalAvant` : nombre de messages du journal avant l'action, pour faire apparaître les nouveaux.
type SceneAffichee = SceneJouee & { places: Record<string, number>; journalAvant: number };

// Carte en train d'être posée : elle sort de la main (indice `index` sur `nombre` cartes).
type Pose = {
  id: number;
  uid: string;
  joueur: 0 | 1;
  index: number;
  nombre: number;
};

// Le combat est en rodage : toute la page le dit, sauf pour les admins (voir src/combat/rodage.ts).
export default function Combat() {
  const enRodage = useCombatEnRodage();
  const { marquerDefiVu } = useNotifications();
  useFocusEffect(marquerDefiVu);
  if (enRodage) return <EnRodage />;
  return <CombatOuvert />;
}

function EnRodage() {
  return (
    <View style={styles.rodage}>
      <Text style={styles.rodageIcone}>🛠️</Text>
      <Titre style={styles.rodageTitre}>En cours de rodage</Titre>
      <Texte doux style={styles.rodageTexte}>
        Le combat se peaufine encore. Il revient bientôt : en attendant, ouvre des boosters et complète ta collection.
      </Texte>
    </View>
  );
}

function CombatOuvert() {
  const { personnages, sorts, regles, boosters, tutoriel } = donnees();
  const { collection } = useCollection();
  const { decks, choisi } = useDecks();
  const { signaler } = useQuetes();
  const { defi, gagneAujourdhui, serie, recompense, victoire } = useDefi();
  const { enregistrer } = useHistorique();
  const enLigne = usePartiesEnLigne();
  const { utilisateur } = useCompte();

  const catalogue = useMemo(() => catalogueDePartie({ personnages, sorts }, regles), [personnages, sorts, regles]);
  const enEssai = useMemo(
    () => new Set(personnagesEnEssai({ personnages, sorts }).map((p) => p.id)),
    [personnages, sorts],
  );
  const textes = useMemo(
    () =>
      new Map<string, string | null>([
        ...personnages.map((p): [string, string | null] => [p.id, p.effet?.texte ?? null]),
        ...sorts.map((s): [string, string | null] => [s.id, s.effet]),
      ]),
    [personnages, sorts],
  );

  const version = useMemo(() => versionDuJeu(catalogue, regles), [catalogue, regles]);
  // Partie guidée proposée seulement si son déroulé marche avec les cartes du jeu (des cartes
  // modifiées en ligne peuvent le casser).
  const tutorielJouable = useMemo(() => erreurDuTutoriel(tutoriel, catalogue, regles) === null, [tutoriel, catalogue, regles]);
  const { vu: tutorielVu, marquerVu } = useTutorielVu();
  const ordreRaretes = useMemo(() => boosters.raretes.map((r) => r.nom), [boosters]);

  const [mode, setMode] = useState<Mode>('ordinateur');
  const [partie, setPartie] = useState<Partie | null>(null);
  const [selection, setSelection] = useState<string | null>(null);
  // Geste choisi dans le menu de la carte (null : se déplacer ou attaquer, en touchant la cible).
  const [geste, setGeste] = useState<Geste | null>(null);
  // Place de chaque carte dans la salle des profs (uid → place), pour qu'elle reste où on l'a posée.
  const [emplacements, setEmplacements] = useState<Record<string, number>>({});
  const [pose, setPose] = useState<Pose | null>(null);
  // Taille de l'écran de jeu, pour que tout y tienne sans défiler.
  const [taille, setTaille] = useState<{
    largeur: number;
    hauteur: number;
  } | null>(null);
  // En partie à deux : joueur qui a pris l'appareil (l'écran se cache au changement de joueur).
  const [devant, setDevant] = useState<0 | 1>(0);
  // Effets et sorts adverses qui viennent de viser un joueur, à lui montrer (les plus anciens d'abord).
  const [avertissements, setAvertissements] = useState<(Avertissement & { id: number })[]>([]);
  // Annonce de l'événement du calendrier déjà fermée (partie et semaine).
  const [annonceFermee, setAnnonceFermee] = useState<string | null>(null);
  // Carte sous la souris (PC) : ses infos s'affichent dans la colonne du journal.
  const [survol, setSurvol] = useState<Survol | null>(null);
  // La place de la carte survolée arrive dans le repère de la fenêtre : on la ramène au plateau.
  const tableRef = useRef<View>(null);
  const survolCarte = useMemo(
    () => ({
      montrer: (s: Survol) => {
        const origine = (tableRef.current as unknown as { getBoundingClientRect?: () => DOMRect } | null)?.getBoundingClientRect?.();
        setSurvol({
          ...s,
          rect: s.rect && origine ? { ...s.rect, x: s.rect.x - origine.left, y: s.rect.y - origine.top } : null,
        });
      },
      cacher: (uid: string) => setSurvol((s) => (s?.uid === uid ? null : s)),
    }),
    [],
  );
  // Défi du jour en cours (null : partie ordinaire), et s'il était déjà gagné au lancement.
  const [defiEnCours, setDefiEnCours] = useState<{
    jour: string;
    dejaGagne: boolean;
  } | null>(null);
  // Partie guidée en cours (null : partie ordinaire) : étape montrée, et action de l'ordinateur
  // à jouer dans cette étape.
  const [guide, setGuide] = useState<{ etape: number; action: number } | null>(null);
  const etapeGuidee = guide ? (tutoriel.etapes[guide.etape] ?? null) : null;
  // Dernière action jouée, pour ses animations.
  const [scene, setScene] = useState<SceneAffichee | null>(null);
  // Pendant une partie, la barre d'onglets se cache.
  useDemanderPleinEcran(partie !== null);
  // Actions du tour de l'ordinateur qui restent à montrer.
  const [fileOrdinateur, setFileOrdinateur] = useState<Action[]>([]);
  const numeroScene = useRef(0);
  // Change à chaque partie lancée, pour repartir d'un journal vide.
  const [numeroPartie, setNumeroPartie] = useState(0);
  const signalee = useRef(false);

  // Partie en ligne montrée (null : partie sur l'appareil) et son document.
  const [idEnLigne, setIdEnLigne] = useState<string | null>(null);
  const [docEnLigne, setDocEnLigne] = useState<PartieEnLigne | null>(null);
  // Coups reçus de l'adversaire, qui restent à montrer un à un.
  const [fileEnLigne, setFileEnLigne] = useState<CoupLu[]>([]);
  // Nombre de coups montrés ou dans la file, et liste enregistrée à laquelle ajouter son prochain coup.
  const coupsConnus = useRef(0);
  const coupsBruts = useRef<unknown[]>([]);
  // Coup refusé (en général un coup de l'adversaire) : la partie en ligne s'arrête.
  const [refus, setRefus] = useState<{ par: 0 | 1; raison: string } | null>(null);
  // Partie en ligne qui n'a pas pu commencer, ou réclamation refusée.
  const [messageEnLigne, setMessageEnLigne] = useState<string | null>(null);
  const [confirmerAbandon, setConfirmerAbandon] = useState(false);
  // Reda : tour où le joueur a refermé la main adverse (elle s'ouvre seule une fois par tour).
  const [mainAdverseFermee, setMainAdverseFermee] = useState<number | null>(null);
  // Heure, pour voir depuis quand l'adversaire ne joue plus.
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const moiEnLigne = docEnLigne && utilisateur ? indiceDe(docEnLigne, utilisateur.uid) : null;

  // Rareté dans laquelle on dessine une carte : pour ses propres cartes, la plus haute qu'on possède
  // (comme dans la Collection) ; pour l'adversaire, la rareté de base de la carte.
  const avecMaCollection = mode === 'en_ligne' ? moiEnLigne : 0;
  const rareteDe = (idCarte: string, joueur: 0 | 1) =>
    (joueur === avecMaCollection ? plusHauteRarete(collection, idCarte, ordreRaretes) : null) ??
    raretesDeCarte(idCarte)[0] ??
    'Commune';

  // Deck du joueur 1 : le deck choisi s'il est valide (les cartes sans stats jouent avec les valeurs d'essai).
  const deckChoisi = decks.find((d) => d.id === choisi) ?? null;
  const erreurs = deckChoisi
    ? erreursDeck(deckChoisi, {
        regles,
        personnages: catalogue.personnages,
        sorts,
        collection,
      })
    : ['Aucun deck choisi.'];

  const lancer = (nouvelle: Partie) => {
    signalee.current = false;
    setNumeroPartie((n) => n + 1);
    setSelection(null);
    setGeste(null);
    setEmplacements({});
    setPose(null);
    setScene(null);
    setFileOrdinateur([]);
    setAvertissements([]);
    setDevant(nouvelle.actif);
    setConfirmerAbandon(false);
    setGuide(null);
    setPartie(nouvelle);
  };

  const quitter = () => {
    setFileOrdinateur([]);
    setAvertissements([]);
    setPose(null);
    setPartie(null);
    setIdEnLigne(null);
    setDocEnLigne(null);
    setFileEnLigne([]);
    setRefus(null);
    setConfirmerAbandon(false);
    setGuide(null);
  };

  // Joue une action (du joueur, de l'ordinateur ou de l'adversaire en ligne) avec ses animations,
  // son son et sa vibration ; renvoie la partie après l'action (null si elle est refusée).
  // `placeProfs` : place de la salle des profs choisie pour une carte posée.
  const appliquer = useCallback(
    (avant: Partie, action: Action, placeProfs?: number): Partie | null => {
      const resultat = jouer(avant, action);
      if (!resultat.ok) return null;
      const evenements = evenementsVisuels(avant, resultat.partie, action);
      const { son, vibration } = retourDAction(
        action,
        evenements,
        mode === 'ordinateur' ? 0 : mode === 'en_ligne' ? moiEnLigne : null,
      );
      if (son) jouerSon(son);
      if (vibration) vibrer(vibration);
      numeroScene.current += 1;
      // Le joueur visé par un effet adverse est prévenu (à deux sur l'appareil, quand il le reprend).
      const avertissement = avertissementDEffet(avant, resultat.partie, action);
      const vise = mode === 'ordinateur' ? 0 : mode === 'en_ligne' ? moiEnLigne : avertissement?.pour;
      if (avertissement && avertissement.pour === vise) {
        const id = numeroScene.current;
        setAvertissements((liste) => [...liste.slice(-2), { ...avertissement, id }]);
      }
      const voulus =
        action.type === 'poser' && placeProfs !== undefined
          ? { ...emplacements, [action.carte]: placeProfs }
          : emplacements;
      const places = avant.regles.places_salle_des_profs;
      setEmplacements(
        noterEmplacements(resultat.partie.joueurs.map((j) => rangerSalleDesProfs(j.salleDesProfs, voulus, places))),
      );
      if (action.type === 'poser') {
        const main = avant.joueurs[avant.actif].main;
        setPose({
          id: numeroScene.current,
          uid: action.carte,
          joueur: avant.actif,
          index: main.findIndex((c) => c.uid === action.carte),
          nombre: main.length,
        });
      }
      setScene({
        ...evenements,
        id: numeroScene.current,
        places: emplacements,
        journalAvant: avant.journal.length,
      });
      setPartie(resultat.partie);
      return resultat.partie;
    },
    [mode, emplacements, moiEnLigne],
  );
  const finPose = useCallback(() => setPose(null), []);
  const fermerAvertissement = useCallback(
    (id: number) => setAvertissements((liste) => liste.filter((a) => a.id !== id)),
    [],
  );

  // Le défi du jour se joue contre l'ordinateur, avec les decks du jour.
  const commencerDefi = () => {
    enLigne.arreterRecherche();
    setMode('ordinateur');
    setDefiEnCours({ jour: defi.jour, dejaGagne: gagneAujourdhui });
    lancer(partieDuDefi(defi, catalogue, regles));
  };

  // Partie guidée : decks et coups de l'ordinateur écrits d'avance dans data/tutoriel.json.
  const commencerTutoriel = () => {
    enLigne.arreterRecherche();
    setMode('ordinateur');
    setDefiEnCours(null);
    lancer(partieDuTutoriel(tutoriel, catalogue, regles));
    setGuide({ etape: 0, action: 0 });
  };

  const commencer = () => {
    enLigne.arreterRecherche();
    setDefiEnCours(null);
    const aleatoire = aleatoireAvecGraine(Date.now() % 4294967296);
    const deck1 =
      deckChoisi && erreurs.length === 0 ? cartesDuDeck(deckChoisi) : deckAuHasard(catalogue, regles, aleatoire);
    lancer(
      creerPartie({
        decks: [deck1, deckAuHasard(catalogue, regles, aleatoire)],
        catalogue,
        regles,
        aleatoire,
      }),
    );
  };

  // Tour de l'ordinateur (joueur 2), ou sa réaction à un effet du joueur 1 : il choisit tout son tour,
  // puis ses actions sont jouées une à une pour qu'on voie chaque coup.
  const coupVisible = scene !== null && (scene.attaquant !== null || scene.variations.length > 0);
  useEffect(() => {
    // Pendant qu'une carte est posée (animation), l'ordinateur attend. En partie guidée, il suit l'étape.
    if (!partie || mode !== 'ordinateur' || partie.vainqueur !== null || pose || guide) return;
    if (fileOrdinateur.length > 0) {
      const minuteur = setTimeout(
        () => {
          const [action, ...reste] = fileOrdinateur;
          setFileOrdinateur(reste);
          appliquer(partie, action);
        },
        coupVisible ? DELAI_APRES_COUP : DELAI_ACTION,
      );
      return () => clearTimeout(minuteur);
    }
    if (joueurQuiJoue(partie) !== 1) return;
    const minuteur = setTimeout(() => {
      const [action, ...reste] = jouerTourOrdinateur(partie).actions;
      if (!action) return;
      setFileOrdinateur(reste);
      appliquer(partie, action);
    }, DELAI_ORDINATEUR);
    return () => clearTimeout(minuteur);
  }, [partie, mode, fileOrdinateur, appliquer, coupVisible, pose, guide]);

  // Partie guidée : l'ordinateur joue les actions de son étape, une à une.
  useEffect(() => {
    if (!partie || !guide || etapeGuidee?.genre !== 'ordinateur' || partie.vainqueur !== null || pose) return;
    const minuteur = setTimeout(
      () => {
        const action = actionAttendue(partie, etapeGuidee.actions[guide.action]);
        // Le déroulé a été vérifié avant de proposer la partie guidée (erreurDuTutoriel).
        if (!action || !appliquer(partie, action)) return;
        setGuide(
          guide.action + 1 < etapeGuidee.actions.length
            ? { etape: guide.etape, action: guide.action + 1 }
            : { etape: guide.etape + 1, action: 0 },
        );
      },
      guide.action === 0 ? DELAI_ORDINATEUR : coupVisible ? DELAI_APRES_COUP : DELAI_ACTION,
    );
    return () => clearTimeout(minuteur);
  }, [partie, guide, etapeGuidee, pose, appliquer, coupVisible]);

  // Les cartes licenciées restent affichées le temps de leur animation.
  useEffect(() => {
    if (!scene) return;
    const minuteur = setTimeout(() => setScene(null), DUREE_SCENE);
    return () => clearTimeout(minuteur);
  }, [scene]);

  // Fin de partie, une seule fois par partie : quêtes, défi du jour et historique.
  useEffect(() => {
    if (!partie || mode === 'en_ligne' || partie.vainqueur === null || signalee.current) return;
    signalee.current = true;
    if (guide) {
      // La partie guidée ne compte ni pour les quêtes ni dans l'historique.
      marquerVu();
    } else {
      signaler({ type: 'jouer_combats' });
      if (mode === 'ordinateur' && partie.vainqueur === 0) signaler({ type: 'gagner_combats' });
      if (defiEnCours && partie.vainqueur === 0) victoire(defiEnCours.jour);
      enregistrer(partie, defiEnCours ? 'defi' : mode);
    }
    // À deux, il y a toujours un gagnant devant l'écran.
    const gagne = mode === 'deux' || partie.vainqueur === 0;
    setTimeout(() => {
      jouerSon(gagne ? 'victoire' : 'defaite');
      vibrer(gagne ? 'succes' : 'forte');
    }, 450);
  }, [partie, mode, signaler, defiEnCours, victoire, enregistrer, guide, marquerVu]);

  // --- Partie en ligne : chaque appareil rejoue les coups avec le moteur et refuse un coup interdit.

  // Partie en ligne qu'on joue, ou qui vient de commencer (pas pendant une partie sur l'appareil).
  const idSuivi = idEnLigne ?? (partie === null ? enLigne.partieEnCours : null);

  const refuser = useCallback((doc: PartieEnLigne, par: 0 | 1, raison: string) => {
    setRefus({ par, raison });
    annuler(doc.id).catch(() => undefined);
  }, []);

  // Document reçu : première lecture (la partie est rejouée d'un coup), nouveaux coups de
  // l'adversaire (mis dans la file), ou fin de partie.
  const recevoir = useRef<(doc: PartieEnLigne | null) => void>(() => undefined);
  useEffect(() => {
    recevoir.current = (doc) => {
      if (!doc || !utilisateur) return;
      const moiDoc = indiceDe(doc, utilisateur.uid);
      if (moiDoc === null) return;
      if (idEnLigne !== doc.id) {
        if (doc.statut !== 'en_cours') return;
        const autreDoc = moiDoc === 0 ? 1 : 0;
        let probleme =
          doc.version !== version
            ? 'ton adversaire n’a pas la même version du jeu (relancez le jeu tous les deux).'
            : erreurDeckRecu(doc.decks[autreDoc], catalogue, regles);
        let rejouee: ReturnType<typeof rejouer> | null = null;
        if (!probleme) {
          try {
            rejouee = rejouer(doc, catalogue, regles);
          } catch (e) {
            probleme = (e as Error).message;
          }
        }
        if (!rejouee) {
          setMessageEnLigne(`Partie en ligne annulée : ${probleme}`);
          annuler(doc.id).catch(() => undefined);
          return;
        }
        enLigne.arreterRecherche();
        setMode('en_ligne');
        setDefiEnCours(null);
        setIdEnLigne(doc.id);
        setDocEnLigne(doc);
        setFileEnLigne([]);
        setRefus(null);
        setMessageEnLigne(null);
        coupsBruts.current = doc.coupsBruts;
        coupsConnus.current = doc.coups.length;
        lancer(rejouee.partie);
        if (rejouee.refus) refuser(doc, doc.coups[rejouee.refus.coup]?.par ?? autreDoc, rejouee.refus.raison);
        else if (rejouee.partie.vainqueur !== null && rejouee.partie.vainqueur !== moiDoc) {
          terminer(doc, rejouee.partie.vainqueur, 'fin').catch(() => undefined);
        }
        return;
      }
      setDocEnLigne(doc);
      if (doc.coupsBruts.length >= coupsBruts.current.length) coupsBruts.current = doc.coupsBruts;
      if (doc.coups.length > coupsConnus.current) {
        const nouveaux = doc.coups.slice(coupsConnus.current);
        coupsConnus.current = doc.coups.length;
        setFileEnLigne((file) => [...file, ...nouveaux]);
      } else if (doc.coups.length < coupsConnus.current) {
        // Un coup envoyé n'a pas été accepté (la partie venait de finir) : on repart du document.
        const rejouee = rejouer(doc, catalogue, regles);
        coupsBruts.current = doc.coupsBruts;
        coupsConnus.current = doc.coups.length;
        setFileEnLigne([]);
        setPartie(rejouee.partie);
      }
      if (doc.statut === 'terminee' && doc.vainqueur !== null && partie && !signalee.current) {
        // Fin de partie, une seule fois : quêtes, historique, son.
        signalee.current = true;
        const gagne = doc.vainqueur === moiDoc;
        signaler({ type: 'jouer_combats' });
        if (gagne) signaler({ type: 'gagner_combats' });
        // Partie rejouée depuis le document : l'état affiché n'a pas toujours encore le dernier coup.
        let finale = partie;
        try {
          finale = rejouer(doc, catalogue, regles).partie;
        } catch {
          // On garde l'état affiché.
        }
        // Gagnée sur le plateau seulement si la partie rejouée a le même vainqueur (pas un abandon,
        // un temps écoulé ou un coup refusé) : sinon, pas de victoire parfaite ni de record de vitesse.
        enregistrer({ ...finale, vainqueur: doc.vainqueur }, 'en_ligne', moiDoc, finale.vainqueur === doc.vainqueur);
        setTimeout(() => {
          jouerSon(gagne ? 'victoire' : 'defaite');
          vibrer(gagne ? 'succes' : 'forte');
        }, 450);
      }
    };
  });
  useEffect(() => {
    if (!idSuivi) return;
    return ecouterPartie(idSuivi, (doc) => recevoir.current(doc));
  }, [idSuivi]);

  // Coups de l'adversaire : vérifiés, puis joués un à un pour qu'on les voie.
  useEffect(() => {
    if (!partie || mode !== 'en_ligne' || !docEnLigne || pose || refus || fileEnLigne.length === 0) return;
    const minuteur = setTimeout(
      () => {
        const [coup, ...reste] = fileEnLigne;
        setFileEnLigne(reste);
        const verifie = verifierCoup(partie, coup);
        const apres = verifie.ok && coup.action ? appliquer(partie, coup.action) : null;
        if (!verifie.ok || !apres) {
          refuser(docEnLigne, coup.par, verifie.ok ? 'coup illisible' : verifie.raison);
          return;
        }
        if (reste.length > 0) return;
        const faux = aQuiIncorrect(docEnLigne, apres);
        if (faux) refuser(docEnLigne, coup.par, faux);
        else if (apres.vainqueur !== null && apres.vainqueur !== moiEnLigne) {
          terminer(docEnLigne, apres.vainqueur, 'fin').catch(() => undefined);
        }
      },
      coupVisible ? DELAI_APRES_COUP : DELAI_COUP_EN_LIGNE,
    );
    return () => clearTimeout(minuteur);
  }, [partie, mode, docEnLigne, pose, refus, fileEnLigne, appliquer, coupVisible, refuser, moiEnLigne]);

  // L'heure avance pendant une partie en ligne, pour voir quand l'adversaire ne joue plus.
  const enLigneEnCours = mode === 'en_ligne' && docEnLigne?.statut === 'en_cours';
  useEffect(() => {
    if (!enLigneEnCours) return;
    const minuteur = setInterval(() => setMaintenant(Date.now()), 5000);
    return () => clearInterval(minuteur);
  }, [enLigneEnCours]);

  if (!partie) {
    return (
      <EcranDefilant>
        <Titre>Combat</Titre>
        <EnLigneEnCours />
        {messageEnLigne ? <Texte style={styles.messageErreur}>{messageEnLigne}</Texte> : null}
        {tutorielJouable && tutorielVu === false ? (
          <Panneau or style={styles.defi}>
            <View style={styles.defiEnTete}>
              <Pastille or>Première fois ?</Pastille>
            </View>
            <Text style={styles.defiNom}>Partie guidée</Text>
            <Texte>
              Apprends à jouer en quelques tours contre l’ordinateur : poser, déplacer, attaquer, effets, sorts et
              réactions.
            </Texte>
            <View style={styles.choixRangee}>
              <Bouton titre="Commencer" onPress={commencerTutoriel} style={styles.flex} />
              <Bouton titre="Plus tard" variante="violet" onPress={marquerVu} style={styles.flex} />
            </View>
          </Panneau>
        ) : null}
        <Panneau or style={styles.defi}>
          <View style={styles.defiEnTete}>
            <Pastille or>Défi du jour</Pastille>
            {serie > 0 ? (
              <Text style={styles.serie}>
                🔥 {serie} jour{serie > 1 ? 's' : ''} d’affilée
              </Text>
            ) : null}
          </View>
          <Text style={styles.defiNom}>{defi.variante.nom}</Text>
          <Texte>{defi.variante.texte}</Texte>
          <Texte doux style={styles.petit}>
            Decks imposés contre l’ordinateur, les mêmes pour tous les joueurs aujourd’hui.{' '}
            {gagneAujourdhui
              ? 'Réussi aujourd’hui ✓ : reviens demain pour un nouveau défi.'
              : recompense > 0
                ? `Première victoire du jour : ${recompense} booster${recompense > 1 ? 's' : ''} bonus.`
                : ''}
          </Texte>
          <Bouton
            titre={gagneAujourdhui ? 'Rejouer le défi' : 'Relever le défi'}
            variante={gagneAujourdhui ? 'violet' : 'or'}
            onPress={commencerDefi}
          />
        </Panneau>
        <SousTitre>Partie libre</SousTitre>
        <Panneau style={styles.partieLibre}>
          <PastilleIcone icone="◎" taille={40} />
          <View style={styles.flex}>
            <Texte>
              Fais tomber la moyenne adverse sous 1
              {regles.partiels
                ? regles.partiels.mort_subite
                  ? `. À partir de la semaine ${regles.partiels.semaines}, mort subite : chaque attaque licencie la carte visée${
                      regles.partiels.perte_par_tour ? `, et chaque tour coûte ${regles.partiels.perte_par_tour} de moyenne` : ''
                    }`
                  : `, ou aie la meilleure aux partiels de la semaine ${regles.partiels.semaines}`
                : ''}
              .
            </Texte>
            <Texte doux style={styles.petit}>
              Règles provisoires : {regles.actions_par_tour} actions par tour, main de départ de {regles.main_depart}{' '}
              cartes.
              {regles.calendrier ? ` Un événement du calendrier toutes les ${regles.calendrier.tous_les} semaines.` : ''}
              {regles.cafe ? ' Un café paie l’effet d’un prof.' : ''}
            </Texte>
            {tutorielJouable && tutorielVu ? (
              <Bouton titre="Revoir la partie guidée" variante="discret" petit onPress={commencerTutoriel} style={styles.revoir} />
            ) : null}
          </View>
        </Panneau>
        <SousTitre>Adversaire</SousTitre>
        <View style={styles.choixRangee}>
          <Choix
            actif={mode === 'ordinateur'}
            icone="◈"
            titre="Partir en partiel"
            detail="Contre l'ordinateur"
            onPress={() => setMode('ordinateur')}
          />
          <Choix actif={mode === 'deux'} icone="⚇" titre="À deux" detail="Sur cet appareil" onPress={() => setMode('deux')} />
          <Choix
            actif={mode === 'en_ligne'}
            icone="◉"
            titre="En ligne"
            detail="Contre un joueur"
            onPress={() => setMode('en_ligne')}
          />
        </View>
        <SousTitre>Deck</SousTitre>
        <Panneau>
          {deckChoisi && erreurs.length === 0 ? (
            <Texte>{mode === 'en_ligne' ? 'Toi' : 'Joueur 1'} : ton deck « {deckChoisi.nom} ».</Texte>
          ) : (
            <Texte>
              {mode === 'en_ligne' ? 'Toi' : 'Joueur 1'} : deck tiré au hasard (
              {deckChoisi ? `« ${deckChoisi.nom} » n'est pas valide : ${erreurs[0]}` : erreurs[0]}
              ).
            </Texte>
          )}
          <Texte>
            {mode === 'en_ligne' ? 'Ton adversaire : son propre deck.' : 'Joueur 2 : deck tiré au hasard.'}
          </Texte>
          {enEssai.size > 0 ? (
            <Texte doux style={styles.petit}>
              {enEssai.size} personnages sur {personnages.length} n’ont pas encore de vie ni d’attaque : ils jouent avec{' '}
              {regles.partie_essai.vie} de vie et {regles.partie_essai.attaque} d’attaque,
              valeurs réglées dans data/regles.json.
            </Texte>
          ) : null}
        </Panneau>
        {mode === 'en_ligne' ? <PanneauEnLigne /> : <Bouton titre="Lancer la partie" onPress={commencer} />}
      </EcranDefilant>
    );
  }

  // Joueur qui doit jouer : le joueur actif, ou celui qui peut réagir à un effet.
  const qui = joueurQuiJoue(partie);
  // Joueur dont on montre la main (camp de gauche) : toi contre l'ordinateur ou en ligne, celui qui joue à deux.
  const moi: 0 | 1 = mode === 'ordinateur' ? 0 : mode === 'en_ligne' ? (moiEnLigne ?? 0) : qui;
  const autre: 0 | 1 = moi === 0 ? 1 : 0;
  const nomJoueur = (indice: 0 | 1) =>
    mode === 'ordinateur'
      ? indice === 0
        ? 'Toi'
        : "L'ordinateur"
      : mode === 'en_ligne'
        ? indice === moi
          ? 'Toi'
          : (docEnLigne?.pseudos[indice] ?? 'Adversaire')
        : `Joueur ${indice + 1}`;
  const enLigneDoc = mode === 'en_ligne' ? docEnLigne : null;
  // En ligne, le journal nomme les joueurs par leur pseudo.
  const journal = enLigneDoc ? partie.journal.map((ligne) => avecPseudos(ligne, enLigneDoc.pseudos)) : partie.journal;

  if (mode === 'deux' && partie.vainqueur === null && devant !== qui) {
    return (
      <EcranDefilant>
        <View style={styles.passage}>
          <Titre style={styles.centreTexte}>
            {partie.reaction ? `Le joueur ${qui + 1} peut réagir` : `Au tour du joueur ${qui + 1}`}
          </Titre>
          <Texte doux style={styles.centreTexte}>
            Passe l’appareil sans regarder sa main.
          </Texte>
          <Bouton titre={`Je suis le joueur ${qui + 1}`} onPress={() => setDevant(qui)} />
        </View>
      </EcranDefilant>
    );
  }

  // En ligne, la partie peut aussi finir par un abandon, le temps ou un coup refusé.
  const vainqueur = enLigneDoc?.statut === 'terminee' ? enLigneDoc.vainqueur : partie.vainqueur;
  const annulee = enLigneDoc !== null && (refus !== null || enLigneDoc.statut === 'annulee');
  const fin = vainqueur !== null || annulee;
  // En ligne, on joue une fois les coups de l'adversaire montrés, tant que la partie n'est pas finie.
  const aMoi = qui === moi && !fin && (!enLigneDoc || fileEnLigne.length === 0);
  const reaction = partie.reaction;
  const avertissementVu = fin ? null : (avertissements.find((a) => a.pour === moi) ?? null);
  // Partie guidée : étape où le joueur doit agir (null pendant une explication ou le tour de l'ordinateur).
  const etapeJoueur = etapeGuidee?.genre === 'joueur' ? etapeGuidee : null;
  // Pendant une réaction, on répond avec les boutons ; pendant une pose, on regarde la carte.
  const peutChoisir = aMoi && !reaction && !pose && (!guide || etapeJoueur !== null);
  // En partie guidée, seule l'action de l'étape est permise.
  const actions = !aMoi
    ? []
    : guide
      ? etapeJoueur
        ? actionsDeLEtape(partie, etapeJoueur.action)
        : []
      : actionsPossibles(partie);
  // Partie guidée : carte à toucher pour l'étape, en surbrillance tant qu'elle n'est pas choisie.
  const carteGuidee = peutChoisir && etapeJoueur && actions[0] ? carteDeLAction(actions[0]) : null;
  const texteGuide =
    guide && etapeGuidee && etapeGuidee.genre !== 'explication' && partie.vainqueur === null ? etapeGuidee.texte : null;
  const numeroGuide = guide ? `${Math.min(guide.etape + 1, tutoriel.etapes.length)}/${tutoriel.etapes.length}` : '';
  const etapeSuivante = () => setGuide((g) => (g ? { etape: g.etape + 1, action: 0 } : g));
  const actionsCarte = selection && peutChoisir ? actions.filter((a) => carteDeLAction(a) === selection) : [];
  const mainMoi = partie.joueurs[moi].main;
  const mainAutre = partie.joueurs[autre].main;
  // Reda (le tour où son effet a été joué) ou journée portes ouvertes : la main adverse se voit.
  const mainAdverseVisible = voitMainAdverse(partie, moi);
  // Calendrier : semaine en cours, événement de la semaine et prochain événement.
  const semaine = semaineDuTour(partie.tour);
  const semaines = partie.regles.partiels?.semaines ?? null;
  const evenement = evenementEnCours(partie);
  const prochain = prochainEvenement(partie);
  // Mort subite : à partir de la semaine des partiels, chaque attaque licencie la carte visée.
  const mortSubite = enMortSubite(partie);
  const annonceSemaine = evenement
    ? { surtitre: `📅 Semaine ${semaine} · calendrier`, titre: evenement.nom, texte: evenement.texte }
    : mortSubite && semaine === semaines
      ? {
          surtitre: `💀 Semaine ${semaine} · partiels`,
          titre: 'Mort subite',
          texte: partie.regles.partiels?.perte_par_tour
            ? `Chaque attaque licencie la carte visée, et chaque joueur perd ${partie.regles.partiels.perte_par_tour} de moyenne à chacun de ses tours.`
            : 'Chaque attaque licencie la carte visée, jusqu’à ce qu’un joueur perde.',
        }
      : null;
  // Carte survolée, retrouvée dans la partie pour afficher sa vie du moment.
  const carteSurvolee = survol ? (carteParUid(partie, survol.uid) ?? null) : null;
  const evenementsDeLaFrise = (partie.calendrier ?? []).flatMap((prevu) => {
    const ev = partie.regles.calendrier?.evenements.find((e) => e.id === prevu.id);
    return ev ? [{ semaine: prevu.semaine, nom: ev.nom }] : [];
  });
  const cleAnnonce = annonceSemaine ? `${numeroPartie}-${semaine}` : null;
  const carteChoisie = selection ? (carteParUid(partie, selection) ?? null) : null;
  const dansMain = mainMoi.some((c) => c.uid === selection);
  const aMoiCarte = dansMain || cartesDuPlateau(partie.joueurs[moi]).some((c) => c.uid === selection);
  // Une carte de la main se pose (personnage) ou se joue (sort) ; une carte posée suit le menu.
  const gesteActif: Geste | null = dansMain ? (carteChoisie?.genre === 'sort' ? 'sort' : 'poser') : geste;
  const posable = gesteActif === 'poser' && actionsCarte.some((a) => a.type === 'poser');

  // Ce qu'on peut toucher pour jouer la carte choisie.
  const visibles = new Set([
    ...cartesDuPlateau(partie.joueurs[0]).map((c) => c.uid),
    ...cartesDuPlateau(partie.joueurs[1]).map((c) => c.uid),
    ...mainMoi.map((c) => c.uid),
  ]);
  const { parCible, enBoutons } =
    gesteActif === 'poser'
      ? { parCible: new Map<string, Action[]>(), enBoutons: [] as Action[] }
      : actionsDuGeste(actionsCarte, gesteActif, visibles);

  const faire = (action: Action, placeProfs?: number) => {
    const apres = appliquer(partie, action, placeProfs);
    if (!apres) return;
    // Partie guidée : l'action de l'étape est faite, on passe à la suivante.
    if (etapeJoueur) etapeSuivante();
    if (enLigneDoc) {
      // Le coup part en ligne ; l'appareil de l'adversaire le vérifiera.
      coupsBruts.current = [...coupsBruts.current, coupAEnvoyer(moi, action)];
      coupsConnus.current += 1;
      envoyerCoup(enLigneDoc.id, coupsBruts.current, aQuiApres(apres)).catch(() => undefined);
      if (apres.vainqueur !== null && apres.vainqueur !== moi) {
        terminer(enLigneDoc, apres.vainqueur, 'fin').catch(() => undefined);
      }
    }
    setSelection(null);
    setGeste(null);
  };

  // En ligne : abandonner (après confirmation), ou gagner quand l'adversaire ne joue plus.
  const abandonner = () => {
    setConfirmerAbandon(false);
    if (enLigneDoc) terminer(enLigneDoc, autre, 'abandon').catch(() => undefined);
  };
  const attenteAdverse = enLigneDoc ? attenteDeLAutre(enLigneDoc, moi, maintenant) : 0;
  const reclamable = enLigneDoc !== null && !annulee && peutReclamerLaVictoire(enLigneDoc, moi, maintenant);
  const reclamer = () => {
    if (!enLigneDoc) return;
    setMessageEnLigne(null);
    terminer(enLigneDoc, moi, 'temps').catch(() =>
      setMessageEnLigne('Pas encore : réessaie dans quelques secondes.'),
    );
  };

  // Toucher une cible en surbrillance joue l'action.
  const viser = (cle: string) => {
    const possibles = parCible.get(cle) ?? [];
    if (possibles.length > 0) faire(possibles[0]);
  };

  const choisir = (uid: string | null) => {
    // Toucher de nouveau la carte choisie la lâche.
    setSelection(uid === selection ? null : uid);
    setGeste(null);
  };

  const choisirGeste = (choix: Geste) => {
    if (choix === 'effet') {
      // Un effet sans cible se joue tout de suite ; sinon on touche sa cible (ou on choisit l'option).
      const effet = actionsDuGeste(actionsCarte, 'effet', visibles);
      if (effet.parCible.size === 0 && effet.enBoutons.length === 1) {
        faire(effet.enBoutons[0]);
        return;
      }
    }
    setGeste(geste === choix ? null : choix);
  };

  const titreFin = !fin
    ? null
    : annulee
      ? 'Partie annulée'
      : mode === 'ordinateur' || mode === 'en_ligne'
      ? vainqueur === moi
        ? defiEnCours
          ? 'Défi réussi !'
          : 'Victoire !'
        : 'Défaite…'
      : `Le joueur ${(vainqueur ?? 0) + 1} gagne !`;
  // Fin d'une partie en ligne : comment elle a fini, et les points de classement.
  const pseudoAutre = nomJoueur(autre);
  const messageEnLigneFin = !enLigneDoc || !fin
    ? null
    : annulee
      ? refus
        ? `${refus.par === moi ? 'Un de tes coups' : `Un coup de ${pseudoAutre}`} a été refusé (${refus.raison.charAt(0).toLowerCase()}${refus.raison.slice(1).replace(/\.$/, '')}). Personne ne gagne de points.`
        : 'Un coup a été refusé : personne ne gagne de points.'
      : enLigneDoc.statut !== 'terminee'
        ? vainqueur === moi
          ? reclamable
            ? `${pseudoAutre} ne confirme pas sa défaite : réclame ta victoire.`
            : `En attente de ${pseudoAutre} pour compter la partie…`
          : 'Défaite enregistrée…'
        : [
            enLigneDoc.raison === 'abandon'
              ? vainqueur === moi
                ? `${pseudoAutre} a abandonné.`
                : 'Tu as abandonné.'
              : enLigneDoc.raison === 'temps'
                ? vainqueur === moi
                  ? `${pseudoAutre} ne jouait plus.`
                  : `Tu n’as pas joué pendant ${MINUTES_SANS_JOUER} minutes.`
                : null,
            vainqueur === moi
              ? `+${POINTS_VICTOIRE} points au classement.`
              : `−${POINTS_DEFAITE} points au classement.`,
          ]
            .filter(Boolean)
            .join(' ');
  const messageDefi =
    !defiEnCours || !fin
      ? null
      : vainqueur !== 0
        ? 'Même défi, mêmes cartes : retente ta chance.'
        : defiEnCours.dejaGagne || recompense === 0
          ? 'Tu avais déjà gagné le défi aujourd’hui.'
          : `+${recompense} booster${recompense > 1 ? 's' : ''} bonus, à ouvrir dans l’onglet Boosters.`;

  const messageGuide = guide && fin ? tutoriel.fin : null;
  // Partie finie aux partiels : les moyennes comparées.
  const messagePartiels =
    fin && partie.finAuxPartiels
      ? `Fin du semestre : partiels ! Moyennes ${partie.joueurs[moi].moyenne} contre ${partie.joueurs[autre].moyenne}${
          partie.joueurs[moi].moyenne === partie.joueurs[autre].moyenne ? ', égalité départagée' : ''
        }.`
      : null;

  const consigne = fin
    ? ''
    : reaction
      ? aMoi
        ? 'À toi de réagir'
        : `${nomJoueur(qui)} réfléchit…`
      : enLigneDoc && qui !== moi && attenteAdverse > 60000
        ? `${nomJoueur(qui)} ne joue plus depuis ${Math.floor(attenteAdverse / 60000)} min`
        : !aMoi
        ? `${nomJoueur(partie.actif)} joue…`
        : pose
          ? ''
          : carteChoisie && aMoiCarte && peutChoisir && actionsCarte.length === 0
            ? guide
              ? 'Pas maintenant : suis la consigne'
              : dansMain
                ? (raisonInterdite(partie, { type: carteChoisie.genre === 'sort' ? 'sort' : 'poser', carte: carteChoisie.uid }) ?? '').replace(/\.$/, '')
                : 'Rien à faire avec cette carte pour l’instant'
            : posable
            ? 'Choisis une place en salle des profs'
            : parCible.size > 0
              ? 'Touche une cible'
              : 'À toi de jouer';

  const d = taille
    ? disposer(taille.largeur, taille.hauteur, regles.places_salle_de_classe, regles.places_salle_des_profs)
    : null;

  let table = null;
  if (d) {
    const camp = (indice: 0 | 1) => (indice === moi ? d.soi : d.adverse);
    // Où l'adversaire de chaque joueur se trouve à l'écran, pour l'élan des attaques.
    const vers = (indice: 0 | 1): Direction =>
      d.sens === 'face' ? (indice === moi ? 'haut' : 'bas') : indice === moi ? 'droite' : 'gauche';
    const profsAffiches = ([0, 1] as const).map((j) =>
      rangerSalleDesProfs(partie.joueurs[j].salleDesProfs, emplacements, regles.places_salle_des_profs),
    );
    const placesMain = eventail(mainMoi.length, d.main, d.largeurMain);
    const zoneAdverse = d.eventailAdverse;
    const hauteurDos = d.largeurDos * 1.4;
    const leveeMain = Math.round(d.largeurMain * 0.32);

    // Rectangle d'une carte affichée (main ou plateau), pour ouvrir son menu à côté.
    const rectDe = (uid: string): Rect | null => {
      const i = mainMoi.findIndex((c) => c.uid === uid);
      if (i >= 0) {
        const p = placesMain[i];
        return {
          x: p.x,
          y: p.y - leveeMain,
          largeur: d.largeurMain,
          hauteur: d.largeurMain * FORMAT_CARTE_JEU,
        };
      }
      for (const j of [0, 1] as const) {
        const classe = partie.joueurs[j].salleDeClasse.findIndex((c) => c?.uid === uid);
        if (classe >= 0) return camp(j).classe[classe];
        const profs = profsAffiches[j].findIndex((c) => c?.uid === uid);
        if (profs >= 0) return camp(j).profs[profs];
      }
      return null;
    };

    // Bouton posé sur la zone de l'effet de la carte choisie : jouer son effet, ou son sort quand
    // il n'a pas de cible à toucher.
    const boutonEffet =
      !carteChoisie || !aMoiCarte || !peutChoisir || pose || fin
        ? undefined
        : dansMain
          ? gesteActif === 'sort' && parCible.size === 0 && enBoutons.length === 1
            ? { libelle: LIBELLES_GESTES.sort, onPress: () => faire(enBoutons[0]) }
            : undefined
          : gestesPossibles(actionsCarte).includes('effet')
            ? {
                libelle: geste === 'effet' ? 'Annuler' : LIBELLES_GESTES.effet,
                actif: geste === 'effet',
                onPress: () => choisirGeste('effet'),
              }
            : undefined;

    const carte = (c: CarteEnJeu, indice: 0 | 1, largeur: number, choisissable: boolean) => {
      const cible = parCible.has(c.uid);
      const surbrillance: Surbrillance =
        cible ? 'cible' : selection === c.uid ? 'selection' : carteGuidee === c.uid ? 'cible' : null;
      const onPress = cible ? () => viser(c.uid) : choisissable ? () => choisir(c.uid) : undefined;
      return (
        <CarteAnimee scene={scene} uid={c.uid} vers={vers(indice)} largeur={largeur}>
          <CarteJeu
            partie={partie}
            carte={c}
            rarete={rareteDe(c.idCarte, indice)}
            largeur={largeur}
            surbrillance={surbrillance}
            attenuee={selection !== null && parCible.size > 0 && !cible && selection !== c.uid}
            onPress={onPress}
            boutonEffet={selection === c.uid ? boutonEffet : undefined}
          />
        </CarteAnimee>
      );
    };

    // Carte licenciée par la dernière action : elle encaisse le coup à sa place, puis part à la défausse.
    const fantome = (mort: Mort, rect: Rect) => {
      // Tête en bas, comme toutes les cartes de la défausse.
      const arrivee = { ...camp(mort.joueur).defausse, angle: 180 };
      return (
        <Trajet key={`fantome-${mort.carte.uid}`} depart={rect} arrivee={arrivee} delai={DEPART_DEFAUSSE}>
          <CarteAnimee scene={scene} uid={mort.carte.uid} vers={vers(mort.joueur)} largeur={arrivee.largeur}>
            <CarteJeu
              partie={partie}
              carte={{ ...mort.carte, vie: mort.carte.vieBase, attaque: mort.carte.attaqueBase, etats: [] }}
              rarete={rareteDe(mort.carte.idCarte, mort.joueur)}
              largeur={arrivee.largeur}
            />
          </CarteAnimee>
        </Trajet>
      );
    };

    // Place d'une carte dans la main d'un joueur, à l'écran (celle de l'adversaire est de dos, en haut).
    const placeDansLaMain = (indice: 0 | 1, index: number, nombre: number): Position => {
      if (indice === moi) {
        const p = eventail(nombre, d.main, d.largeurMain)[index] ?? placesMain[0];
        return { x: p.x, y: p.y, largeur: d.largeurMain, hauteur: d.largeurMain * FORMAT_CARTE_JEU, angle: p.angle };
      }
      const p = eventail(nombre, zoneAdverse, d.largeurDos)[index];
      return {
        x: p.x,
        y: d.mainAdverse.hauteur - hauteurDos - (p.y - 10),
        largeur: d.largeurDos,
        hauteur: hauteurDos,
        angle: 180 - p.angle,
      };
    };
    const piochees = new Set(scene?.piochees.map((p) => p.uid) ?? []);
    const enRoutePourLaDefausse = new Set([
      ...(scene?.morts.map((m) => m.carte.uid) ?? []),
      ...(scene?.jetees.map((j) => j.carte.uid) ?? []),
    ]);
    // Cartes piochées (de la pioche à la main) et sorts joués (de la main à la défausse).
    const trajets = scene
      ? [
          ...scene.piochees.map(({ uid, joueur }) => {
            const main = partie.joueurs[joueur].main;
            const arrivee = placeDansLaMain(joueur, main.findIndex((c) => c.uid === uid), main.length);
            const c = main.find((m) => m.uid === uid);
            return (
              <Trajet key={`pioche-${scene.id}-${uid}`} depart={camp(joueur).pioche} arrivee={arrivee}>
                {joueur === moi && c ? (
                  <CarteJeu partie={partie} carte={c} rarete={rareteDe(c.idCarte, joueur)} largeur={arrivee.largeur} />
                ) : (
                  <DosDeCarte largeur={arrivee.largeur} />
                )}
              </Trajet>
            );
          }),
          ...scene.jetees.map((j) => {
            const arrivee = { ...camp(j.joueur).defausse, angle: 180 };
            return (
              <Trajet
                key={`jetee-${scene.id}-${j.carte.uid}`}
                depart={placeDansLaMain(j.joueur, j.index, j.nombre)}
                arrivee={arrivee}
              >
                <CarteJeu
                  partie={partie}
                  carte={j.carte}
                  rarete={rareteDe(j.carte.idCarte, j.joueur)}
                  largeur={arrivee.largeur}
                />
              </Trajet>
            );
          }),
        ]
      : [];

    const place = (cle: string, rect: Rect, contenu: ReactNode, devant = false) => (
      <View key={cle} style={[styles.place, { left: rect.x, top: rect.y, zIndex: devant ? 4 : 1 }]}>
        {contenu}
      </View>
    );

    const salles = ([0, 1] as const).flatMap((indice) => {
      const miens = indice === moi && peutChoisir;
      const joueur = partie.joueurs[indice];
      const elements = [
        ...joueur.salleDeClasse.map((c, p) => {
          const rect = camp(indice).classe[p];
          const cible = !c && miens && parCible.has(clePlace(p));
          return place(
            `classe-${indice}-${p}`,
            rect,
            c ? (
              carte(c, indice, rect.largeur, miens)
            ) : (
              <PlaceVide
                numero={p + 1}
                largeur={rect.largeur}
                cible={cible}
                onPress={cible ? () => viser(clePlace(p)) : undefined}
              />
            ),
            scene?.attaquant?.uid === c?.uid,
          );
        }),
        ...profsAffiches[indice].map((c, p) => {
          const rect = camp(indice).profs[p];
          const enPose = c !== null && pose?.uid === c.uid;
          const cible = !c && indice === moi && posable;
          return place(
            `profs-${indice}-${p}`,
            rect,
            c && !enPose ? (
              carte(c, indice, rect.largeur, miens)
            ) : (
              <PlaceVide
                numero={p + 1}
                largeur={rect.largeur}
                cible={cible}
                onPress={cible && selection ? () => faire({ type: 'poser', carte: selection }, p) : undefined}
              />
            ),
          );
        }),
      ];
      for (const mort of scene?.morts.filter((m) => m.joueur === indice) ?? []) {
        const rect =
          mort.zone === 'classe'
            ? camp(indice).classe[mort.place]
            : camp(indice).profs[scene?.places[mort.carte.uid] ?? mort.place];
        if (rect) elements.push(fantome(mort, rect));
      }
      return elements;
    });

    const entete = (indice: 0 | 1) => {
      const r = camp(indice).entete;
      const joueur = partie.joueurs[indice];
      const visee = indice === autre && parCible.has(CLE_MOYENNE);
      const variation = variationDe(scene, cleMoyenneDe(indice));
      return (
        <Secousse
          key={`entete-${indice}`}
          jeton={variation < 0 && scene ? scene.id : null}
          amplitude={8}
          style={[
            styles.place,
            {
              left: r.x,
              top: r.y,
              width: r.largeur,
              height: r.hauteur,
              zIndex: 5,
            },
          ]}
        >
          {/* Actions restantes du joueur dont c'est le tour, au-dessus de son cadre. */}
          {partie.actif === indice || fin ? (
            <View
              style={[styles.pointsAction, fin && styles.cache]}
              accessibilityLabel={`${partie.actionsRestantes} actions restantes`}
            >
              {Array.from({ length: Math.max(partie.actionsRestantes, 0) }, (_, i) => (
                <View key={i} style={styles.pointAction} />
              ))}
              <Text style={styles.pointsTexte}>
                {partie.actionsRestantes} action{partie.actionsRestantes > 1 ? 's' : ''}
              </Text>
            </View>
          ) : (
            // Heures sup : actions gardées pour son prochain tour.
            <View style={styles.pointsAction}>
              {joueur.heuresSup ? (
                <>
                  <View style={[styles.pointAction, styles.pointHeureSup]} />
                  <Text style={styles.pointsTexte}>
                    +{joueur.heuresSup} heure{joueur.heuresSup > 1 ? 's' : ''} sup
                  </Text>
                </>
              ) : null}
            </View>
          )}
          <Pressable
            onPress={visee ? () => viser(CLE_MOYENNE) : undefined}
            disabled={!visee}
            accessibilityLabel={visee ? 'Attaquer la moyenne adverse' : undefined}
            style={[styles.entete, partie.actif === indice && !fin && styles.enteteActif, visee && styles.enteteVise]}
          >
            <View style={styles.enteteLigne}>
              <Text style={styles.joueurNom} numberOfLines={1}>
                {visee ? '🎯 ' : ''}
                {nomJoueur(indice)}
              </Text>
              {partie.regles.cafe && joueur.cafe ? (
                <Text style={styles.cafe} accessibilityLabel={`${joueur.cafe} café${joueur.cafe > 1 ? 's' : ''}`}>
                  ☕{joueur.cafe > 1 ? joueur.cafe : ''}
                </Text>
              ) : null}
              <Text style={[styles.moyenneValeur, joueur.moyenne < 8 && styles.moyenneBasse]}>
                {joueur.moyenne}
                <Text style={styles.moyenneSur}>/{regles.moyenne_depart}</Text>
              </Text>
              {variation !== 0 && scene ? (
                <ChiffreFlottant key={scene.id} valeur={variation} style={styles.chiffreMoyenne} />
              ) : null}
            </View>
            <View style={styles.barreMoyenne}>
              <BarreAnimee
                part={Math.max(0, Math.min(1, joueur.moyenne / regles.moyenne_depart))}
                colors={joueur.moyenne < 8 ? ['#F07A8C', couleurs.rouge] : degrades.or}
              />
            </View>
          </Pressable>
        </Secousse>
      );
    };

    // Plus de menu au clic : la carte choisie montre ses cibles (déplacement, attaque) et, si elle a
    // un effet ou un sort à jouer, un bouton sur la zone de son effet. Le menu ne s'ouvre que pour
    // choisir entre plusieurs options d'un effet ou d'un sort.
    let menu = null;
    const rectChoisie = carteChoisie && !pose && !fin && !(aMoi && reaction) ? rectDe(carteChoisie.uid) : null;
    const optionsEnMenu = aMoiCarte && peutChoisir && enBoutons.length > 1 && (gesteActif === 'effet' || gesteActif === 'sort');
    if (carteChoisie && rectChoisie && optionsEnMenu) {
      menu = (
        <MenuCarte
          carte={rectChoisie}
          largeurEcran={d.largeur}
          hauteurEcran={d.hauteur}
          auDessus={dansMain}
          aGauche={rectChoisie.x + rectChoisie.largeur / 2 < d.largeur / 2}
          titre={carteChoisie.nom}
          options={enBoutons.map((a) => ({ libelle: libelleAction(partie, a), onPress: () => faire(a) }))}
        />
      );
    }

    // Carte posée : elle sort de la main, s'affiche en grand, puis va à sa place.
    let animationPose = null;
    const cartePosee = pose ? carteParUid(partie, pose.uid) : undefined;
    if (pose && cartePosee) {
      const deMoi = pose.joueur === moi;
      const depart = deMoi
        ? (() => {
            const p = eventail(pose.nombre, d.main, d.largeurMain)[pose.index] ?? placesMain[0];
            return {
              x: (p?.x ?? d.largeur / 2) + d.largeurMain / 2,
              y: (p?.y ?? d.main.y) + (d.largeurMain * FORMAT_CARTE_JEU) / 2,
              largeur: d.largeurMain,
              angle: p?.angle ?? 0,
            };
          })()
        : (() => {
            const p = eventail(pose.nombre, zoneAdverse, d.largeurDos)[pose.index];
            return {
              x: (p?.x ?? d.largeur / 2) + d.largeurDos / 2,
              y: 0,
              largeur: d.largeurDos,
            };
          })();
      const arrivee = camp(pose.joueur).profs[emplacements[pose.uid] ?? 0];
      const largeurGrande = Math.round(Math.min(230, d.largeur * 0.5, (d.plateau.hauteur * 0.7) / FORMAT_CARTE_JEU));
      const centrePlateau = centre(d.plateau);
      animationPose = (
        <PoseAnimee
          key={pose.id}
          depart={depart}
          grand={{
            x: centrePlateau.x,
            y: centrePlateau.y - 20,
            largeur: largeurGrande,
          }}
          arrivee={{ ...centre(arrivee), largeur: arrivee.largeur }}
          onFin={finPose}
        >
          <CarteJeu
            partie={partie}
            carte={cartePosee}
            rarete={rareteDe(cartePosee.idCarte, pose.joueur)}
            largeur={largeurGrande}
          />
        </PoseAnimee>
      );
    }

    const peutPiocher = peutChoisir && actions.some((a) => a.type === 'piocher');
    const peutFinir = peutChoisir && (!guide || actions.some((a) => a.type === 'finir_tour'));
    const boutonsTour = (
      <>
        {peutFinir ? (
          <Pressable
            onPress={() => faire({ type: 'finir_tour' })}
            style={({ pressed }) => [styles.finir, guide !== null && styles.finirGuide, pressed && styles.appuye]}
          >
            <Text style={styles.finirTexte}>Finir le tour</Text>
          </Pressable>
        ) : null}
        {reclamable && !fin ? (
          <Pressable onPress={reclamer} style={({ pressed }) => [styles.finir, pressed && styles.appuye]}>
            <Text style={styles.finirTexte}>Réclamer la victoire</Text>
          </Pressable>
        ) : null}
        {!fin ? (
          <Pressable
            onPress={enLigneDoc ? () => setConfirmerAbandon(true) : quitter}
            accessibilityLabel={guide ? 'Quitter la partie guidée' : 'Abandonner la partie'}
            style={styles.quitter}
          >
            <Text style={styles.quitterTexte}>✕</Text>
          </Pressable>
        ) : null}
      </>
    );

    table = (
      <>
        {/* Toucher le fond referme le menu. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={() => choisir(null)} accessible={false} />

        {/* Main adverse, de dos, en haut de l'écran (face visible pendant le tour de Reda : la toucher
            l'affiche en grand). */}
        <Pressable
          style={[styles.mainAdverse, { height: d.mainAdverse.hauteur }, mainAdverseVisible && styles.mainAdverseVisible]}
          disabled={!mainAdverseVisible}
          onPress={() => setMainAdverseFermee(null)}
          accessibilityLabel={mainAdverseVisible ? 'Voir la main adverse' : undefined}
        >
          {eventail(mainAutre.length, zoneAdverse, d.largeurDos).map((p, i) => (
            <View
              key={mainAutre[i].uid}
              style={[
                styles.place,
                {
                  left: p.x,
                  top: d.mainAdverse.hauteur - hauteurDos - (p.y - 10),
                  transform: [{ rotate: `${mainAdverseVisible ? -p.angle : 180 - p.angle}deg` }],
                },
                piochees.has(mainAutre[i].uid) && styles.cache,
              ]}
            >
              {mainAdverseVisible ? (
                <CarteJeu
                  partie={partie}
                  carte={mainAutre[i]}
                  rarete={rareteDe(mainAutre[i].idCarte, autre)}
                  largeur={d.largeurDos}
                />
              ) : (
                <DosDeCarte largeur={d.largeurDos} />
              )}
            </View>
          ))}
        </Pressable>

        {/* Barre du tour. */}
        <View style={[styles.barreTour, { top: d.barre.y, height: d.barre.hauteur }]}>
          {/* Sur PC, la main adverse est au milieu de cette barre : le texte s'arrête avant. */}
          <View style={[styles.flex, d.sens === 'face' && { maxWidth: d.eventailAdverse.x - 16 }]}>
            <View style={styles.ligneTour}>
              {/* Frise du semestre : un point par semaine, les semaines à événement en couleur. */}
              {semaines ? (
                <FriseSemaines
                  semaine={semaine}
                  semaines={semaines}
                  evenements={evenementsDeLaFrise}
                  mortSubite={!!partie.regles.partiels?.mort_subite}
                  compact={d.sens === 'cote'}
                />
              ) : null}
              <Text style={[styles.consigne, styles.flex]} numberOfLines={1}>
                <Text style={styles.tour}>
                  {defiEnCours ? 'Défi · ' : guide ? 'Partie guidée · ' : ''}
                  {mortSubite ? `S${semaine} · ` : semaines ? '' : `Tour ${partie.tour}`}
                </Text>
                {consigne ? `${semaines && !mortSubite ? '' : '  '}${consigne}` : ''}
              </Text>
            </View>
            {/* Sur PC, le journal complet est à gauche du plateau. */}
            {d.journal ? null : (
              <Text style={styles.journal} numberOfLines={1}>
                {journal[journal.length - 1] ?? ''}
              </Text>
            )}
          </View>
          {d.sens === 'face' ? <View style={styles.flex} /> : null}
          {/* Calendrier : l'événement de la semaine (toucher le réaffiche), ou le prochain. */}
          {prochain && !fin ? (
            <Pressable
              onPress={evenement ? () => setAnnonceFermee(null) : undefined}
              accessibilityLabel={
                evenement
                  ? `Cette semaine : ${evenement.nom}. ${evenement.texte}`
                  : `Semaine ${prochain.semaine} : ${prochain.evenement.nom}`
              }
              style={[styles.puceCalendrier, evenement && styles.puceCalendrierActive]}
            >
              <Text style={styles.puceCalendrierTexte} numberOfLines={1}>
                📅 {evenement ? evenement.nom : `S${prochain.semaine} · ${prochain.evenement.nom}`}
              </Text>
            </Pressable>
          ) : partie.regles.partiels?.mort_subite && semaines && !fin ? (
            <Pressable
              onPress={mortSubite && semaine === semaines ? () => setAnnonceFermee(null) : undefined}
              accessibilityLabel={
                mortSubite ? 'Mort subite : chaque attaque licencie la carte visée.' : `Semaine ${semaines} : mort subite`
              }
              style={[styles.puceCalendrier, mortSubite && styles.puceMortSubite]}
            >
              <Text style={styles.puceCalendrierTexte} numberOfLines={1}>
                💀 {mortSubite ? 'Mort subite' : `S${semaines} · Mort subite`}
              </Text>
            </Pressable>
          ) : null}
          {boutonsTour}
        </View>

        {/* Partie guidée sur téléphone : la consigne prend le haut de l'écran (main adverse et barre du tour). */}
        {texteGuide && !d.journal ? (
          <View style={[styles.bulleHaut, { height: d.barre.y + d.barre.hauteur }]}>
            <Text style={[styles.flex, styles.bulleTexte]} numberOfLines={4}>
              <Text style={styles.bulleNumero}>{numeroGuide} · </Text>
              {texteGuide}
            </Text>
            {boutonsTour}
          </View>
        ) : null}

        {/* Plateau : son camp à gauche, l'adversaire à droite, les salles de classe face à face.
            Voile léger : le ciel étoilé du jeu se voit à travers, comme dans Figma. */}
        <LinearGradient
          colors={['rgba(42,18,56,0.45)', 'rgba(22,9,32,0.2)', 'rgba(42,18,56,0.45)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.plateau, { top: d.plateau.y, height: d.plateau.hauteur }]}
        >
          {d.sens === 'face' ? (
            <View
              style={[
                styles.ligneHorizontale,
                {
                  top: (d.adverse.classe[0].y + d.adverse.classe[0].hauteur + d.soi.classe[0].y) / 2 - d.plateau.y,
                },
              ]}
            />
          ) : (
            <View style={[styles.ligneMilieu, { left: d.largeur / 2 - 0.5 }]} />
          )}
        </LinearGradient>
        {([d.soi, d.adverse] as const).flatMap((c, i) => [
          <View
            key={`cadre-profs-${i}`}
            style={[
              styles.cadre,
              styles.cadreProfs,
              {
                left: c.cadreProfs.x,
                top: c.cadreProfs.y,
                width: c.cadreProfs.largeur,
                height: c.cadreProfs.hauteur,
              },
            ]}
          />,
          <View
            key={`cadre-classe-${i}`}
            style={[
              styles.cadre,
              styles.cadreClasse,
              {
                left: c.cadreClasse.x,
                top: c.cadreClasse.y,
                width: c.cadreClasse.largeur,
                height: c.cadreClasse.hauteur,
              },
            ]}
          />,
        ])}
        {entete(moi)}
        {entete(autre)}
        {d.journal && guide ? (
          texteGuide ? (
            <View
              style={[
                styles.place,
                styles.bulle,
                { left: d.journal.x, top: d.journal.y, width: d.journal.largeur, maxHeight: d.journal.hauteur },
              ]}
            >
              <Text style={styles.bulleNumero}>Partie guidée · {numeroGuide}</Text>
              <Text style={styles.bulleTexteGrand}>{texteGuide}</Text>
            </View>
          ) : null
        ) : d.journal ? (
          <Journal
            key={`journal-${numeroPartie}`}
            zone={d.journal}
            lignes={journal}
            premiereNouvelle={scene?.journalAvant ?? partie.journal.length}
          />
        ) : null}

        {salles}

        {/* Pioches (piles face cachée) et défausses (cartes licenciées, face visible). */}
        {([moi, autre] as const).flatMap((indice) => {
          const c = camp(indice);
          const active = indice === moi && peutPiocher;
          const nombre = partie.joueurs[indice].pioche.length;
          const licenciees = partie.joueurs[indice].licenciement.filter((x) => !enRoutePourLaDefausse.has(x.uid)).slice(-3);
          const epaisseur = Math.min(4, Math.ceil(nombre / 5));
          const decalage = Math.max(1.5, c.pioche.largeur * 0.025);
          return [
            <Pressable
              key={`pioche-${indice}`}
              onPress={active ? () => faire({ type: 'piocher' }) : undefined}
              disabled={!active}
              accessibilityLabel={indice === moi ? `Piocher une carte (${nombre} restantes)` : undefined}
              style={[
                styles.place,
                { left: c.pioche.x, top: c.pioche.y, width: c.pioche.largeur, height: c.pioche.hauteur, zIndex: 5 },
              ]}
            >
              {nombre === 0 ? (
                <View style={[styles.pileVide, { borderRadius: c.pioche.largeur * 0.06 }]} />
              ) : (
                // Quelques dos décalés sous celui du dessus donnent l'épaisseur de la pile.
                Array.from({ length: epaisseur + 1 }, (_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.place,
                      { left: (epaisseur - i) * decalage, top: (epaisseur - i) * decalage },
                      i === epaisseur && active && styles.piocheActive,
                    ]}
                  >
                    <DosDeCarte largeur={c.pioche.largeur - epaisseur * decalage} />
                  </View>
                ))
              )}
              <Text
                style={[styles.compteurPioche, styles.compteurSurPile]}
              >
                {nombre}
              </Text>
            </Pressable>,
            <View
              key={`defausse-${indice}`}
              style={[
                styles.place,
                { left: c.defausse.x, top: c.defausse.y, width: c.defausse.largeur, height: c.defausse.hauteur, zIndex: 4 },
              ]}
            >
              {licenciees.length === 0 ? (
                <View style={[styles.pileVide, { borderRadius: c.defausse.largeur * 0.06 }]}>
                  <Text style={styles.pileVideTexte} numberOfLines={1}>
                    Défausse
                  </Text>
                </View>
              ) : (
                // Les dernières cartes licenciées, empilées face visible mais tête en bas (pour ne
                // pas les confondre avec les cartes en jeu), un peu en désordre.
                licenciees.map((carte, i) => {
                  const rang = licenciees.length - 1 - i;
                  return (
                    <View
                      key={carte.uid}
                      style={[
                        styles.place,
                        { transform: [{ rotate: `${180 + (rang === 0 ? 0 : rang % 2 ? -5 : 4)}deg` }] },
                      ]}
                    >
                      <CarteJeu
                        partie={partie}
                        carte={{ ...carte, vie: carte.vieBase, attaque: carte.attaqueBase, etats: [] }}
                        rarete={rareteDe(carte.idCarte, indice)}
                        largeur={c.defausse.largeur}
                      />
                    </View>
                  );
                })
              )}
            </View>,
          ];
        })}

        {/* Sa main, en éventail en bas de l'écran. */}
        {mainMoi.map((c, i) => {
          const p = placesMain[i];
          const levee = selection === c.uid || survol?.uid === c.uid;
          return (
            <View
              key={c.uid}
              style={[
                styles.place,
                {
                  left: p.x,
                  // Levée, la carte sort entière du bas de l'écran.
                  top: levee ? Math.min(p.y - leveeMain, d.hauteur - d.largeurMain * FORMAT_CARTE_JEU - 6) : p.y,
                  zIndex: levee ? 15 : 6 + i,
                  transform: [{ rotate: `${levee ? 0 : p.angle}deg` }],
                },
                // La carte qui arrive de la pioche apparaît à la fin de son trajet.
                piochees.has(c.uid) && styles.cache,
              ]}
            >
              {carte(c, moi, d.largeurMain, peutChoisir)}
            </View>
          );
        })}

        {trajets}
        {/* Bulle d'infos à côté de la carte survolée (souris). */}
        {carteSurvolee && survol?.rect && !menu ? (
          <ApercuSurvol partie={partie} carte={carteSurvolee} ancre={survol.rect} zone={d} />
        ) : null}
        {menu}
        {animationPose}

        {annonceSemaine && cleAnnonce && annonceFermee !== cleAnnonce && !fin && !avertissementVu ? (
          <AvertissementEffet
            key={`annonce-${cleAnnonce}`}
            id={0}
            zone={d.plateau}
            lanceur=""
            genre="effet"
            nomCarte=""
            nomEffet={null}
            texte={annonceSemaine.texte}
            lignes={[]}
            onFermer={() => setAnnonceFermee(cleAnnonce)}
            annonce={{ surtitre: annonceSemaine.surtitre, titre: annonceSemaine.titre }}
          />
        ) : null}

        {avertissementVu ? (
          <AvertissementEffet
            key={avertissementVu.id}
            id={avertissementVu.id}
            zone={d.plateau}
            lanceur={nomJoueur(avertissementVu.lanceur)}
            genre={avertissementVu.genre}
            nomCarte={avertissementVu.carte.nom}
            nomEffet={avertissementVu.genre === 'sort' ? null : avertissementVu.carte.nomEffet}
            texte={textes.get(avertissementVu.carte.idCarte) ?? null}
            lignes={enLigneDoc ? avertissementVu.lignes.map((l) => avecPseudos(l, enLigneDoc.pseudos)) : avertissementVu.lignes}
            onFermer={fermerAvertissement}
          />
        ) : null}

        {aMoi && reaction ? (
          <View style={[styles.surPlateau, { top: d.plateau.y, height: d.plateau.hauteur }]}>
            <Panneau or style={styles.fenetre}>
              <SousTitre>
                {nomJoueur(partie.actif)}{' '}
                {reaction.genre === 'sort'
                  ? `joue le sort ${reaction.source.nom}`
                  : `utilise l'effet de ${reaction.source.nom}`}
              </SousTitre>
              {textes.get(reaction.source.idCarte) ? <Texte>{textes.get(reaction.source.idCarte)}</Texte> : null}
              <Texte doux>Tu peux réagir avant que l’effet s’applique.</Texte>
              {actions.map((action, i) => (
                <Bouton
                  key={i}
                  titre={libelleAction(partie, action)}
                  variante={action.type === 'laisser_passer' ? 'violet' : 'or'}
                  onPress={() => faire(action)}
                />
              ))}
            </Panneau>
          </View>
        ) : null}

        {etapeGuidee?.genre === 'explication' && !fin && !pose ? (
          <View style={[styles.surPlateau, { top: d.plateau.y, height: d.plateau.hauteur }]}>
            <Panneau or style={styles.fenetre}>
              <Text style={styles.bulleNumero}>Partie guidée · {numeroGuide}</Text>
              {etapeGuidee.titre ? <SousTitre>{etapeGuidee.titre}</SousTitre> : null}
              <Texte>{etapeGuidee.texte}</Texte>
              <Bouton titre="Continuer" onPress={etapeSuivante} />
            </Panneau>
          </View>
        ) : null}

        {titreFin ? (
          <View style={[styles.surPlateau, { top: d.plateau.y, height: d.plateau.hauteur }]}>
            <Panneau or style={styles.fenetre}>
              <Titre style={styles.centreTexte}>{titreFin}</Titre>
              <Texte doux style={styles.centreTexte}>
                Moyennes : {nomJoueur(0)} {partie.joueurs[0].moyenne}, {nomJoueur(1)} {partie.joueurs[1].moyenne}, en{' '}
                {partie.tour} tour{partie.tour > 1 ? 's' : ''}.
              </Texte>
              {messageDefi ? <Texte style={[styles.centreTexte, styles.messageDefi]}>{messageDefi}</Texte> : null}
              {messageGuide ? <Texte style={[styles.centreTexte, styles.messageDefi]}>{messageGuide}</Texte> : null}
              {messagePartiels ? <Texte style={[styles.centreTexte, styles.messageDefi]}>{messagePartiels}</Texte> : null}
              {messageEnLigneFin ? (
                <Texte style={[styles.centreTexte, styles.messageDefi]}>{messageEnLigneFin}</Texte>
              ) : null}
              {messageEnLigne ? <Texte style={[styles.centreTexte, styles.messageErreur]}>{messageEnLigne}</Texte> : null}
              {reclamable ? <Bouton titre="Réclamer la victoire" onPress={reclamer} /> : null}
              <View style={styles.choixRangee}>
                <Bouton
                  titre={enLigneDoc ? 'Rejouer en ligne' : 'Rejouer'}
                  onPress={
                    enLigneDoc
                      ? () => {
                          quitter();
                          enLigne.chercher();
                        }
                      : guide
                        ? commencerTutoriel
                        : defiEnCours
                          ? commencerDefi
                          : commencer
                  }
                  style={styles.flex}
                />
                <Bouton titre="Retour" variante="violet" onPress={quitter} style={styles.flex} />
              </View>
            </Panneau>
          </View>
        ) : null}

        {mainAdverseVisible && mainAdverseFermee !== partie.tour && !fin ? (
          <View style={[styles.surPlateau, { top: d.plateau.y, height: d.plateau.hauteur }]}>
            <Panneau or style={styles.fenetre}>
              <SousTitre style={styles.centreTexte}>Main adverse</SousTitre>
              {mainAutre.length === 0 ? (
                <Texte doux style={styles.centreTexte}>
                  Elle est vide.
                </Texte>
              ) : (
                <View style={styles.mainVue}>
                  {mainAutre.map((c) => (
                    <CarteJeu
                      key={c.uid}
                      partie={partie}
                      carte={c}
                      rarete={rareteDe(c.idCarte, autre)}
                      largeur={Math.min(90, (d.largeur - 80) / Math.min(mainAutre.length, 4) - 8)}
                    />
                  ))}
                </View>
              )}
              <Bouton titre="Fermer" variante="violet" onPress={() => setMainAdverseFermee(partie.tour)} />
            </Panneau>
          </View>
        ) : null}

        {confirmerAbandon && !fin ? (
          <View style={[styles.surPlateau, { top: d.plateau.y, height: d.plateau.hauteur }]}>
            <Panneau or style={styles.fenetre}>
              <SousTitre style={styles.centreTexte}>Abandonner la partie ?</SousTitre>
              <Texte doux style={styles.centreTexte}>
                {pseudoAutre} gagne la partie et tu perds {POINTS_DEFAITE} points au classement.
              </Texte>
              <View style={styles.choixRangee}>
                <Bouton titre="Abandonner" variante="danger" onPress={abandonner} style={styles.flex} />
                <Bouton
                  titre="Continuer"
                  variante="violet"
                  onPress={() => setConfirmerAbandon(false)}
                  style={styles.flex}
                />
              </View>
            </Panneau>
          </View>
        ) : null}
      </>
    );
  }

  // Tout tient dans l'écran : rien ne défile pendant une partie.
  return (
    <Fond>
      <View
        ref={tableRef}
        style={styles.table}
        onLayout={(e) =>
          setTaille({
            largeur: e.nativeEvent.layout.width,
            hauteur: e.nativeEvent.layout.height,
          })
        }
      >
        <SurvolCarte.Provider value={survolCarte}>{table}</SurvolCarte.Provider>
      </View>
    </Fond>
  );
}

// Choix de l'adversaire, comme dans Figma : pastille d'icône, doré quand il est choisi.
function Choix({
  actif,
  icone,
  titre,
  detail,
  onPress,
}: {
  actif: boolean;
  icone: string;
  titre: string;
  detail: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.choix} accessibilityRole="button" accessibilityState={{ selected: actif }}>
      <Panneau or={actif} style={styles.choixPanneau}>
        <PastilleIcone icone={icone} or={actif} taille={38} />
        <View style={styles.flex}>
          <Text style={[styles.choixTitre, actif && styles.choixTitreActif]}>{titre}</Text>
          <Text style={styles.choixDetail}>{detail}</Text>
        </View>
      </Panneau>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rodage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  rodageIcone: {
    fontSize: 56,
  },
  rodageTitre: {
    fontSize: 34,
    textAlign: 'center',
  },
  rodageTexte: {
    maxWidth: 420,
    textAlign: 'center',
  },
  flex: {
    flex: 1,
  },
  defi: {
    gap: 8,
  },
  defiEnTete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  defiNom: {
    color: couleurs.orClair,
    fontFamily: polices.titreGras,
    fontSize: 30,
    lineHeight: 40,
  },
  partieLibre: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  serie: {
    color: couleurs.orClair,
    fontWeight: '800',
  },
  messageDefi: {
    color: couleurs.orClair,
    fontWeight: '800',
  },
  messageErreur: {
    color: '#F7A8B6',
    fontWeight: '700',
  },
  centreTexte: {
    textAlign: 'center',
  },
  petit: {
    fontSize: 13,
  },
  passage: {
    gap: 16,
    paddingTop: 80,
  },
  // Trois choix : sur une ligne quand il y a la place, sinon deux puis un.
  mainVue: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  choixRangee: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  choix: {
    flexGrow: 1,
    flexBasis: 150,
  },
  choixPanneau: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  choixTitre: {
    color: couleurs.texte,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  choixTitreActif: {
    color: couleurs.orClair,
  },
  choixDetail: {
    color: couleurs.texteDoux,
    fontSize: 12,
    fontWeight: '500',
  },
  // Écran de jeu : tout y est placé à la main (voir disposition.ts), rien ne défile.
  table: {
    flex: 1,
    width: '100%',
    maxWidth: 1100,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  place: {
    position: 'absolute',
  },
  mainAdverse: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  mainAdverseVisible: {
    pointerEvents: 'auto',
  },
  barreTour: {
    position: 'absolute',
    left: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 5,
  },
  tour: {
    color: couleurs.orClair,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  ligneTour: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  consigne: {
    color: couleurs.texte,
    fontSize: 13,
    fontWeight: '700',
  },
  journal: {
    color: couleurs.texteDoux,
    fontSize: 11,
  },
  pointsAction: {
    height: 18,
    marginBottom: 3,
    paddingLeft: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pointAction: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: couleurs.orClair,
    boxShadow: `0px 0px 6px ${couleurs.or}`,
  },
  pointHeureSup: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: couleurs.orClair,
  },
  cafe: {
    color: couleurs.orClair,
    fontSize: 12,
    fontWeight: '800',
  },
  puceCalendrier: {
    maxWidth: 170,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(240,200,110,0.35)',
    backgroundColor: 'rgba(22,9,32,0.6)',
  },
  puceCalendrierActive: {
    borderColor: couleurs.or,
    backgroundColor: 'rgba(240,200,110,0.16)',
  },
  puceMortSubite: {
    borderColor: couleurs.rouge,
    backgroundColor: 'rgba(208,68,92,0.2)',
  },
  puceCalendrierTexte: {
    color: couleurs.orClair,
    fontSize: 11,
    fontWeight: '700',
  },
  pointsTexte: {
    color: couleurs.texte,
    fontSize: 12,
    fontWeight: '800',
    marginLeft: 2,
  },
  finir: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: couleurs.or,
  },
  // Partie guidée : le bouton à toucher brille.
  finirGuide: {
    boxShadow: `0px 0px 0px 2px ${couleurs.orClair}, 0px 0px 16px ${couleurs.or}`,
  },
  finirTexte: {
    color: couleurs.encre,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  appuye: {
    opacity: 0.8,
  },
  quitter: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: couleurs.bord,
  },
  quitterTexte: {
    color: couleurs.texteDoux,
    fontSize: 14,
    fontWeight: '900',
  },
  plateau: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: couleurs.bord,
    pointerEvents: 'none',
  },
  ligneMilieu: {
    position: 'absolute',
    top: 8,
    bottom: 8,
    width: 1,
    backgroundColor: 'rgba(216,169,59,0.45)',
  },
  ligneHorizontale: {
    position: 'absolute',
    left: 8,
    right: 8,
    height: 1,
    backgroundColor: 'rgba(216,169,59,0.45)',
  },
  entete: {
    flex: 1,
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(58,27,77,0.6)',
    borderWidth: 1,
    borderColor: couleurs.bord,
    justifyContent: 'center',
  },
  enteteActif: {
    borderColor: couleurs.or,
  },
  enteteVise: {
    borderColor: couleurs.rouge,
    boxShadow: `0px 0px 16px ${couleurs.rouge}`,
  },
  enteteLigne: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  joueurNom: {
    flex: 1,
    color: couleurs.texte,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  moyenneValeur: {
    color: couleurs.orClair,
    fontSize: 16,
    fontWeight: '900',
  },
  moyenneBasse: {
    color: '#F07A8C',
  },
  moyenneSur: {
    color: couleurs.texteDoux,
    fontSize: 11,
    fontWeight: '700',
  },
  chiffreMoyenne: {
    right: 0,
    top: -10,
  },
  barreMoyenne: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    backgroundColor: couleurs.violetFonce,
  },
  piocheActive: {
    borderRadius: 8,
    boxShadow: `0px 0px 0px 2px ${couleurs.orClair}, 0px 0px 14px ${couleurs.or}`,
  },
  compteurPioche: {
    position: 'absolute',
    minWidth: 24,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: couleurs.or,
    color: couleurs.encre,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
  },
  compteurSurPile: {
    right: -4,
    bottom: -4,
    zIndex: 2,
  },
  pileVide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: couleurs.bord,
    backgroundColor: 'rgba(58,27,77,0.35)',
  },
  pileVideTexte: {
    color: couleurs.texteDoux,
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  cache: {
    opacity: 0,
  },
  // Fonds des salles : la salle de classe, où l'on se bat, en doré ; la salle des profs en violet.
  cadre: {
    position: 'absolute',
    borderRadius: 12,
    borderWidth: 1,
    pointerEvents: 'none',
  },
  cadreProfs: {
    borderColor: couleurs.bord,
    backgroundColor: 'rgba(139,63,178,0.10)',
  },
  cadreClasse: {
    borderColor: 'rgba(216,169,59,0.30)',
    backgroundColor: 'rgba(216,169,59,0.06)',
  },
  // Consigne de la partie guidée : en haut de l'écran sur téléphone, à gauche du plateau sur PC.
  bulleHaut: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgb(22,9,32)',
    borderBottomWidth: 1,
    borderColor: couleurs.or,
  },
  bulle: {
    gap: 6,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: couleurs.or,
    backgroundColor: 'rgba(22,9,32,0.9)',
    overflow: 'hidden',
  },
  bulleNumero: {
    color: couleurs.orClair,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  bulleTexte: {
    color: couleurs.texte,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '600',
  },
  bulleTexteGrand: {
    color: couleurs.texte,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  revoir: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  surPlateau: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 40,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'rgba(10,4,16,0.55)',
  },
  fenetre: {
    width: '100%',
    maxWidth: 420,
    gap: 10,
  },
});
