import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useBoosters } from '../../boosters/BoostersProvider';
import { CarteTirable, CarteTiree, tirerBooster } from '../../boosters/tirage';
import { CarteVisuelle, DosDeCarte } from '../../components/carte/CarteVisuelle';
import { infosCarte } from '../../components/carte/infosCarte';
import { Bouton, EcranDefilant, Panneau, Texte, Titre } from '../../components/ui';
import { useCollection } from '../../collection/CollectionProvider';
import { donnees } from '../../donnees';
import { useQuetes } from '../../quetes/QuetesProvider';
import { couleurs, degrades } from '../../theme/theme';

export default function Boosters() {
  const { boosters, personnages, sorts } = donnees();
  const { ajouter } = useCollection();
  const { charge, gratuits, bonus, disponibles, consommer } = useBoosters();
  const { signaler } = useQuetes();
  const [booster, setBooster] = useState<CarteTiree<CarteTirable>[]>([]);
  const [retournees, setRetournees] = useState<boolean[]>([]);
  const { width } = useWindowDimensions();

  // Les sorts n'ont pas de marqueur « secrète » : aucun n'est secret.
  const cartes: CarteTirable[] = [
    ...personnages.map(({ id, nom, secrete }) => ({ id, nom, secrete })),
    ...sorts.map(({ id, nom }) => ({ id, nom, secrete: false })),
  ];

  const ouvrir = () => {
    if (!consommer()) return;
    const tire = tirerBooster(cartes, boosters);
    setBooster(tire);
    setRetournees(tire.map(() => false));
    ajouter(tire);
    signaler({ type: 'ouvrir_boosters' });
  };

  const retourner = (i: number) => setRetournees((actuel) => actuel.map((r, j) => r || j === i));
  const toutRetourne = retournees.every(Boolean);

  // Deux cartes par ligne sur téléphone, plus sur un grand écran.
  const largeurUtile = Math.min(width, 900) - 32;
  const parLigne = largeurUtile > 700 ? 3 : 2;
  const largeurCarte = Math.min(260, (largeurUtile - (parLigne - 1) * 12) / parLigne);

  return (
    <EcranDefilant>
      <Titre>Boosters</Titre>
      <Panneau>
        <Texte>
          {!charge
            ? 'Chargement…'
            : disponibles > 0
              ? `Gratuits aujourd'hui : ${gratuits} · Bonus : ${bonus}`
              : 'Plus de booster aujourd’hui : reviens demain ou termine des quêtes !'}
        </Texte>
      </Panneau>

      <View style={styles.paquetZone}>
        <Paquet />
        <Bouton
          titre="Ouvrir un booster"
          onPress={ouvrir}
          desactive={!charge || disponibles === 0}
          style={styles.bouton}
        />
      </View>

      {booster.length > 0 ? (
        <>
          <View style={styles.ligneTitre}>
            <Texte doux>{toutRetourne ? 'Ton booster :' : 'Touche une carte pour la retourner.'}</Texte>
            {!toutRetourne ? (
              <Bouton
                titre="Tout retourner"
                variante="discret"
                onPress={() => setRetournees(booster.map(() => true))}
              />
            ) : null}
          </View>
          <View style={styles.grille}>
            {booster.map(({ carte, rarete }, i) => {
              const infos = infosCarte(carte.id);
              return (
                <Pressable
                  key={i}
                  onPress={() => retourner(i)}
                  accessibilityLabel={retournees[i] ? undefined : 'Carte cachée'}
                >
                  {retournees[i] && infos ? (
                    <CarteVisuelle carte={infos} rarete={rarete} largeur={largeurCarte} />
                  ) : (
                    <DosDeCarte largeur={largeurCarte} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </>
      ) : null}
    </EcranDefilant>
  );
}

// Le paquet de boosters, dessiné aux couleurs du jeu.
function Paquet() {
  return (
    <LinearGradient colors={degrades.or} style={styles.paquet}>
      <LinearGradient colors={degrades.violet} style={styles.paquetInterieur}>
        <Text style={styles.paquetTitre}>MERGE</Text>
        <Text style={styles.paquetTitre}>CONFLICT</Text>
        <View style={styles.paquetBande}>
          <Text style={styles.paquetBandeTexte}>BOOSTER · 5 CARTES</Text>
        </View>
      </LinearGradient>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  paquetZone: {
    alignItems: 'center',
    gap: 16,
    paddingVertical: 8,
  },
  paquet: {
    width: 170,
    height: 240,
    borderRadius: 18,
    padding: 5,
    transform: [{ rotate: '-3deg' }],
    shadowColor: couleurs.or,
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
  paquetInterieur: {
    flex: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paquetTitre: {
    color: couleurs.orClair,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 3,
  },
  paquetBande: {
    marginTop: 18,
    backgroundColor: couleurs.or,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  paquetBandeTexte: {
    color: couleurs.encre,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  bouton: {
    alignSelf: 'stretch',
  },
  ligneTitre: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  grille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
});
