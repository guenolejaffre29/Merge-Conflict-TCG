import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useBoosters } from '../../boosters/BoostersProvider';
import { cartesNouvelles } from '../../boosters/ouverture';
import { CarteTirable, contientRareteGarantie, tirerBooster } from '../../boosters/tirage';
import { CarteOuverte, OuvertureBooster } from '../../components/booster/OuvertureBooster';
import { FORMAT_PAQUET, Paquet } from '../../components/carte/Paquet';
import { Hemicycle } from '../../components/accueil/Hemicycle';
import { StatsPrincipales } from '../../components/BandeauStats';
import { EcranDefilant, SousTitre, Surtitre, Texte } from '../../components/ui';
import { useCollection } from '../../collection/CollectionProvider';
import { chancesAffichees, donnees, raretesDeCarte } from '../../donnees';
import { useQuetes } from '../../quetes/QuetesProvider';
import { couleurs, polices, styleRarete } from '../../theme/theme';

const anime = (valeur: Animated.Value, vers: number, duree: number, easing = Easing.out(Easing.cubic)) =>
  Animated.timing(valeur, { toValue: vers, duration: duree, easing, useNativeDriver: false });

export default function Boosters() {
  const { boosters, personnages, sorts } = donnees();
  const { collection, ajouter } = useCollection();
  const { charge, disponibles, illimite, consommer, garanti, avantGarantie, noterBooster } =
    useBoosters();
  const { signaler } = useQuetes();
  const { width } = useWindowDimensions();

  // L'ouverture se joue en plein écran (OuvertureBooster) ; ici, le sachet attend.
  const [ouverture, setOuverture] = useState(false);
  const [flotte] = useState(() => new Animated.Value(0));

  // Le sachet flotte doucement en attendant qu'on l'ouvre.
  useEffect(() => {
    const boucle = Animated.loop(
      Animated.sequence([
        anime(flotte, 1, 2600, Easing.inOut(Easing.sin)),
        anime(flotte, 0, 2600, Easing.inOut(Easing.sin)),
      ]),
    );
    boucle.start();
    return () => boucle.stop();
  }, [flotte]);

  // Chaque carte avec les raretés dans lesquelles elle existe.
  const cartes: CarteTirable[] = [...personnages, ...sorts].map(({ id, nom }) => ({ id, nom, raretes: raretesDeCarte(id) }));
  const ordreRaretes = boosters.raretes.map((r) => r.nom);

  // Le sachet prend toute la place laissée par la colonne des chances.
  const largeurUtile = Math.min(width, 900) - 32;
  const largeurChances = largeurUtile > 600 ? 210 : 104;
  // Tout tient sans défiler : le sachet prend la hauteur qui reste sous les chiffres.
  const [{ largeur: largeurZone, hauteur: hauteurZone }, setZone] = useState({ largeur: 0, hauteur: 0 });
  const largeurPaquet = Math.max(
    120,
    Math.min(400, largeurUtile - largeurChances - 12, hauteurZone > 0 ? (hauteurZone - 28) / FORMAT_PAQUET : 250),
  );

  const commencer = () => {
    if (charge && disponibles > 0) setOuverture(true);
  };

  // Appelé quand le sachet est découpé : le booster est alors vraiment ouvert.
  const tirer = (): CarteOuverte[] | null => {
    if (!consommer()) return null;
    const tire = tirerBooster(cartes, boosters, Math.random, garanti);
    const nouvelles = cartesNouvelles(tire, collection);
    ajouter(tire);
    noterBooster(contientRareteGarantie(tire, boosters));
    signaler({ type: 'ouvrir_boosters' });
    return tire.map((t, i) => ({ carte: { id: t.carte.id }, rarete: t.rarete, nouvelle: nouvelles[i] }));
  };

  const indications = !charge
    ? 'Chargement…'
    : disponibles > 0
      ? 'Touche le sachet pour l’ouvrir'
      : 'Plus de booster aujourd’hui : reviens demain ou termine des quêtes !';

  const chances = chancesAffichees(boosters.raretes);
  const chanceMax = Math.max(...chances.map((r) => r.chance));
  // Sur un petit écran, la colonne des chances se resserre pour tenir à côté du sachet.
  const compact = hauteurZone > 0 && hauteurZone < 560;

  return (
    <EcranDefilant remplir gap={12}>
      <StatsPrincipales />

      <View style={styles.entete}>
        <View style={styles.ornement}>
          <Filet sens="gauche" />
          <Text style={styles.losange}>◆</Text>
          <Surtitre style={styles.surtitre}>Booster de la rentrée · {boosters.cartes_par_booster} cartes</Surtitre>
          <Text style={styles.losange}>◆</Text>
          <Filet sens="droite" />
        </View>
        {charge && disponibles > 0 ? (
          <Text style={styles.appel}>
            Touche le <Text style={styles.appelOr}>sachet</Text> pour l’ouvrir
          </Text>
        ) : (
          <SousTitre style={styles.centre}>{indications}</SousTitre>
        )}
      </View>

      {/* Le sachet, en grand, et les chances de chaque rareté sur le côté, dans la place qui reste. */}
      <View
        style={styles.place}
        onLayout={(e) => setZone({ largeur: e.nativeEvent.layout.width, hauteur: e.nativeEvent.layout.height })}
      >
        {/* L'hémicycle en fond : ses sièges sont répartis comme les chances des raretés. */}
        {largeurZone > 0 ? (
          <Hemicycle
            largeur={largeurZone}
            hauteur={hauteurZone}
            groupes={chances.map((r, i) => ({ couleur: couleurGroupe(i), part: r.chance }))}
          />
        ) : null}
        <View style={styles.zone}>
          <View style={styles.scene}>
            <View pointerEvents="none" style={[styles.estrade, { width: largeurPaquet * 1.1 }]} />
            <Animated.View
              style={{ transform: [{ translateY: flotte.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }}
            >
              <Pressable
                onPress={commencer}
                disabled={!charge || disponibles === 0}
                accessibilityRole="button"
                accessibilityLabel="Ouvrir le booster"
                style={disponibles === 0 && charge ? styles.eteint : null}
              >
                <Paquet largeur={largeurPaquet} />
              </Pressable>
            </Animated.View>
          </View>

          {/* Les chances, présentées comme un registre : une ligne par rareté. */}
          <View style={[styles.registre, { width: largeurChances }]}>
            <Text style={styles.registreTitre}>Chances</Text>
            {chances.map((r, i) => {
              const or = styleRarete(r.nom).or;
              return (
                <View key={r.nom} style={styles.ligne}>
                  <View style={styles.ligneTete}>
                    <View style={[styles.marque, { backgroundColor: couleurGroupe(i) }]} />
                    <Text style={[styles.ligneNom, or && { color: couleurs.orClair }]} numberOfLines={compact ? 1 : 2}>
                      {r.nom}
                    </Text>
                  </View>
                  <View style={styles.ligneChiffres}>
                    <Text style={[styles.ligneValeur, or && { color: couleurs.orClair }]}>{r.chance} %</Text>
                    <Text style={styles.ligneDerniere}>↑ {r.chance_derniere_carte} %</Text>
                  </View>
                  <View style={[styles.jauge, compact && styles.cache]}>
                    <View
                      style={{
                        width: `${Math.max(3, (r.chance / chanceMax) * 100)}%`,
                        height: '100%',
                        backgroundColor: couleurGroupe(i),
                      }}
                    />
                  </View>
                </View>
              );
            })}
            <Text style={[styles.legende, compact && styles.cache]}>↑ : la dernière carte, qui a plus de chances d’être rare.</Text>
          </View>
        </View>
      </View>

      {boosters.garantie && avantGarantie !== null ? (
        <Texte doux style={styles.petit}>
          Garantie : au moins une carte {boosters.garantie.rarete_min} ou plus rare tous les{' '}
          {boosters.garantie.tous_les} boosters.{' '}
          {garanti
            ? 'Le prochain booster en contient une !'
            : `Au plus tard dans ${avantGarantie} booster${avantGarantie > 1 ? 's' : ''}.`}
        </Texte>
      ) : null}

      {ouverture ? (
        <OuvertureBooster
          raretes={ordreRaretes}
          tirer={tirer}
          encore={illimite || disponibles > 0}
          onFermer={() => setOuverture(false)}
        />
      ) : null}
    </EcranDefilant>
  );
}

// Couleur de chaque rareté dans l'hémicycle et le registre, de la plus commune (lavande) à la plus rare (or pâle).
const COULEURS_GROUPES = ['#9C8AAE', '#A35FCF', '#6E2F8E', '#E3C27A', '#D8A93B', '#FFF1B5'];
const couleurGroupe = (i: number) => COULEURS_GROUPES[Math.min(i, COULEURS_GROUPES.length - 1)];

// Double filet doré qui s'efface vers l'extérieur.
function Filet({ sens }: { sens: 'gauche' | 'droite' }) {
  const teintes = sens === 'gauche' ? (['rgba(216,169,59,0)', 'rgba(216,169,59,0.75)'] as const) : (['rgba(216,169,59,0.75)', 'rgba(216,169,59,0)'] as const);
  return (
    <View style={styles.filet}>
      <LinearGradient colors={teintes} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.filetTrait} />
      <LinearGradient colors={teintes} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.filetTrait, styles.filetFin]} />
    </View>
  );
}

