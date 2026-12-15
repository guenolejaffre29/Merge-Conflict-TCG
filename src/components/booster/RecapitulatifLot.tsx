import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { arriveCachee } from '../../boosters/ouverture';
import { CarteRegroupee, compterParRarete, regrouperCartes } from '../../boosters/plusieurs';
import { couleurs, gemme, styleRarete } from '../../theme/theme';
import { ParPaquets } from '../affichageProgressif';
import { CarteVisuelle } from '../carte/CarteVisuelle';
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
  encore,
  onEncore,
  onFermer,
}: {
  lot: { boosters: CarteOuverte[][]; godPacks: number };
  raretes: string[];
  largeurEcran: number;
  encore: boolean;
  onEncore: () => void;
  onFermer: () => void;
}) {
  const toutes = lot.boosters.flat();
  const groupes = regrouperCartes(toutes, raretes);
  const rares = groupes.filter((g) => arriveCachee(g.rarete, raretes));
  const autres = groupes.filter((g) => !arriveCachee(g.rarete, raretes));
  const parRarete = compterParRarete(toutes, raretes);
  const nouvelles = new Set(toutes.filter((c) => c.nouvelle).map((c) => `${c.carte.id}|${c.rarete}`)).size;

  // Largeur utile : toute la fenêtre sur téléphone, 960 au plus sur PC.
  const contenu = Math.min(largeurEcran - 32, 960);
  const telephone = largeurEcran < 640;
  const ecart = telephone ? 8 : 14;
  const parLigneRares = telephone ? 3 : Math.min(5, Math.max(3, rares.length));
  const largeurRare = Math.min(180, Math.floor((contenu - (parLigneRares - 1) * ecart - 1) / parLigneRares));
  const parLigneAutres = telephone ? 4 : contenu > 760 ? 8 : 6;
  const largeurAutre = Math.min(120, Math.floor((contenu - (parLigneAutres - 1) * ecart - 1) / parLigneAutres));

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

        {rares.length > 0 ? (
          <>
            <Text style={styles.section}>Les plus rares</Text>
            <View style={[styles.grille, { gap: ecart, maxWidth: contenu }]}>
              {rares.map((g, i) => (
                <CarteDuLot key={`${g.carte.id}|${g.rarete}`} groupe={g} largeur={largeurRare} rare indice={i} />
              ))}
            </View>
          </>
        ) : null}

        <Text style={styles.section}>{rares.length > 0 ? 'Les autres cartes' : 'Cartes obtenues'}</Text>
        <View style={[styles.grille, { gap: ecart, maxWidth: contenu }]}>
          <ParPaquets
            elements={autres}
            cle="lot"
            rendu={(g) => (
              <CarteDuLot key={`${g.carte.id}|${g.rarete}`} groupe={g} largeur={largeurAutre} rare={false} indice={0} />
            )}
          />
        </View>
      </ScrollView>
      <View style={styles.boutons}>
        {encore ? <Bouton titre={`Ouvrir encore ${lot.boosters.length}`} onPress={onEncore} /> : null}
        <Bouton titre="Terminer" variante={encore ? 'discret' : 'or'} onPress={onFermer} />
      </View>
    </View>
  );
}

function CarteDuLot({ groupe, largeur, rare, indice }: { groupe: CarteRegroupee; largeur: number; rare: boolean; indice: number }) {
  const enGrand = useCarteEnGrand();
  const infos = infosCarte(groupe.carte.id);
  // Les cartes rares arrivent l'une après l'autre, avec une lueur de leur rareté.
  const [apparition] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(apparition, {
      toValue: 1,
      duration: 380,
      delay: rare ? 120 + indice * 140 : 0,
      easing: Easing.out(Easing.back(1.4)),
      useNativeDriver: NATIF,
    });
    animation.start();
    return () => animation.stop();
  }, [apparition, rare, indice]);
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
        style={rare ? [styles.halo, { boxShadow: `0px 0px 22px 4px ${lueur}AA` }] : null}
      >
        <CarteVisuelle carte={infos} rarete={groupe.rarete} largeur={largeur} />
      </Pressable>
      {groupe.nouvelle ? (
        <View style={styles.nouvelle} pointerEvents="none">
          <Text style={styles.nouvelleTexte}>NOUVELLE</Text>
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
  grille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    width: '100%',
    paddingTop: 8,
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
