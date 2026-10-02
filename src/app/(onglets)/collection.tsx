import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { nombreExemplaires } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { CarteInclinable } from '../../components/carte/CarteInclinable';
import { CarteVisuelle, FORMAT_CARTE } from '../../components/carte/CarteVisuelle';
import { infosCarte } from '../../components/carte/infosCarte';
import { BarreProgression, Bouton, EcranDefilant, Panneau, Puce, RangeeDefilante, Texte, Titre } from '../../components/ui';
import { donnees, estSecrete, RARETES_SECRETES, raretesDeCarte } from '../../donnees';
import { useNotifications } from '../../notifications/NotificationsProvider';
import { couleurs, estRareteOr, polices } from '../../theme/theme';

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

  const largeurUtile = Math.min(width, 892) - 32;
  // Comme dans Figma : 5 cartes par ligne sur grand écran, 3 sur téléphone ; toucher une carte l'agrandit.
  const parLigne = largeurUtile > 700 ? 5 : largeurUtile > 520 ? 4 : 3;
  const ecart = largeurUtile > 520 ? 16 : 8;
  const largeurCarte = (largeurUtile - (parLigne - 1) * ecart) / parLigne;
  const largeurZoom = Math.min(360, width - 48, (height - 140) / FORMAT_CARTE);
  const infosOuverte = ouverte ? infosCarte(ouverte) : null;

  return (
    <EcranDefilant>
      <View style={styles.entete}>
        <Titre>Collection</Titre>
        <Bouton titre="Mes decks ›" variante="violet" petit onPress={() => router.push('/decks')} />
      </View>
      <Panneau or style={styles.progression}>
        <View style={styles.ligneProgression}>
          <View style={styles.compteurLigne}>
            <Text style={[styles.compteur, width < 640 && styles.compteurPetit]}>{possedees}</Text>
            <Text style={styles.compteurTotal}>/ {tousLesIds.length} cartes</Text>
          </View>
          <Text style={styles.pourcentage}>{Math.round((possedees / Math.max(1, tousLesIds.length)) * 100)} %</Text>
        </View>
        <BarreProgression valeur={possedees} max={tousLesIds.length} />
      </Panneau>

      {/* Filtres sur une ligne chacun, qui défilent de côté sur téléphone. */}
      <RangeeDefilante>
        {FILTRES.map((f) => (
          <Puce key={f.id} titre={f.titre} choisie={filtre === f.id} onPress={() => setFiltre(f.id)} />
        ))}
      </RangeeDefilante>
      {filtre !== 'secretes' ? (
        <RangeeDefilante>
          {raretes.map((r) => (
            <Puce key={r} titre={r} or={estRareteOr(r)} choisie={rarete === r} onPress={() => setRarete(r)} />
          ))}
        </RangeeDefilante>
      ) : null}

      {ids.length === 0 ? (
        <Texte doux>
          {filtre === 'secretes' ? 'Aucune carte secrète obtenue pour l’instant.' : 'Aucune carte dans cette rareté.'}
        </Texte>
      ) : null}
      <View style={[styles.grille, { gap: ecart }]}>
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
                <View style={styles.possedee}>
                  <CarteInclinable rarete={r} largeur={largeurCarte}>
                    <CarteVisuelle carte={infos} rarete={r} largeur={largeurCarte} />
                  </CarteInclinable>
                </View>
              ) : (
                // Carte pas encore découverte dans cette rareté : floutée.
                <View style={[styles.absente, Platform.OS === 'android' && styles.floueAndroid]}>
                  <CarteVisuelle carte={infos} rarete={r} largeur={largeurCarte} />
                  <BlurView intensity={28} tint="dark" style={styles.flou} />
                </View>
              )}
              {exemplaires > 0 ? (
                <LinearGradient colors={['#FFF1B5', couleurs.or]} style={styles.exemplaires}>
                  <Text style={styles.exemplairesTexte}>×{exemplaires}</Text>
                </LinearGradient>
              ) : null}
              {nouvelle ? (
                <LinearGradient colors={['#F2738C', couleurs.rouge]} style={styles.nouvelle}>
                  <Text style={styles.nouvelleTexte}>✦ Nouvelle</Text>
                </LinearGradient>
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

const styles = StyleSheet.create({
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  possedee: {
    borderRadius: 8,
    boxShadow: '0px 6px 14px rgba(0,0,0,0.55), 0px 0px 14px rgba(139,63,178,0.45)',
  },
  exemplaires: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1.5,
    borderColor: 'rgba(59,20,80,0.6)',
    boxShadow: '0px 0px 10px rgba(216,169,59,0.5)',
  },
  exemplairesTexte: {
    color: couleurs.violetFonce,
    fontWeight: '900',
    fontSize: 12,
  },
  nouvelle: {
    position: 'absolute',
    left: -4,
    top: -8,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    boxShadow: '0px 0px 10px rgba(208,68,92,0.55)',
  },
  nouvelleTexte: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 11,
  },
  progression: {
    gap: 12,
    paddingTop: 16,
  },
  ligneProgression: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  compteurLigne: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  compteur: {
    color: couleurs.orClair,
    fontFamily: polices.titreGras,
    fontSize: 36,
    lineHeight: 48,
  },
  compteurPetit: {
    fontSize: 28,
    lineHeight: 38,
  },
  compteurTotal: {
    color: couleurs.texteDoux,
    fontSize: 17,
    fontWeight: '700',
  },
  pourcentage: {
    color: couleurs.texte,
    fontSize: 18,
    fontWeight: '800',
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
