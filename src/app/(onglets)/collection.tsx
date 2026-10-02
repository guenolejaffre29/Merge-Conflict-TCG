import { BlurView } from 'expo-blur';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { nombreExemplaires } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { CarteInclinable } from '../../components/carte/CarteInclinable';
import { CarteVisuelle, FORMAT_CARTE } from '../../components/carte/CarteVisuelle';
import { infosCarte } from '../../components/carte/infosCarte';
import { BarreProgression, Bouton, EcranDefilant, Panneau, RangeeDefilante, Texte, Titre } from '../../components/ui';
import { donnees, estSecrete, RARETES_SECRETES, raretesDeCarte } from '../../donnees';
import { useNotifications } from '../../notifications/NotificationsProvider';
import { couleurs, estRareteOr } from '../../theme/theme';

type Filtre = 'tout' | 'profs' | 'sorts' | 'secretes';

const FILTRES: { id: Filtre; titre: string }[] = [
  { id: 'tout', titre: 'Tout' },
  { id: 'profs', titre: 'Profs' },
  { id: 'sorts', titre: 'Sorts' },
  { id: 'secretes', titre: 'Secrètes' },
];

// Page principale de la Collection : le catalogue de toutes les cartes du jeu, dans la rareté
// choisie. Les cartes possédées dans cette rareté sont en couleur avec leur nombre d'exemplaires,
// les autres en retrait. Les decks s'ouvrent d'ici.
export default function Collection() {
  const { personnages, sorts, boosters } = donnees();
  const { collection } = useCollection();
  const { width, height } = useWindowDimensions();
  const [filtre, setFiltre] = useState<Filtre>('tout');
  const [rareteChoisie, setRarete] = useState('Commune');
  const [ouverte, setOuverte] = useState<string | null>(null);
  const { cartesNouvelles, marquerCartesVues } = useNotifications();

  // En ouvrant l'onglet, les nouvelles cartes comptent comme vues (la pastille disparaît),
  // mais restent marquées « Nouvelle » pendant la visite.
  const [marquees, setMarquees] = useState<string[]>([]);
  const nouvelles = useRef(cartesNouvelles);
  useEffect(() => {
    nouvelles.current = cartesNouvelles;
  }, [cartesNouvelles]);
  useFocusEffect(
    useCallback(() => {
      const aMarquer = nouvelles.current;
      if (aMarquer.length > 0) setMarquees((actuelles) => [...new Set([...actuelles, ...aMarquer])]);
      marquerCartesVues();
    }, [marquerCartesVues]),
  );

  // Chaque carte n'existe que dans certaines raretés : on montre celles de la rareté choisie.
  // Le filtre « Secrètes » montre les cartes secrètes, chacune dans sa rareté.
  // Les sorts n'existent qu'en Commune, Holographique et Full Art (`raretes_des_sorts`) : le filtre
  // « Sorts » ne propose que ces raretés.
  const raretes = boosters.raretes
    .map((r) => r.nom)
    .filter((r) => !RARETES_SECRETES.includes(r))
    .filter((r) => filtre !== 'sorts' || (boosters.raretes_des_sorts ?? [r]).includes(r));
  const rarete = raretes.includes(rareteChoisie) ? rareteChoisie : (raretes[0] ?? rareteChoisie);
  // Une carte secrète n'apparaît qu'une fois obtenue.
  const visible = (p: (typeof personnages)[number]) => !estSecrete(p) || nombreExemplaires(collection, p.id) > 0;
  const ids = [
    ...(filtre === 'sorts'
      ? []
      : personnages.filter(visible).filter((p) => (filtre === 'secretes' ? estSecrete(p) : true))),
    ...(filtre === 'profs' || filtre === 'secretes' ? [] : sorts),
  ]
    .map((c) => c.id)
    .filter((id) => filtre === 'secretes' || raretesDeCarte(id).includes(rarete));

  const exemplairesDans = (id: string, r: string) => collection[id]?.[r] ?? 0;
  const tousLesIds = [...personnages, ...sorts].map((c) => c.id);
  const possedees = tousLesIds.filter((id) => nombreExemplaires(collection, id) > 0).length;
  const rareteDe = (id: string) => (filtre === 'secretes' ? (raretesDeCarte(id).at(-1) ?? rarete) : rarete);

  const largeurUtile = Math.min(width, 900) - 32;
  // 3 cartes par ligne sur téléphone ; toucher une carte l'agrandit.
  const parLigne = largeurUtile > 700 ? 5 : largeurUtile > 520 ? 4 : 3;
  const largeurCarte = (largeurUtile - (parLigne - 1) * 8) / parLigne;
  const largeurZoom = Math.min(360, width - 48, (height - 140) / FORMAT_CARTE);
  const infosOuverte = ouverte ? infosCarte(ouverte) : null;

  return (
    <EcranDefilant>
      <View style={styles.entete}>
        <Titre>Collection</Titre>
        <Bouton titre="Mes decks ›" variante="violet" petit onPress={() => router.push('/decks')} />
      </View>
      <Panneau style={styles.progression}>
        <View style={styles.ligneProgression}>
          <Text style={styles.compteur}>
            {possedees}
            <Text style={styles.compteurTotal}> / {tousLesIds.length} cartes</Text>
          </Text>
          <Text style={styles.pourcentage}>{Math.round((possedees / Math.max(1, tousLesIds.length)) * 100)} %</Text>
        </View>
        <BarreProgression valeur={possedees} max={tousLesIds.length} />
      </Panneau>

      {/* Filtres sur une ligne chacun, qui défilent de côté sur téléphone. */}
      <RangeeDefilante>
        {FILTRES.map((f) => (
          <Puce key={f.id} titre={f.titre} active={filtre === f.id} onPress={() => setFiltre(f.id)} />
        ))}
      </RangeeDefilante>
      {filtre !== 'secretes' ? (
        <RangeeDefilante>
          {raretes.map((r) => (
            <Puce key={r} titre={r} or={estRareteOr(r)} active={rarete === r} onPress={() => setRarete(r)} />
          ))}
        </RangeeDefilante>
      ) : null}

      {ids.length === 0 ? (
        <Texte doux>
          {filtre === 'secretes' ? 'Aucune carte secrète obtenue pour l’instant.' : 'Aucune carte dans cette rareté.'}
        </Texte>
      ) : null}
      <View style={styles.grille}>
        {ids.map((id) => {
          const infos = infosCarte(id);
          if (!infos) return null;
          const r = rareteDe(id);
          const exemplaires = exemplairesDans(id, r);
          const nouvelle = marquees.includes(`${id}/${r}`);
          return (
            <Pressable
              key={id}
              onPress={() => setOuverte(id)}
              accessibilityLabel={`Agrandir ${infos.nom}`}
            >
              {exemplaires > 0 ? (
                <CarteInclinable rarete={r} largeur={largeurCarte}>
                  <CarteVisuelle carte={infos} rarete={r} largeur={largeurCarte} />
                </CarteInclinable>
              ) : (
                // Carte pas encore découverte dans cette rareté : floutée.
                <View style={[styles.absente, Platform.OS === 'android' && styles.floueAndroid]}>
                  <CarteVisuelle carte={infos} rarete={r} largeur={largeurCarte} />
                  <BlurView intensity={28} tint="dark" style={styles.flou} />
                </View>
              )}
              {exemplaires > 0 ? (
                <View style={styles.exemplaires}>
                  <Text style={styles.exemplairesTexte}>×{exemplaires}</Text>
                </View>
              ) : null}
              {nouvelle ? (
                <View style={styles.nouvelle}>
                  <Text style={styles.nouvelleTexte}>Nouvelle</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <Modal visible={ouverte !== null} transparent animationType="fade" onRequestClose={() => setOuverte(null)}>
        <Pressable style={styles.voile} onPress={() => setOuverte(null)} accessibilityLabel="Fermer">
          {ouverte && infosOuverte ? (
            <View style={styles.zoom}>
              {/* La carte garde le toucher pour elle : la toucher l'incline sans fermer le zoom. */}
              <View onStartShouldSetResponder={() => true}>
                <CarteInclinable rarete={rareteDe(ouverte)} largeur={largeurZoom} angle={18}>
                  <CarteVisuelle carte={infosOuverte} rarete={rareteDe(ouverte)} largeur={largeurZoom} />
                </CarteInclinable>
              </View>
              <Texte>
                {rareteDe(ouverte)} · {exemplairesDans(ouverte, rareteDe(ouverte)) || 'aucun'} exemplaire
                {exemplairesDans(ouverte, rareteDe(ouverte)) > 1 ? 's' : ''}
              </Texte>
              <Bouton titre="Fermer" variante="discret" onPress={() => setOuverte(null)} />
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </EcranDefilant>
  );
}

function Puce({
  titre,
  active,
  or = false,
  onPress,
}: {
  titre: string;
  active: boolean;
  or?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.puce, or && styles.puceOr, active && (or ? styles.puceActiveOr : styles.puceActive)]}
    >
      <Text style={[styles.puceTexte, or && styles.puceTexteOr, active && styles.puceTexteActive]}>{titre}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  puces: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  puce: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: couleurs.bord,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: couleurs.panneau,
  },
  puceOr: {
    borderColor: couleurs.bordOr,
  },
  puceActive: {
    backgroundColor: couleurs.violetVif,
    borderColor: couleurs.violetVif,
  },
  puceActiveOr: {
    backgroundColor: couleurs.or,
    borderColor: couleurs.or,
  },
  puceTexte: {
    color: couleurs.texteDoux,
    fontWeight: '800',
    fontSize: 13,
  },
  puceTexteOr: {
    color: couleurs.orClair,
  },
  puceTexteActive: {
    color: '#FFFFFF',
  },
  grille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  absente: {
    opacity: 0.75,
    borderRadius: 12,
    overflow: 'hidden',
  },
  flou: {
    ...StyleSheet.absoluteFill,
  },
  // Sur Android, le flou de BlurView demande une vue cible : le filtre de style fait le travail.
  floueAndroid: {
    filter: 'blur(6px)',
  },
  exemplaires: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    backgroundColor: couleurs.or,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: couleurs.nuit,
  },
  exemplairesTexte: {
    color: couleurs.encre,
    fontWeight: '900',
    fontSize: 12,
  },
  nouvelle: {
    position: 'absolute',
    left: -4,
    top: -4,
    backgroundColor: couleurs.rouge,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: couleurs.nuit,
  },
  nouvelleTexte: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 11,
  },
  progression: {
    gap: 6,
    paddingVertical: 12,
  },
  ligneProgression: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  compteur: {
    color: couleurs.orClair,
    fontSize: 22,
    fontWeight: '900',
  },
  compteurTotal: {
    color: couleurs.texteDoux,
    fontSize: 15,
  },
  pourcentage: {
    color: couleurs.texteDoux,
    fontSize: 16,
    fontWeight: '900',
  },
  voile: {
    flex: 1,
    backgroundColor: 'rgba(10,4,14,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  zoom: {
    alignItems: 'center',
    gap: 12,
  },
});
