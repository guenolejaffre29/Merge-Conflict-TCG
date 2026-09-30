import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useBoosters } from '../../boosters/BoostersProvider';
import { CarteTirable, CarteTiree, contientRareteGarantie, tirerBooster } from '../../boosters/tirage';
import { retourDeCarte } from '../../sons/retours';
import { jouerSon, vibrer } from '../../sons/sons';
import { CarteVisuelle, DosDeCarte, FORMAT_CARTE } from '../../components/carte/CarteVisuelle';
import { infosCarte } from '../../components/carte/infosCarte';
import { Rayons } from '../../components/carte/dessins';
import { Paquet } from '../../components/carte/Paquet';
import { Bouton, EcranDefilant, Panneau, Pastille, SousTitre, Texte, Titre } from '../../components/ui';
import { useCollection } from '../../collection/CollectionProvider';
import { donnees } from '../../donnees';
import { useQuetes } from '../../quetes/QuetesProvider';
import { couleurs, estRareteOr, styleRarete } from '../../theme/theme';

// Déroulé d'une ouverture, comme un vrai booster : on déchire le sachet,
// puis on découvre les cartes une par une (la cinquième a plus de chances d'être rare).
type Phase = 'paquet' | 'ouverture' | 'revelation' | 'resume';

const anime = (valeur: Animated.Value, vers: number, duree: number, easing = Easing.out(Easing.cubic)) =>
  Animated.timing(valeur, { toValue: vers, duration: duree, easing, useNativeDriver: false });

