// Réglage du cadrage d'une illustration dans l'éditeur de cartes : on tire l'image à la souris ou
// au doigt, on zoome à la molette, en pinçant ou avec la barre, et on la pousse avec les flèches
// (boutons, ou touches du clavier une fois la zone touchée ; Maj pour un réglage fin).
// Le cadrage vaut pour toutes les raretés : l'aperçu de la carte suit en direct.

import { ImageLoadEventData } from 'expo-image';
import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  GestureResponderEvent,
  ImageSourcePropType,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  CADRAGE_PAR_DEFAUT,
  Cadrage,
  Mesures,
  ZOOM_MAX,
  ZOOM_MIN,
  bornerCadrage,
  deplacer,
  zoomer,
} from '../../cartesEnLigne/illustrations';
import { couleurs } from '../../theme/theme';
import { ImageCadree } from '../carte/ImageCadree';
import { GABARIT } from '../carte/gabarit';
import { Etiquette } from './champs';

// Même format que la place de l'illustration d'une carte normale (Commune, Holographique).
const FORMAT = (GABARIT.largeur - 2 * (GABARIT.cadre + GABARIT.marge)) / GABARIT.illustration.hauteur;

// Pas des flèches, en pixels de la zone de réglage, et du zoom (facteur).
const PAS = 8;
const PAS_FIN = 1;
const PAS_ZOOM = 1.1;
const PAS_ZOOM_FIN = 1.01;

const SANS_GESTE_NAVIGATEUR =
  Platform.OS === 'web'
    ? ({ touchAction: 'none', userSelect: 'none', cursor: 'grab', outlineStyle: 'none' } as object)
    : null;

type Geste = {
  x: number;
  y: number;
  // Écart entre deux doigts au début du pincement (0 : un seul doigt).
  ecart: number;
  cadrage: Cadrage;
};

function ecartDesDoigts(e: GestureResponderEvent): number {
  const t = e.nativeEvent.touches;
  if (!t || t.length < 2) return 0;
  return Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
}

const pourcent = (v: number) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;

