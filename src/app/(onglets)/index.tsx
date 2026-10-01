import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useBoosters } from '../../boosters/BoostersProvider';
import { cartesNouvelles } from '../../boosters/ouverture';
import { CarteTirable, contientRareteGarantie, tirerBooster } from '../../boosters/tirage';
import { CarteOuverte, OuvertureBooster } from '../../components/booster/OuvertureBooster';
import { Paquet } from '../../components/carte/Paquet';
import { Bouton, EcranDefilant, Panneau, Pastille, SousTitre, Texte, Titre } from '../../components/ui';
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

  const largeurPaquet = Math.min(250, width - 80);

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
      ? 'Touche le sachet pour l’ouvrir.'
      : 'Plus de booster aujourd’hui : reviens demain ou termine des quêtes !';

  return (
    <EcranDefilant>
      <View style={styles.entete}>
        <Titre>Boosters</Titre>
        {illimite ? <Pastille or>Mode test</Pastille> : null}
      </View>

      <>
          <View style={styles.compteurs}>
            <Compteur titre="Gratuits" valeur={illimite ? '∞' : String(gratuits)} />
            <Compteur titre="Bonus" valeur={illimite ? '∞' : String(bonus)} or />
          </View>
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
              style={{
                  transform: [
                  { translateY: flotte.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) },
                ],
              }}
            >
              <Pressable
                onPress={commencer}
                disabled={!charge || disponibles === 0}
                accessibilityLabel="Ouvrir le booster"
                style={disponibles === 0 && charge ? styles.eteint : null}
              >
                <Paquet largeur={largeurPaquet} />
              </Pressable>
            </Animated.View>
          </View>
          <Texte doux style={styles.centreTexte}>
            {indications}
          </Texte>
          <Bouton
            titre="Ouvrir un booster"
            onPress={commencer}
            desactive={!charge || disponibles === 0}
          />
          <Panneau>
            <SousTitre>Chances par carte</SousTitre>
            <Texte doux style={styles.petit}>
              {boosters.cartes_par_booster} cartes par booster ; la dernière a plus de chances d’être rare.
            </Texte>
            <View style={styles.ligneChance}>
              <Text style={styles.symbole} />
              <Text style={styles.nomRarete} />
              <Text style={styles.legende}>cartes 1 à {boosters.cartes_par_booster - 1}</Text>
              <Text style={styles.legende}>dernière</Text>
            </View>
            {chancesAffichees(boosters.raretes).map((r) => (
              <View key={r.nom} style={styles.ligneChance}>
                <Text style={[styles.symbole, { color: estRareteOr(r.nom) ? couleurs.or : couleurs.violetVif }]}>
                  {styleRarete(r.nom).symbole}
                </Text>
                <Text style={[styles.nomRarete, estRareteOr(r.nom) && { color: couleurs.orClair }]}>{r.nom}</Text>
                <Text style={styles.chance}>{r.chance} %</Text>
                <Text style={styles.chanceDerniere}>{r.chance_derniere_carte} %</Text>
              </View>
            ))}
            {boosters.garantie && avantGarantie !== null ? (
              <Texte doux style={styles.petit}>
                Garantie : au moins une carte {boosters.garantie.rarete_min} ou plus rare tous les{' '}
                {boosters.garantie.tous_les} boosters.{' '}
                {garanti
                  ? 'Le prochain booster en contient une !'
                  : `Au plus tard dans ${avantGarantie} booster${avantGarantie > 1 ? 's' : ''}.`}
              </Texte>
            ) : null}
          </Panneau>
      </>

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
  compteurs: {
    flexDirection: 'row',
    gap: 10,
  },
  compteur: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    backgroundColor: couleurs.panneau,
    borderWidth: 1.5,
    borderColor: couleurs.violet,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  compteurOr: {
    borderColor: couleurs.orFonce,
  },
  compteurValeur: {
    color: couleurs.texte,
    fontSize: 22,
    fontWeight: '900',
  },
  compteurTitre: {
    color: couleurs.texteDoux,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  socle: {
    position: 'absolute',
    bottom: 10,
    height: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(139,63,178,0.45)',
    boxShadow: '0px 0px 28px 14px rgba(139,63,178,0.35)',
  },
  eteint: {
    opacity: 0.5,
  },
  petit: {
    fontSize: 13,
  },
  ligneChance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  symbole: {
    width: 34,
    fontSize: 12,
    fontWeight: '900',
  },
  nomRarete: {
    flex: 1,
    color: couleurs.texte,
    fontWeight: '700',
    fontSize: 14,
  },
  chance: {
    width: 64,
    textAlign: 'right',
    color: couleurs.texte,
    fontWeight: '800',
    fontSize: 14,
  },
  chanceDerniere: {
    width: 64,
    textAlign: 'right',
    color: couleurs.orClair,
    fontWeight: '800',
    fontSize: 14,
  },
  legende: {
    width: 64,
    textAlign: 'right',
    color: couleurs.texteDoux,
    fontSize: 10,
  },
  pointActuel: {
    backgroundColor: couleurs.orClair,
    transform: [{ scale: 1.3 }],
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scene: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  centreTexte: {
    textAlign: 'center',
  },
});