export default function Boosters() {
  const { boosters, personnages, sorts } = donnees();
  const { ajouter } = useCollection();
  const { charge, gratuits, bonus, disponibles, illimite, consommer, garanti, avantGarantie, noterBooster } =
    useBoosters();
  const { signaler } = useQuetes();
  const { width } = useWindowDimensions();

  const [phase, setPhase] = useState<Phase>('paquet');
  const [booster, setBooster] = useState<CarteTiree<CarteTirable>[]>([]);
  const [indice, setIndice] = useState(0);
  const [face, setFace] = useState(false);

  const [secousse] = useState(() => new Animated.Value(0));
  const [dechirure] = useState(() => new Animated.Value(0));
  const [sortie] = useState(() => new Animated.Value(0));
  const [retournement] = useState(() => new Animated.Value(1));
  const [glisse] = useState(() => new Animated.Value(0));
  const [eclat] = useState(() => new Animated.Value(0));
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

  // Les sorts n'ont pas de marqueur « secrète » : aucun n'est secret.
  const cartes: CarteTirable[] = [
    ...personnages.map(({ id, nom, secrete }) => ({ id, nom, secrete })),
    ...sorts.map(({ id, nom }) => ({ id, nom, secrete: false })),
  ];

  const largeurPaquet = Math.min(250, width - 80);
  const largeurCarte = Math.min(300, width - 64);
  const largeurUtile = Math.min(width, 900) - 32;
  const parLigne = largeurUtile > 700 ? 3 : 2;
  const largeurMini = Math.min(220, (largeurUtile - (parLigne - 1) * 12) / parLigne);

  const ouvrir = () => {
    if (phase === 'ouverture' || !consommer()) return;
    const tire = tirerBooster(cartes, boosters, Math.random, garanti);
    ajouter(tire);
    noterBooster(contientRareteGarantie(tire, boosters));
    signaler({ type: 'ouvrir_boosters' });
    setBooster(tire);
    setIndice(0);
    setFace(false);
    setPhase('ouverture');
    jouerSon('dechirure');
    vibrer('legere');
    secousse.setValue(0);
    dechirure.setValue(0);
    sortie.setValue(0);

    // Le sachet tremble, la bande du haut se déchire, puis le sachet glisse vers le bas.
    Animated.sequence([
      Animated.sequence([1, -1, 1, -1, 0.6, -0.6, 0].map((v) => anime(secousse, v, 70, Easing.linear))),
      anime(dechirure, 1, 520),
      Animated.delay(120),
      anime(sortie, 1, 420, Easing.in(Easing.cubic)),
    ]).start(() => {
      retournement.setValue(1);
      glisse.setValue(0);
      eclat.setValue(0);
      setPhase('revelation');
    });
  };

  // Premier toucher : la carte se retourne. Toucher suivant : elle part et la suivante arrive.
  const toucherCarte = () => {
    if (!face) {
      anime(retournement, 0, 160, Easing.in(Easing.quad)).start(() => {
        const retournee = booster[indice];
        if (retournee) {
          const { son, vibration } = retourDeCarte(
            retournee.rarete,
            boosters.raretes.map((r) => r.nom),
          );
          jouerSon(son);
          vibrer(vibration);
        }
        setFace(true);
        Animated.parallel([anime(retournement, 1, 220), anime(eclat, 1, 500)]).start();
      });
      return;
    }
    anime(glisse, 1, 260, Easing.in(Easing.cubic)).start(() => {
      if (indice + 1 >= booster.length) {
        setPhase('resume');
        return;
      }
      setIndice(indice + 1);
      setFace(false);
      retournement.setValue(1);
      eclat.setValue(0);
      glisse.setValue(-1);
      anime(glisse, 0, 260).start();
    });
  };

  const actuelle = booster[indice];
  const infosActuelle = actuelle ? infosCarte(actuelle.carte.id) : null;
  const brille = actuelle ? actuelle.rarete !== 'Commune' : false;
  const couleurHalo = actuelle && styleRarete(actuelle.rarete).or ? couleurs.orClair : couleurs.violetVif;

  const indications = !charge
    ? 'Chargement…'
    : disponibles > 0
      ? 'Touche le sachet pour l’ouvrir.'
      : 'Plus de booster aujourd’hui : reviens demain ou termine des quêtes !';

  // Rareté la plus haute du booster, pour le récapitulatif.
  const ordreRaretes = boosters.raretes.map((r) => r.nom);
  const meilleure = booster.reduce<string | null>(
    (m, { rarete }) => (m === null || ordreRaretes.indexOf(rarete) > ordreRaretes.indexOf(m) ? rarete : m),
    null,
  );

  return (
    <EcranDefilant>
      <View style={styles.entete}>
        <Titre>Boosters</Titre>
        {illimite ? <Pastille or>Mode test</Pastille> : null}
      </View>

      {phase === 'paquet' || phase === 'ouverture' ? (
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
                opacity: sortie.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                transform: [
                  { translateY: flotte.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) },
                  { rotate: secousse.interpolate({ inputRange: [-1, 1], outputRange: ['-4deg', '4deg'] }) },
                  { translateY: sortie.interpolate({ inputRange: [0, 1], outputRange: [0, 260] }) },
                ],
              }}
            >
              <Pressable
                onPress={ouvrir}
                disabled={!charge || disponibles === 0}
                accessibilityLabel="Ouvrir le booster"
                style={disponibles === 0 && charge ? styles.eteint : null}
              >
                <Paquet largeur={largeurPaquet} vedette={infosCarte('general-kamp')} dechirure={dechirure} />
              </Pressable>
            </Animated.View>
          </View>
          <Texte doux style={styles.centreTexte}>
            {indications}
          </Texte>
          <Bouton
            titre={phase === 'ouverture' ? 'Ouverture…' : 'Ouvrir un booster'}
            onPress={ouvrir}
            desactive={!charge || disponibles === 0 || phase === 'ouverture'}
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
            {boosters.raretes.map((r) => (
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
      ) : null}

      {phase === 'revelation' && actuelle ? (
        <>
          <View style={styles.progression}>
            {booster.map(({ rarete }, i) => (
              <View
                key={i}
                style={[
                  styles.point,
                  i < indice && { backgroundColor: estRareteOr(rarete) ? couleurs.or : couleurs.violetVif },
                  i === indice && styles.pointActuel,
                ]}
              />
            ))}
          </View>
          <Texte doux style={styles.centreTexte}>
            Carte {indice + 1} sur {booster.length} · {face ? 'touche pour la suivante' : 'touche pour retourner'}
          </Texte>
          <View style={[styles.scene, styles.coupe, { minHeight: largeurCarte * FORMAT_CARTE + 60 }]}>
            {face && brille ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.halo,
                  {
                    opacity: eclat,
                    transform: [{ scale: eclat.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }],
                  },
                ]}
              >
                <Rayons taille={largeurCarte * 1.45} couleur={couleurHalo} nombre={20} opacite={0.22} />
              </Animated.View>
            ) : null}
            {face && brille ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.halo,
                  {
                    width: largeurCarte * 1.1,
                    height: largeurCarte * 1.1,
                    borderRadius: largeurCarte * 0.55,
                    backgroundColor: couleurHalo,
                    boxShadow: `0px 0px 80px ${couleurHalo}`,
                    opacity: eclat.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }),
                    transform: [{ scale: eclat.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
                  },
                ]}
              />
            ) : null}
            <Animated.View
              style={{
                opacity: glisse.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
                transform: [
                  { translateX: glisse.interpolate({ inputRange: [-1, 0, 1], outputRange: [120, 0, -260] }) },
                  { rotate: glisse.interpolate({ inputRange: [-1, 0, 1], outputRange: ['6deg', '0deg', '-14deg'] }) },
                  { scaleX: retournement },
                ],
              }}
            >
              <Pressable onPress={toucherCarte} accessibilityLabel={face ? 'Carte suivante' : 'Retourner la carte'}>
                {face && infosActuelle ? (
                  <CarteVisuelle carte={infosActuelle} rarete={actuelle.rarete} largeur={largeurCarte} />
                ) : (
                  <DosDeCarte largeur={largeurCarte} />
                )}
              </Pressable>
            </Animated.View>
          </View>
          {face && brille ? (
            <Animated.View style={[styles.centre, { opacity: eclat }]}>
              <Text style={[styles.rarete, { color: couleurHalo }]}>✦ {actuelle.rarete.toUpperCase()} ✦</Text>
            </Animated.View>
          ) : null}
          <Bouton titre="Passer à la fin" variante="discret" onPress={() => setPhase('resume')} />
        </>
      ) : null}

      {phase === 'resume' ? (
        <>
          <View style={styles.centre}>
            <SousTitre>Ton booster</SousTitre>
            <Texte doux>Ajouté à ta collection</Texte>
            {meilleure && meilleure !== 'Commune' ? (
              <Text
                style={[
                  styles.rarete,
                  styles.meilleure,
                  { color: estRareteOr(meilleure) ? couleurs.orClair : '#D9B8EE' },
                ]}
              >
                ✦ {meilleure.toUpperCase()} ✦
              </Text>
            ) : null}
          </View>
          <View style={styles.grille}>
            {booster.map(({ carte, rarete }, i) => {
              const infos = infosCarte(carte.id);
              return infos ? <CarteVisuelle key={i} carte={infos} rarete={rarete} largeur={largeurMini} /> : null;
            })}
          </View>
          <Bouton
            titre="Ouvrir un autre booster"
            onPress={() => setPhase('paquet')}
            desactive={!charge || disponibles === 0}
          />
        </>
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
  progression: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  point: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: couleurs.panneauClair,
  },
  pointActuel: {
    backgroundColor: couleurs.orClair,
    transform: [{ scale: 1.3 }],
  },
  meilleure: {
    marginTop: 4,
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
  halo: {
    position: 'absolute',
  },
  coupe: {
    overflow: 'hidden',
  },
  centre: {
    alignItems: 'center',
  },
  centreTexte: {
    textAlign: 'center',
  },
  rarete: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 3,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 8,
  },
  grille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
});