export function ReglageCadrage({
  source,
  cadrage,
  parDefaut = CADRAGE_PAR_DEFAUT,
  onCadrage,
  apercus,
}: {
  source: ImageSourcePropType;
  cadrage: Cadrage;
  // Cadrage remis par ⟲.
  parDefaut?: Cadrage;
  onCadrage: (cadrage: Cadrage) => void;
  apercus?: ReactNode;
}) {
  const [zone, setZone] = useState({ largeur: 0, hauteur: 0 });
  const [image, setImage] = useState({ largeurImage: 0, hauteurImage: 0 });
  const [fin, setFin] = useState(false);
  const [active, setActive] = useState(false);
  const geste = useRef<Geste | null>(null);
  const zoneRef = useRef<View>(null);

  const mesures: Mesures = { ...zone, ...image };

  // Dernières valeurs, pour les écouteurs du clavier et de la molette posés une seule fois.
  const dernier = useRef({ cadrage, mesures, onCadrage });
  useEffect(() => {
    dernier.current = { cadrage, mesures, onCadrage };
  });

  const pousser = (dx: number, dy: number) => onCadrage(deplacer(cadrage, dx, dy, mesures));
  const pas = fin ? PAS_FIN : PAS;
  const pasZoom = fin ? PAS_ZOOM_FIN : PAS_ZOOM;

  // Sur le web : molette pour zoomer, flèches du clavier pour déplacer (Maj : fin), + et − pour zoomer.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const element = zoneRef.current as unknown as HTMLElement | null;
    if (!element) return;
    const molette = (e: WheelEvent) => {
      e.preventDefault();
      const { cadrage: c, onCadrage: changer } = dernier.current;
      changer(zoomer(c, Math.exp(-e.deltaY * (e.shiftKey ? 0.0003 : 0.0015))));
    };
    const touche = (e: KeyboardEvent) => {
      const { cadrage: c, mesures: m, onCadrage: changer } = dernier.current;
      const p = e.shiftKey ? PAS_FIN : PAS;
      const z = e.shiftKey ? PAS_ZOOM_FIN : PAS_ZOOM;
      const directions: Record<string, [number, number]> = {
        ArrowLeft: [-p, 0],
        ArrowRight: [p, 0],
        ArrowUp: [0, -p],
        ArrowDown: [0, p],
      };
      if (directions[e.key]) changer(deplacer(c, directions[e.key][0], directions[e.key][1], m));
      else if (e.key === '+' || e.key === '=') changer(zoomer(c, z));
      else if (e.key === '-') changer(zoomer(c, 1 / z));
      else return;
      e.preventDefault();
    };
    // Pas de sélection de texte en tirant : elle arrêterait le geste (react-native-web).
    const sansSelection = (e: MouseEvent) => e.preventDefault();
    element.addEventListener('wheel', molette, { passive: false });
    element.addEventListener('keydown', touche);
    element.addEventListener('mousedown', sansSelection);
    return () => {
      element.removeEventListener('mousedown', sansSelection);
      element.removeEventListener('wheel', molette);
      element.removeEventListener('keydown', touche);
    };
  }, []);

  const debut = (e: GestureResponderEvent) => {
    if (Platform.OS === 'web') (zoneRef.current as unknown as HTMLElement | null)?.focus?.();
    setActive(true);
    geste.current = {
      x: e.nativeEvent.pageX,
      y: e.nativeEvent.pageY,
      ecart: ecartDesDoigts(e),
      cadrage,
    };
  };
  const bouger = (e: GestureResponderEvent) => {
    const g = geste.current;
    if (!g) return;
    const ecart = ecartDesDoigts(e);
    // Un deuxième doigt se pose (ou se lève) : on repart de là.
    if (ecart > 0 !== g.ecart > 0) {
      geste.current = {
        x: e.nativeEvent.pageX,
        y: e.nativeEvent.pageY,
        ecart,
        cadrage,
      };
      return;
    }
    if (ecart > 0) onCadrage(zoomer(g.cadrage, ecart / g.ecart));
    else onCadrage(deplacer(g.cadrage, e.nativeEvent.pageX - g.x, e.nativeEvent.pageY - g.y, mesures));
  };
  const fin_ = () => {
    geste.current = null;
    setActive(false);
  };

  const chargee = (e: ImageLoadEventData) => setImage({ largeurImage: e.source.width, hauteurImage: e.source.height });

  return (
    <View style={styles.bloc}>
      <Etiquette aide="Tire l’image, zoome à la molette ou en pinçant. Flèches du clavier une fois la zone touchée, Maj pour aller plus finement.">
        Cadrage
      </Etiquette>
      <View
        ref={zoneRef}
        focusable
        accessibilityLabel="Zone de réglage de l’image"
        onLayout={(e: LayoutChangeEvent) =>
          setZone({
            largeur: e.nativeEvent.layout.width,
            hauteur: e.nativeEvent.layout.height,
          })
        }
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={debut}
        onResponderMove={bouger}
        onResponderRelease={fin_}
        onResponderTerminate={fin_}
        style={[styles.zone, SANS_GESTE_NAVIGATEUR, active && styles.zoneActive]}
      >
        {/* Sans pointeur : le navigateur ferait glisser l'image elle-même et couperait le geste. */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <ImageCadree source={source} cadrage={cadrage} onLoad={chargee} />
        </View>
        <View pointerEvents="none" style={styles.reperes}>
          <View style={[styles.repere, { left: '33.3%' }]} />
          <View style={[styles.repere, { left: '66.6%' }]} />
          <View style={[styles.repereH, { top: '33.3%' }]} />
          <View style={[styles.repereH, { top: '66.6%' }]} />
        </View>
      </View>

      <View style={styles.commandes}>
        <View style={styles.croix}>
          <View style={styles.ligne}>
            <Fleche titre="↑" aide="Monter l’image" onPress={() => pousser(0, -pas)} />
          </View>
          <View style={styles.ligne}>
            <Fleche titre="←" aide="Image vers la gauche" onPress={() => pousser(-pas, 0)} />
            <Fleche titre="⟲" aide="Recentrer" onPress={() => onCadrage(parDefaut)} />
            <Fleche titre="→" aide="Image vers la droite" onPress={() => pousser(pas, 0)} />
          </View>
          <View style={styles.ligne}>
            <Fleche titre="↓" aide="Descendre l’image" onPress={() => pousser(0, pas)} />
          </View>
        </View>

        <View style={styles.droite}>
          <View style={styles.ligne}>
            <Fleche titre="−" aide="Dézoomer" onPress={() => onCadrage(zoomer(cadrage, 1 / pasZoom))} />
            <BarreZoom zoom={cadrage.zoom} onZoom={(zoom) => onCadrage(bornerCadrage({ ...cadrage, zoom }))} />
            <Fleche titre="+" aide="Zoomer" onPress={() => onCadrage(zoomer(cadrage, pasZoom))} />
          </View>
          <Text style={styles.valeurs}>
            Zoom ×{cadrage.zoom.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} · ↔ {pourcent(cadrage.gauche)} ·
            ↕ {pourcent(cadrage.haut)}
          </Text>
          <Pressable
            onPress={() => setFin(!fin)}
            accessibilityRole="switch"
            accessibilityState={{ checked: fin }}
            style={[styles.fin, fin && styles.finActif]}
          >
            <Text style={[styles.finTexte, fin && styles.finTexteActif]}>{fin ? '✓ Réglage fin' : 'Réglage fin'}</Text>
          </Pressable>
        </View>
      </View>
      {apercus ? <View style={styles.apercus}>{apercus}</View> : null}
    </View>
  );
}

