import { FlatList, StyleSheet, Text, View } from 'react-native';

import { donnees, estJouable } from '../../donnees';

// Provisoire : liste des personnages avec leur vie et leur attaque, lues dans
// data/cartes/personnages.json. La construction de deck et les parties viendront ensuite.
export default function Combat() {
  const { personnages } = donnees();
  const jouables = personnages.filter(estJouable).length;
  return (
    <FlatList
      style={styles.liste}
      contentContainerStyle={styles.contenu}
      data={personnages}
      keyExtractor={(personnage) => personnage.id}
      ListHeaderComponent={
        <View style={styles.entete}>
          <Text style={styles.titre}>Personnages</Text>
          <Text>
            {jouables} sur {personnages.length} ont une vie et une attaque.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.ligne}>
          <Text style={styles.nom}>{item.nom}</Text>
          <Text>
            Vie {item.vie ?? '?'} · Attaque {item.attaque ?? '?'}
          </Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  liste: {
    backgroundColor: '#fff',
  },
  contenu: {
    padding: 16,
  },
  entete: {
    gap: 4,
    marginBottom: 12,
  },
  titre: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  ligne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  nom: {
    flexShrink: 1,
    fontWeight: '600',
  },
});
