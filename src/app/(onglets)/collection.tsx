import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { compterVersions, nombreExemplaires } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { CarteInclinable } from '../../components/carte/CarteInclinable';
import { CarteVisuelle } from '../../components/carte/CarteVisuelle';
import { useAffichageProgressif } from '../../components/affichageProgressif';
import { useCarteEnGrand } from '../../components/carte/contexteCarteEnGrand';
import { infosCarte } from '../../components/carte/infosCarte';
import { grilleDeCartes, useLargeurDeGrille } from '../../components/grilleCartes';
import { BarreProgression, Bouton, EcranDefilant, Panneau, Puce, RangeeDefilante, Texte, Titre } from '../../components/ui';
import { donnees, estSecrete, idsDesCartesComptees, RARETES_SECRETES, raretesDeCarte } from '../../donnees';
import { useNotifications } from '../../notifications/NotificationsProvider';
import { couleurs, estRareteOr, polices } from '../../theme/theme';

type Filtre = 'tout' | 'profs' | 'sorts';

// Rareté des quatre créateurs du jeu, cachée dans la Collection tant qu'on n'en a aucune.
const CREATEUR = 'Créateur';

const FILTRES: { id: Filtre; titre: string }[] = [
  { id: 'tout', titre: 'Tout' },
  { id: 'profs', titre: 'Profs' },
  { id: 'sorts', titre: 'Sorts' },
];

