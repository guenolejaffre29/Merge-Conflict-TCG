import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useBoosters } from '../../boosters/BoostersProvider';
import { cartesNouvelles } from '../../boosters/ouverture';
import { CarteTirable, contientRareteGarantie, tirerBooster } from '../../boosters/tirage';
import { CarteOuverte, OuvertureBooster } from '../../components/booster/OuvertureBooster';
import { FORMAT_PAQUET, Paquet } from '../../components/carte/Paquet';
import { Amphi } from '../../components/accueil/Amphi';
import { Etincelles } from '../../components/accueil/Etincelles';
import { Rayons } from '../../components/accueil/Rayons';
import { StatsPrincipales } from '../../components/BandeauStats';
import { EcranDefilant, SousTitre, Surtitre, Texte } from '../../components/ui';
import { useCollection } from '../../collection/CollectionProvider';
import { chancesAffichees, donnees, raretesDeCarte } from '../../donnees';
import { useQuetes } from '../../quetes/QuetesProvider';
import { couleurs, degrades, polices, styleRarete } from '../../theme/theme';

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
        anime(flotte, 1, 1600, Easing.inOut(Easing.sin)),
        anime(flotte, 0, 1600, Easing.inOut(Easing.sin)),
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
  const largeurChances = largeurUtile > 600 ? 210 : 96;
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
          <LinearGradient
            colors={['rgba(245,217,138,0)', 'rgba(245,217,138,0.7)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.filet}
          />
          <Surtitre style={styles.surtitre}>✦ Booster de la rentrée · {boosters.cartes_par_booster} cartes ✦</Surtitre>
          <LinearGradient
            colors={['rgba(245,217,138,0.7)', 'rgba(245,217,138,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.filet}
          />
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
        {/* L'amphi en fond, le projecteur et les rayons derrière le sachet, des étincelles autour. */}
        {largeurZone > 0 ? <Amphi largeur={largeurZone} hauteur={hauteurZone} /> : null}
        <View style={styles.zone}>
          <View style={styles.scene}>
            <Rayons taille={largeurPaquet * FORMAT_PAQUET * 1.25} />
            <Etincelles largeur={largeurPaquet * 1.2} hauteur={largeurPaquet * FORMAT_PAQUET} />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.socle,
                {
                  width: largeurPaquet * 0.8,
                  opacity: flotte.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.35] }),
                  transform: [{ scaleX: flotte.interpolate({ inputRange: [0, 1], outputRange: [1, 0.85] }) }],
                },
              ]}
            />
            <Animated.View
              style={{ transform: [{ translateY: flotte.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }] }}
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

          <View style={[styles.chances, { width: largeurChances }]}>
            {chances.map((r) => {
              const style = styleRarete(r.nom);
              const or = style.or;
              return (
                <View key={r.nom} style={[styles.chance, or && styles.chanceOr]}>
                  {/* Liseré aux couleurs du cadre de la rareté. */}
                  <LinearGradient colors={style.cadre} style={styles.chanceLisere} />
                  <View style={styles.chanceCorps}>
                    <View style={styles.chanceTete}>
                      <Text style={[styles.chanceSymbole, { color: or ? couleurs.or : couleurs.violetVif }]}>
                        {style.symbole}
                      </Text>
                      <Text
                        style={[styles.chanceNom, or && { color: couleurs.orClair }]}
                        numberOfLines={compact ? 1 : 2}
                      >
                        {r.nom}
                      </Text>
                    </View>
                    <View style={styles.chanceChiffres}>
                      <Text style={[styles.chanceValeur, or && { color: couleurs.orClair }]}>{r.chance} %</Text>
                      <Text style={styles.chanceDerniere}>↑ {r.chance_derniere_carte} %</Text>
                    </View>
                    <View style={[styles.jauge, compact && styles.cache]}>
                      <LinearGradient
                        colors={or ? degrades.or : degrades.violet}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={{ width: `${Math.max(4, (r.chance / chanceMax) * 100)}%`, height: '100%' }}
                      />
                    </View>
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

const styles = StyleSheet.create({
  entete: {
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  ornement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'stretch',
  },
  filet: {
    flex: 1,
    height: 1,
  },
  surtitre: {
    color: couleurs.orClair,
    fontSize: 10,
  },
  appel: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    textShadowColor: 'rgba(182,92,224,0.6)',
    textShadowRadius: 14,
  },
  appelOr: {
    color: couleurs.orClair,
    fontStyle: 'italic',
    textShadowColor: 'rgba(245,217,138,0.7)',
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
  socle: {
    position: 'absolute',
    bottom: 6,
    height: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(139,63,178,0.45)',
    boxShadow: '0px 0px 28px 14px rgba(139,63,178,0.35)',
  },
  eteint: {
    opacity: 0.5,
  },
  chances: {
    gap: 6,
  },
  chance: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: 'rgba(36,16,48,0.82)',
    borderRadius: 12,
    overflow: 'hidden',
    boxShadow: '0px 4px 10px rgba(0,0,0,0.35)',
  },
  chanceOr: {
    borderColor: couleurs.bordOr,
    boxShadow: '0px 0px 12px rgba(216,169,59,0.28)',
  },
  chanceLisere: {
    width: 4,
  },
  chanceCorps: {
    flex: 1,
    paddingHorizontal: 7,
    paddingVertical: 5,
    gap: 1,
  },
  chanceTete: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 3,
  },
  chanceSymbole: {
    fontSize: 9,
    lineHeight: 13,
    fontWeight: '900',
  },
  cache: {
    display: 'none',
  },
  chanceNom: {
    flex: 1,
    color: couleurs.texteDoux,
    fontSize: 10,
    fontWeight: '800',
  },
  chanceChiffres: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: 6,
  },
  chanceValeur: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 16,
    fontWeight: '700',
  },
  chanceDerniere: {
    color: couleurs.orClair,
    fontSize: 10,
    fontWeight: '800',
  },
  jauge: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(230,220,238,0.08)',
    marginTop: 2,
  },
  legende: {
    color: couleurs.texteDoux,
    fontSize: 9,
  },
  petit: {
    fontSize: 13,
  },
});
