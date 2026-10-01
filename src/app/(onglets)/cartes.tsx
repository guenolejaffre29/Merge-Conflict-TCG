import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { nombreExemplaires } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { CarteInclinable } from '../../components/carte/CarteInclinable';
import { CarteVisuelle, FORMAT_CARTE } from '../../components/carte/CarteVisuelle';
import { infosCarte } from '../../components/carte/infosCarte';
import { Bouton, EcranDefilant, Texte, Titre } from '../../components/ui';
import { donnees, estSecrete, RARETES_SECRETES, raretesDeCarte } from '../../donnees';
import { couleurs, estRareteOr } from '../../theme/theme';

type Filtre = 'tout' | 'profs' | 'sorts' | 'secretes';

const FILTRES: { id: Filtre; titre: string }[] = [
  { id: 'tout', titre: 'Tout' },
  { id: 'profs', titre: 'Profs' },
  { id: 'sorts', titre: 'Sorts' },
  { id: 'secretes', titre: 'Secrètes' },
];

// Catalogue : toutes les cartes du jeu, dans la rareté choisie, qu'on les possède ou non.
export default function Cartes() {
  const { personnages, sorts, boosters } = donnees();
  const { collection } = useCollection();
  const { width, height } = useWindowDimensions();
  const [filtre, setFiltre] = useState<Filtre>('tout');
  const [rarete, setRarete] = useState('Commune');
  const [ouverte, setOuverte] = useState<string | null>(null);

  // Chaque carte n'existe que dans certaines raretés : on montre celles de la rareté choisie.
  // Le filtre « Secrètes » montre les cartes secrètes, chacune dans sa rareté.
  const raretes = boosters.raretes.map((r) => r.nom).filter((r) => !RARETES_SECRETES.includes(r));
  // Une carte secrète n'apparaît qu'une fois obtenue.
  const visible = (p: (typeof personnages)[number]) => !estSecrete(p) || nombreExemplaires(collection, p.id) > 0;
  const ids = [
    ...(filtre === 'sorts'
      ? []
      : personnages.filter(visible).filter((p) => (filtre === 'secretes' ? estSecrete(p) : true))),
    ...(filtre === 'profs' || filtre === 'secretes' ? [] : sorts),
  ]
    .map((c) => c.id)
    .filter((id) => filtre === 'secretes' || raretesDeCarte(id).includes(rarete));

  const rareteDe = (id: string) => (filtre === 'secretes' ? (raretesDeCarte(id).at(-1) ?? rarete) : rarete);

  const largeurUtile = Math.min(width, 900) - 32;
  const parLigne = largeurUtile > 700 ? 4 : largeurUtile > 360 ? 2 : 1;
  const largeurCarte = (largeurUtile - (parLigne - 1) * 12) / parLigne;
  const largeurZoom = Math.min(360, width - 48, (height - 140) / FORMAT_CARTE);
  const infosOuverte = ouverte ? infosCarte(ouverte) : null;

  return (
    <EcranDefilant>
      <View style={styles.entete}>
        <Titre>Cartes</Titre>
        <Bouton titre="‹ Collection" variante="discret" onPress={() => router.push('/collection')} />
      </View>
      <Texte doux>
        Les cartes du jeu. Chaque prof n’existe que dans certaines raretés : les Alternatives ont leurs propres
        profs, et les cartes secrètes n’apparaissent ici qu’une fois obtenues.
      </Texte>

      <View style={styles.puces}>
        {FILTRES.map((f) => (
          <Puce key={f.id} titre={f.titre} active={filtre === f.id} onPress={() => setFiltre(f.id)} />
        ))}
      </View>
      {filtre !== 'secretes' ? (
        <View style={styles.puces}>
          {raretes.map((r) => (
            <Puce key={r} titre={r} or={estRareteOr(r)} active={rarete === r} onPress={() => setRarete(r)} />
          ))}
        </View>
      ) : null}

      {ids.length === 0 ? (
        <Texte doux>
          {filtre === 'secretes' ? 'Aucune carte secrète obtenue pour l’instant.' : 'Aucune carte dans cette rareté.'}
        </Texte>
      ) : null}
      <View style={styles.grille}>
        {ids.map((id) => {
          const infos = infosCarte(id);
          if (!infos) return null;
          const possedee = nombreExemplaires(collection, id) > 0;
          return (
            <Pressable key={id} onPress={() => setOuverte(id)} accessibilityLabel={`Agrandir ${infos.nom}`}>
              <CarteInclinable rarete={rareteDe(id)} largeur={largeurCarte}>
                <CarteVisuelle carte={infos} rarete={rareteDe(id)} largeur={largeurCarte} />
              </CarteInclinable>
              {possedee ? (
                <View style={styles.possedee}>
                  <Text style={styles.possedeeTexte}>✓</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <Modal visible={ouverte !== null} transparent animationType="fade" onRequestClose={() => setOuverte(null)}>
        <Pressable style={styles.voile} onPress={() => setOuverte(null)} accessibilityLabel="Fermer">
          {ouverte && infosOuverte ? (
            <View style={styles.zoom}>
              {/* La carte garde le toucher pour elle : la toucher l'incline sans fermer le zoom. */}
              <View onStartShouldSetResponder={() => true}>
                <CarteInclinable rarete={rareteDe(ouverte)} largeur={largeurZoom} angle={18}>
                  <CarteVisuelle carte={infosOuverte} rarete={rareteDe(ouverte)} largeur={largeurZoom} />
                </CarteInclinable>
              </View>
              <Bouton titre="Fermer" variante="discret" onPress={() => setOuverte(null)} />
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </EcranDefilant>
  );
}

function Puce({
  titre,
  active,
  or = false,
  onPress,
}: {
  titre: string;
  active: boolean;
  or?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.puce, or && styles.puceOr, active && (or ? styles.puceActiveOr : styles.puceActive)]}
    >
      <Text style={[styles.puceTexte, or && styles.puceTexteOr, active && styles.puceTexteActive]}>{titre}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  puces: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  puce: {
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: couleurs.violet,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: couleurs.panneau,
  },
  puceOr: {
    borderColor: couleurs.orFonce,
  },
  puceActive: {
    backgroundColor: couleurs.violetVif,
    borderColor: couleurs.violetVif,
  },
  puceActiveOr: {
    backgroundColor: couleurs.or,
    borderColor: couleurs.or,
  },
  puceTexte: {
    color: couleurs.texteDoux,
    fontWeight: '800',
    fontSize: 13,
  },
  puceTexteOr: {
    color: couleurs.orClair,
  },
  puceTexteActive: {
    color: '#FFFFFF',
  },
  grille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  possedee: {
    position: 'absolute',
    right: -4,
    top: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: couleurs.vert,
    borderWidth: 2,
    borderColor: couleurs.nuit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  possedeeTexte: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 12,
  },
  voile: {
    flex: 1,
    backgroundColor: 'rgba(10,4,14,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  zoom: {
    alignItems: 'center',
    gap: 12,
  },
});