function Fleche({ titre, aide, onPress }: { titre: string; aide: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={aide}
      style={({ pressed }) => [styles.fleche, pressed && styles.flecheAppuyee]}
    >
      <Text style={styles.flecheTexte}>{titre}</Text>
    </Pressable>
  );
}

// Barre du zoom, de ×1 à ×4 : on la touche ou on y fait glisser le doigt ou la souris.
function BarreZoom({ zoom, onZoom }: { zoom: number; onZoom: (zoom: number) => void }) {
  const [largeur, setLargeur] = useState(0);
  const choisir = (e: GestureResponderEvent) => {
    if (largeur <= 0) return;
    const part = Math.min(1, Math.max(0, e.nativeEvent.locationX / largeur));
    onZoom(ZOOM_MIN + part * (ZOOM_MAX - ZOOM_MIN));
  };
  const part = (zoom - ZOOM_MIN) / (ZOOM_MAX - ZOOM_MIN);
  return (
    <View
      onLayout={(e) => setLargeur(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={choisir}
      onResponderMove={choisir}
      style={[styles.barre, SANS_GESTE_NAVIGATEUR]}
    >
      <View pointerEvents="none" style={styles.rail}>
        <View style={[styles.railPlein, { width: `${part * 100}%` }]} />
      </View>
      <View pointerEvents="none" style={[styles.curseur, { left: `${part * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: {
    alignSelf: 'stretch',
    gap: 8,
  },
  zone: {
    alignSelf: 'stretch',
    aspectRatio: FORMAT,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: couleurs.bord,
    overflow: 'hidden',
    backgroundColor: '#140A1E',
  },
  zoneActive: {
    borderColor: couleurs.or,
  },
  reperes: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  repere: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  repereH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  commandes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  croix: {
    alignItems: 'center',
    gap: 4,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  droite: {
    flex: 1,
    minWidth: 150,
    gap: 6,
  },
  fleche: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flecheAppuyee: {
    borderColor: couleurs.or,
    backgroundColor: 'rgba(240,200,110,0.18)',
  },
  flecheTexte: {
    color: couleurs.texte,
    fontSize: 17,
    fontWeight: '700',
  },
  barre: {
    flex: 1,
    height: 34,
    justifyContent: 'center',
  },
  rail: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden',
  },
  railPlein: {
    height: 4,
    backgroundColor: couleurs.or,
  },
  curseur: {
    position: 'absolute',
    width: 16,
    height: 16,
    marginLeft: -8,
    top: 9,
    borderRadius: 8,
    backgroundColor: couleurs.orClair,
    borderWidth: 2,
    borderColor: couleurs.violetFonce,
  },
  apercus: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  valeurs: {
    color: couleurs.texteDoux,
    fontSize: 12,
  },
  fin: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: couleurs.bord,
  },
  finActif: {
    borderColor: couleurs.or,
    backgroundColor: 'rgba(240,200,110,0.15)',
  },
  finTexte: {
    color: couleurs.texteDoux,
    fontSize: 12,
    fontWeight: '700',
  },
  finTexteActif: {
    color: couleurs.orClair,
  },
});
