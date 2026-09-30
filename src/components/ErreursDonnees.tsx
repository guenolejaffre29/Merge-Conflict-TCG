import { ScrollView, StyleSheet, Text } from 'react-native';

type Props = {
  erreurs: string[];
};

// Affiché à la place de l'appli quand un fichier de data/ est invalide.
export function ErreursDonnees({ erreurs }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.conteneur}>
      <Text style={styles.titre}>Les données du jeu contiennent des erreurs</Text>
      <Text>Corrige les fichiers de data/ indiqués ci-dessous, puis recharge l’appli.</Text>
      {erreurs.map((erreur) => (
        <Text key={erreur} style={styles.erreur}>
          • {erreur}
        </Text>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    gap: 8,
    padding: 16,
    paddingTop: 48,
    backgroundColor: '#fff',
  },
  titre: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  erreur: {
    color: '#b00020',
  },
});
