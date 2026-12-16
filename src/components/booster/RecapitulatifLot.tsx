import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { arriveCachee } from '../../boosters/ouverture';
import { CarteRegroupee, compterParRarete } from '../../boosters/plusieurs';
import { couleurs, gemme, styleRarete } from '../../theme/theme';
import { CarteVisuelle, FORMAT_CARTE } from '../carte/CarteVisuelle';
import { useCarteEnGrand } from '../carte/contexteCarteEnGrand';
import { infosCarte } from '../carte/infosCarte';
import { Bouton, Gemme } from '../ui';
import type { CarteOuverte } from './OuvertureBooster';

const NATIF = Platform.OS !== 'web';

// Récapitulatif d'une ouverture de plusieurs boosters (« Ouvrir 5 » de l'accueil), affiché par
// OuvertureBooster une fois toutes les cartes passées : chiffres par rareté, les cartes Full Art et
// plus rares en grand, les autres regroupées en dessous (×N quand on l'a eue plusieurs fois).
// Toucher une carte l'affiche en grand.
export function Recapitulatif({
  lot,
  raretes,
  largeurEcran,
  hauteurEcran,
  encore,
  onEncore,
  onFermer,
}: {
  lot: { boosters: CarteOuverte[][]; godPacks: number };
  raretes: string[];
  largeurEcran: number;
  // Hauteur de l'écran : sur PC, les 5 boosters tiennent sans défiler.
  hauteurEcran: number;
  encore: boolean;
  onEncore: () => void;
  onFermer: () => void;
}) {
  const toutes = lot.boosters.flat();
  const parRarete = compterParRarete(toutes, raretes);
  const nouvelles = new Set(toutes.filter((c) => c.nouvelle).map((c) => `${c.carte.id}|${c.rarete}`)).size;

  // Une ligne de 5 cartes par booster, dans l'ordre où elles sont sorties (GornSoup, 2026-12-15).
  // Largeur utile : toute la fenêtre sur téléphone, 900 au plus sur PC.
  const contenu = Math.min(largeurEcran - 24, 900);
  const telephone = largeurEcran < 640;
  const ecart = telephone ? 6 : 14;
  const parLigne = Math.max(1, ...lot.boosters.map((b) => b.length));
  const parLargeur = Math.floor((contenu - (parLigne - 1) * ecart - 1) / parLigne);
  // PC : titre, chiffres et boutons (~240), puis une ligne par booster avec son intitulé et les écarts (~50).
  const parHauteur = Math.floor((hauteurEcran - 240) / lot.boosters.length - 50) / FORMAT_CARTE;
  const largeur = Math.floor(Math.min(160, parLargeur, telephone ? parLargeur : Math.max(70, parHauteur)));

  return (
    <View style={styles.recap}>
      <ScrollView contentContainerStyle={styles.recapContenu} showsVerticalScrollIndicator={false}>
        <Text style={styles.titre}>{lot.boosters.length} boosters ouverts</Text>
        {lot.godPacks > 0 ? (
          <Text style={styles.godPack}>
            ✦ {lot.godPacks > 1 ? `${lot.godPacks} GOD PACKS` : 'GOD PACK'} ✦
          </Text>
        ) : null}
        <View style={styles.chiffres}>
          {parRarete.map((r) => (
            <View key={r.rarete} style={styles.puce}>
              <Gemme rarete={r.rarete} taille={10} />
              <Text style={[styles.puceTexte, styleRarete(r.rarete).or && styles.or]}>
                {r.nombre} {r.rarete}
              </Text>
            </View>
          ))}
          {nouvelles > 0 ? (
            <View style={[styles.puce, styles.puceNouvelles]}>
              <Text style={[styles.puceTexte, styles.or]}>
                {nouvelles} nouvelle{nouvelles > 1 ? 's' : ''}
              </Text>
            </View>
          ) : null}
        </View>

        {lot.boosters.map((cartes, b) => (
          <View key={b} style={styles.booster}>
            <Text style={styles.section}>Booster {b + 1}</Text>
            <View style={[styles.ligne, { gap: ecart }]}>
              {cartes.map((c, i) => (
                <CarteDuLot
                  key={i}
                  groupe={{ ...c, nombre: 1 }}
                  largeur={largeur}
                  rare={arriveCachee(c.rarete, raretes)}
                  indice={b * cartes.length + i}
                  petite={telephone}
                />
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={styles.boutons}>
        {encore ? <Bouton titre={`Ouvrir encore ${lot.boosters.length}`} onPress={onEncore} /> : null}
        <Bouton titre="Terminer" variante={encore ? 'discret' : 'or'} onPress={onFermer} />
      </View>
    </View>
  );
}

function CarteDuLot({
  groupe,
  largeur,
  rare,
  indice,
  petite = false,
}: {
  groupe: CarteRegroupee;
  largeur: number;
  rare: boolean;
  indice: number;
  // Petites cartes (téléphone) : pastille « Nouvelle » réduite à un point.
  petite?: boolean;
}) {
  const enGrand = useCarteEnGrand();
  const infos = infosCarte(groupe.carte.id);
  // Les cartes arrivent l'une après l'autre dans l'ordre d'obtention ; les rares ont une lueur de leur rareté.
  const [apparition] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(apparition, {
      toValue: 1,
      duration: 380,
      delay: 80 + indice * 45,
      easing: Easing.out(Easing.back(1.4)),
      useNativeDriver: NATIF,
    });
    animation.start();
    return () => animation.stop();
  }, [apparition, indice]);
  if (!infos) return null;
  const lueur = gemme(groupe.rarete).lueur;
  return (
    <Animated.View
      style={{
        opacity: apparition.interpolate({ inputRange: [0, 0.5], outputRange: [0, 1], extrapolate: 'clamp' }),
        transform: [{ scale: apparition.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
      }}
    >
      <Pressable
        onPress={() =>
          enGrand?.montrer({
            carte: infos,
            rarete: groupe.rarete,
            legende: groupe.nombre > 1 ? `${groupe.rarete} · ×${groupe.nombre}` : groupe.rarete,
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`${infos.nom}, ${groupe.rarete}`}
        style={rare ? [styles.halo, { boxShadow: petite ? `0px 0px 10px 2px ${lueur}CC` : `0px 0px 22px 4px ${lueur}AA` }] : null}
      >
        <CarteVisuelle carte={infos} rarete={groupe.rarete} largeur={largeur} />
      </Pressable>
      {groupe.nouvelle ? (
        <View style={[styles.nouvelle, petite && styles.nouvellePetite]} pointerEvents="none">
          <Text style={[styles.nouvelleTexte, petite && styles.nouvelleTextePetite]}>NOUVELLE</Text>
        </View>
      ) : null}
      {groupe.nombre > 1 ? (
        <View style={styles.nombre} pointerEvents="none">
          <Text style={styles.nombreTexte}>×{groupe.nombre}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  recap: {
    flex: 1,
  },
  recapContenu: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 14,
  },
  titre: {
    color: couleurs.texte,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },
  godPack: {
    color: couleurs.orClair,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 3,
    textShadowColor: 'rgba(216,169,59,0.8)',
    textShadowRadius: 10,
  },
  chiffres: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    maxWidth: 720,
  },
  puce: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  puceNouvelles: {
    borderColor: couleurs.or,
  },
  puceTexte: {
    color: couleurs.texte,
    fontSize: 12,
    fontWeight: '700',
  },
  or: {
    color: couleurs.orClair,
  },
  section: {
    color: couleurs.texteDoux,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginTop: 6,
  },
  booster: {
    alignItems: 'center',
    gap: 8,
  },
  // Les 5 cartes d'un booster, sur une ligne.
  ligne: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingTop: 6,
  },
  halo: {
    borderRadius: 10,
  },
  nouvelle: {
    position: 'absolute',
    top: -8,
    alignSelf: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: couleurs.orClair,
    borderWidth: 1.5,
    borderColor: couleurs.orFonce,
  },
  nouvellePetite: {
    top: -6,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 1,
  },
  nouvelleTextePetite: {
    fontSize: 6,
    letterSpacing: 0.3,
  },
  nouvelleTexte: {
    color: couleurs.encre,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },
  nombre: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    minWidth: 24,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: couleurs.violetFonce,
    borderWidth: 1,
    borderColor: couleurs.orClair,
  },
  nombreTexte: {
    color: couleurs.orClair,
    fontSize: 11,
    fontWeight: '900',
  },
  boutons: {
    alignSelf: 'stretch',
    maxWidth: 360,
    width: '100%',
    marginHorizontal: 'auto',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
});