const styles = StyleSheet.create({
  entete: {
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  ornement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    alignSelf: 'stretch',
  },
  filet: {
    flex: 1,
    gap: 2,
  },
  filetTrait: {
    height: 1,
  },
  filetFin: {
    opacity: 0.45,
  },
  losange: {
    color: couleurs.or,
    fontSize: 7,
  },
  surtitre: {
    color: couleurs.orClair,
    fontSize: 10,
    letterSpacing: 2,
  },
  appel: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  appelOr: {
    color: couleurs.orClair,
    fontStyle: 'italic',
  },
  centre: {
    textAlign: 'center',
  },
  place: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 320,
  },
  zone: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  scene: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  // Estrade sous le sachet : un filet doré et son ombre.
  estrade: {
    position: 'absolute',
    bottom: 4,
    height: 10,
    borderTopWidth: 1,
    borderColor: couleurs.bordOr,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.35)',
    boxShadow: '0px 6px 14px rgba(0,0,0,0.5)',
  },
  eteint: {
    opacity: 0.5,
  },
  registre: {
    borderWidth: 1,
    borderTopWidth: 2,
    borderColor: couleurs.bord,
    borderTopColor: couleurs.or,
    borderRadius: 4,
    backgroundColor: 'rgba(22,9,32,0.86)',
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 7,
    boxShadow: '0px 8px 18px rgba(0,0,0,0.45)',
  },
  registreTitre: {
    color: couleurs.orClair,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    paddingBottom: 5,
    borderBottomWidth: 1,
    borderColor: couleurs.bordOr,
  },
  ligne: {
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderColor: couleurs.bord,
    gap: 1,
  },
  ligneTete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  marque: {
    width: 7,
    height: 7,
    borderRadius: 1,
  },
  ligneNom: {
    flex: 1,
    color: couleurs.texteDoux,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  ligneChiffres: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: 6,
  },
  ligneValeur: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  ligneDerniere: {
    color: couleurs.texteDoux,
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  jauge: {
    height: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(230,220,238,0.08)',
    marginTop: 3,
  },
  cache: {
    display: 'none',
  },
  legende: {
    color: couleurs.texteDoux,
    fontSize: 9,
    marginTop: 5,
    fontStyle: 'italic',
  },
  petit: {
    fontSize: 13,
  },
});
