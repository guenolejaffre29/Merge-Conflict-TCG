import { useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useBoosters } from '../../boosters/BoostersProvider';
import { CarteTirable, CarteTiree, tirerBooster } from '../../boosters/tirage';
import { CarteVisuelle, DosDeCarte, FORMAT_CARTE } from '../../components/carte/CarteVisuelle';
import { infosCarte } from '../../components/carte/infosCarte';
import { Paquet } from '../../components/carte/Paquet';
import { Bouton, EcranDefilant, Panneau, Pastille, Texte, Titre } from '../../components/ui';
import { useCollection } from '../../collection/CollectionProvider';
import { donnees } from '../../donnees';
import { useQuetes } from '../../quetes/QuetesProvider';
import { couleurs, styleRarete } from '../../theme/theme';

// Déroulé d'une ouverture, comme un vrai booster : on déchire le sachet,
// puis on découvre les cartes une par une (la cinquième a plus de chances d'être rare).
type Phase = 'paquet' | 'ouverture' | 'revelation' | 'resume';

const anime = (valeur: Animated.Value, vers: number, duree: number, easing = Easing.out(Easing.cubic)) =>
  Animated.timing(valeur, { toValue: vers, duration: duree, easing, useNativeDriver: false });

export default function Boosters() {
  const { boosters, personnages, sorts } = donnees();
  const { ajouter } = useCollection();
  const { charge, gratuits, bonus, disponibles, illimite, consommer } = useBoosters();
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

  // Les sorts n'ont pas de marqueur « secrète » : aucun n'est secret.
  const cartes: CarteTirable[] = [
    ...personnages.map(({ id, nom, secrete }) => ({ id, nom, secrete })),
    ...sorts.map(({ id, nom }) => ({ id, nom, secrete: false })),
  ];

  const largeurPaquet = Math.min(240, width - 80);
  const largeurCarte = Math.min(300, width - 64);
  const largeurUtile = Math.min(width, 900) - 32;
  const parLigne = largeurUtile > 700 ? 3 : 2;
  const largeurMini = Math.min(220, (largeurUtile - (parLigne - 1) * 12) / parLigne);

  const ouvrir = () => {
    if (phase === 'ouverture' || !consommer()) return;
    const tire = tirerBooster(cartes, boosters);
    ajouter(tire);
    signaler({ type: 'ouvrir_boosters' });
    setBooster(tire);
    setIndice(0);
    setFace(false);
    setPhase('ouverture');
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

  const compteur = !charge
    ? 'Chargement…'
    : illimite
      ? 'Boosters illimités pour les tests.'
      : disponibles > 0
        ? `Gratuits aujourd'hui : ${gratuits} · Bonus : ${bonus}`
        : 'Plus de booster aujourd’hui : reviens demain ou termine des quêtes !';

  return (
    <EcranDefilant>
      <View style={styles.entete}>
        <Titre>Boosters</Titre>
        {illimite ? <Pastille or>Mode test</Pastille> : null}
      </View>

      {phase === 'paquet' || phase === 'ouverture' ? (
        <>
          <Panneau>
            <Texte>{compteur}</Texte>
          </Panneau>
          <View style={styles.scene}>
            <Animated.View
              style={{
                opacity: sortie.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                transform: [
                  { rotate: secousse.interpolate({ inputRange: [-1, 1], outputRange: ['-4deg', '4deg'] }) },
                  { translateY: sortie.interpolate({ inputRange: [0, 1], outputRange: [0, 260] }) },
                ],
              }}
            >
              <Pressable
                onPress={ouvrir}
                disabled={!charge || disponibles === 0}
                accessibilityLabel="Ouvrir le booster"
              >
                <Paquet largeur={largeurPaquet} vedette={infosCarte('general-kamp')} dechirure={dechirure} />
              </Pressable>
            </Animated.View>
          </View>
          <Bouton
            titre={phase === 'ouverture' ? 'Ouverture…' : 'Ouvrir un booster'}
            onPress={ouvrir}
            desactive={!charge || disponibles === 0 || phase === 'ouverture'}
          />
        </>
      ) : null}

      {phase === 'revelation' && actuelle ? (
        <>
          <Texte doux style={styles.centreTexte}>
            Carte {indice + 1} sur {booster.length} · {face ? 'touche pour la suivante' : 'touche pour retourner'}
          </Texte>
          <View style={[styles.scene, { minHeight: largeurCarte * FORMAT_CARTE + 60 }]}>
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
          <Texte doux>Ton booster, ajouté à ta collection :</Texte>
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

const styles = StyleSheet.create({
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
