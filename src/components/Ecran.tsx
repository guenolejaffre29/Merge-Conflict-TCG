import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

type Props = {
  titre: string;
  children?: ReactNode;
};

// Écran provisoire commun aux onglets, en attendant leur vraie interface.
export function Ecran({ titre, children }: Props) {
  return (
    <View style={styles.conteneur}>
      <Text style={styles.titre}>{titre}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  conteneur: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    backgroundColor: '#fff',
  },
  titre: {
    fontSize: 24,
    fontWeight: 'bold',
  },
});