// Page principale de la Collection : le catalogue de toutes les cartes du jeu, dans la rareté
// choisie. Les cartes possédées dans cette rareté sont en couleur avec leur nombre d'exemplaires,
// les autres en retrait. Les decks s'ouvrent d'ici.
export default function Collection() {
  const { personnages, sorts, boosters } = donnees();
  const { collection } = useCollection();
  const { width } = useWindowDimensions();
  const enGrand = useCarteEnGrand();
  const [filtre, setFiltre] = useState<Filtre>('tout');
  const [rareteChoisie, setRarete] = useState('Commune');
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
  // Secrète est une rareté comme les autres ; Créateur n'apparaît qu'une fois une carte Créateur
  // obtenue (GornSoup, 2026-12-02).
  // Les sorts n'existent qu'en Commune, Holographique et Full Art (`raretes_des_sorts`) : le filtre
  // « Sorts » ne propose que ces raretés.
  const createurObtenu = personnages.some((p) => (collection[p.id]?.[CREATEUR] ?? 0) > 0);
  const raretes = boosters.raretes
    .map((r) => r.nom)
    .filter((r) => r !== CREATEUR || createurObtenu)
    .filter((r) => filtre !== 'sorts' || (boosters.raretes_des_sorts ?? [r]).includes(r));
  const rarete = raretes.includes(rareteChoisie) ? rareteChoisie : (raretes[0] ?? rareteChoisie);
  // Une carte secrète n'apparaît qu'une fois obtenue.
  const visible = (p: (typeof personnages)[number]) => !estSecrete(p) || nombreExemplaires(collection, p.id) > 0;
  const ids = [...(filtre === 'sorts' ? [] : personnages.filter(visible)), ...(filtre === 'profs' ? [] : sorts)]
    .map((c) => c.id)
    .filter((id) => raretesDeCarte(id).includes(rarete));

  // Grille dessinée par paquets : l'onglet s'affiche sans attendre toutes les cartes.
  const affichees = useAffichageProgressif(ids.length, `${filtre}/${rarete}`, useIsFocused());

  const exemplairesDans = (id: string, r: string) => collection[id]?.[r] ?? 0;
  // Le compteur compte chaque version (carte × rareté où elle existe), pas seulement les cartes
  // différentes : une Commune ne coche plus sa Full Art (GornSoup, 2026-12-03).
  const { possedees, total: totalVersions } = compterVersions(
    collection,
    idsDesCartesComptees(),
    raretesDeCarte,
  );

  // Comme dans Figma : 5 cartes par ligne sur grand écran, toujours 3 sur téléphone, d'après la
  // largeur mesurée de la grille ; toucher une carte l'agrandit.
  const { largeur: largeurGrille, onLayout: mesurerGrille } = useLargeurDeGrille(Math.min(width, 892) - 32);
  const { ecart, largeurCarte } = grilleDeCartes(largeurGrille);
  // Toucher une carte (ou clic droit) l'ouvre en grand, avec son nombre d'exemplaires.
  const agrandir = (id: string) => {
    const infos = infosCarte(id);
    if (!infos) return;
    const r = rarete;
    const n = exemplairesDans(id, r);
    enGrand?.montrer({ carte: infos, rarete: r, legende: `${r} · ${n || 'aucun'} exemplaire${n > 1 ? 's' : ''}` });
  };
  // Clic droit sur une carte pas encore obtenue : ni carte en grand, ni menu du navigateur
  // (« Ouvrir l'image » dévoilerait l'illustration).
  const sansMenu =
    Platform.OS === 'web' ? { onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault() } : {};
  // Le clic droit fait comme le toucher (avec le nombre d'exemplaires), sans le menu du navigateur.
  const clicDroit = (id: string) =>
    Platform.OS === 'web'
      ? {
          onContextMenu: (e: { preventDefault: () => void }) => {
            e.preventDefault();
            agrandir(id);
          },
        }
      : {};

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
            <Text style={styles.compteurTotal}>/ {totalVersions} cartes</Text>
          </View>
          <Text style={styles.pourcentage}>{Math.round((possedees / Math.max(1, totalVersions)) * 100)} %</Text>
        </View>
        <BarreProgression valeur={possedees} max={totalVersions} />
      </Panneau>

      {/* Filtres sur une ligne chacun, qui défilent de côté sur téléphone. */}
      <RangeeDefilante>
        {FILTRES.map((f) => (
          <Puce key={f.id} titre={f.titre} choisie={filtre === f.id} onPress={() => setFiltre(f.id)} />
        ))}
      </RangeeDefilante>
      <RangeeDefilante>
        {raretes.map((r) => (
          <Puce key={r} titre={r} or={estRareteOr(r)} choisie={rarete === r} onPress={() => setRarete(r)} />
        ))}
      </RangeeDefilante>

      {ids.length === 0 ? (
        <Texte doux>
          {RARETES_SECRETES.includes(rarete)
            ? 'Aucune carte de cette rareté obtenue pour l’instant.'
            : 'Aucune carte dans cette rareté.'}
        </Texte>
      ) : null}
      <View style={[styles.grille, { gap: ecart }]} onLayout={mesurerGrille}>
        {ids.slice(0, affichees).map((id) => {
          const infos = infosCarte(id);
          if (!infos) return null;
          const r = rarete;
          const exemplaires = exemplairesDans(id, r);
          const nouvelle = marquees.includes(`${id}/${r}`);
          return (
            // Une carte pas encore obtenue (floutée) ne s'ouvre pas : on ne doit pas voir laquelle c'est.
            <Pressable
              key={id}
              onPress={exemplaires > 0 ? () => agrandir(id) : undefined}
              disabled={exemplaires === 0}
              {...(exemplaires > 0 ? clicDroit(id) : sansMenu)}
              accessibilityLabel={exemplaires > 0 ? `Agrandir ${infos.nom}` : 'Carte pas encore obtenue'}
            >
              {exemplaires > 0 ? (
                <View style={styles.possedee}>
                  <CarteInclinable rarete={r} largeur={largeurCarte}>
                    <CarteVisuelle carte={infos} rarete={r} largeur={largeurCarte} agrandissable={false} />
                  </CarteInclinable>
                </View>
              ) : (
                // Carte pas encore découverte dans cette rareté : floutée. Sur le web, un filtre sur la
                // carte et un voile sombre, comme BlurView (intensité 60, teinte sombre) le rendait,
                // sans `backdrop-filter` : 50 cartes floutées à recalculer à chaque image faisaient
                // saccader le défilement sur téléphone.
                <View style={[styles.absente, Platform.OS === 'android' && styles.floueAndroid]}>
                  {Platform.OS === 'web' ? (
                    <>
                      <View style={styles.floueWeb}>
                        <CarteVisuelle carte={infos} rarete={r} largeur={largeurCarte} agrandissable={false} floue />
                      </View>
                      <View style={[styles.flou, styles.voileWeb]} />
                    </>
                  ) : (
                    <>
                      <CarteVisuelle carte={infos} rarete={r} largeur={largeurCarte} agrandissable={false} floue />
                      <BlurView intensity={60} tint="dark" style={styles.flou} />
                    </>
                  )}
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
  // Mêmes valeurs que BlurView sur le web (expo-blur) : flou de 12 px saturé, voile sombre à 47 %.
  floueWeb: {
    filter: 'saturate(180%) blur(12px)',
  },
  voileWeb: {
    backgroundColor: 'rgba(25,25,25,0.468)',
  },
  // Sur Android, le flou de BlurView demande une vue cible : le filtre de style fait le travail.
  floueAndroid: {
    filter: 'blur(12px)',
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
});
