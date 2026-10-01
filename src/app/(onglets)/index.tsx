import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useBoosters } from '../../boosters/BoostersProvider';
import { cartesNouvelles } from '../../boosters/ouverture';
import { CarteTirable, contientRareteGarantie, tirerBooster } from '../../boosters/tirage';
import { CarteOuverte, OuvertureBooster } from '../../components/booster/OuvertureBooster';
import { FORMAT_PAQUET, Paquet } from '../../components/carte/Paquet';
import { StatsPrincipales } from '../../components/BandeauStats';
import { EcranDefilant, Pastille, SousTitre, Surtitre, Texte } from '../../components/ui';
import { useCollection } from '../../collection/CollectionProvider';
import { chancesAffichees, donnees, raretesDeCarte } from '../../donnees';
import { useQuetes } from '../../quetes/QuetesProvider';
import { couleurs, estRareteOr, styleRarete } from '../../theme/theme';

const anime = (valeur: Animated.Value, vers: number, duree: number, easing = Easing.out(Easing.cubic)) =>
  Animated.timing(valeur, { toValue: vers, duration: duree, easing, useNativeDriver: false });

export default function Boosters() {
  const { boosters, personnages, sorts } = donnees();
  const { collection, ajouter } = useCollection();
  const { charge, gratuits, bonus, disponibles, illimite, consommer, garanti, avantGarantie, noterBooster } =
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
  const [hauteurZone, setHauteurZone] = useState(0);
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

  return (
    <EcranDefilant remplir gap={12}>
      <StatsPrincipales />

      <View style={styles.entete}>
        <View style={styles.enteteTexte}>
          <Surtitre>Booster · {boosters.cartes_par_booster} cartes</Surtitre>
          <SousTitre>{indications}</SousTitre>
        </View>
        <View style={styles.compteurs}>
          {illimite ? <Pastille or>Mode test</Pastille> : null}
          <Compteur titre="Gratuits" valeur={illimite ? '∞' : String(gratuits)} />
          <Compteur titre="Bonus" valeur={illimite ? '∞' : String(bonus)} or />
        </View>
      </View>

      {/* Le sachet, en grand, et les chances de chaque rareté sur le côté, dans la place qui reste. */}
      <View style={styles.place} onLayout={(e) => setHauteurZone(e.nativeEvent.layout.height)}>
        <View style={styles.zone}>
          <View style={styles.scene}>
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
              const or = estRareteOr(r.nom);
              return (
                <View key={r.nom} style={[styles.chance, or && styles.chanceOr]}>
                  <Text style={[styles.chanceNom, or && { color: couleurs.orClair }]}>
                    <Text style={{ color: or ? couleurs.or : couleurs.violetVif }}>{styleRarete(r.nom).symbole} </Text>
                    {r.nom}
                  </Text>
                  <View style={styles.chanceChiffres}>
                    <Text style={styles.chanceValeur}>{r.chance} %</Text>
                    <Text style={styles.chanceDerniere}>↑ {r.chance_derniere_carte} %</Text>
                  </View>
                </View>
              );
            })}
            <Text style={styles.legende}>↑ : la dernière carte, qui a plus de chances d’être rare.</Text>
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

function Compteur({ titre, valeur, or = false }: { titre: string; valeur: string; or?: boolean }) {
  return (
    <View style={[styles.compteur, or && styles.compteurOr]}>
      <Text style={[styles.compteurValeur, or && { color: couleurs.orClair }]}>{valeur}</Text>
      <Text style={styles.compteurTitre}>{titre}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  entete: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 6,
  },
  enteteTexte: {
    flex: 1,
    gap: 2,
  },
  compteurs: {
    alignItems: 'flex-end',
    gap: 4,
  },
  place: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 320,
  },
  compteur: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: couleurs.nuitClaire,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  compteurOr: {
    borderColor: couleurs.bordOr,
  },
  compteurValeur: {
    color: couleurs.texte,
    fontSize: 15,
    fontWeight: '900',
  },
  compteurTitre: {
    color: couleurs.texteDoux,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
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
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: couleurs.nuitClaire,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  chanceOr: {
    borderColor: couleurs.bordOr,
  },
  chanceNom: {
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
    fontSize: 15,
    fontWeight: '900',
  },
  chanceDerniere: {
    color: couleurs.orClair,
    fontSize: 10,
    fontWeight: '800',
  },
  legende: {
    color: couleurs.texteDoux,
    fontSize: 9,
  },
  petit: {
    fontSize: 13,
  },
});
