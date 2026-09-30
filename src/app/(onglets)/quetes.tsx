import { Button, SectionList, StyleSheet, Text, View } from 'react-native';

import { donnees, PeriodeQuete, Quete } from '../../donnees';
import { estActive, estTerminee, suiviActuel } from '../../quetes/progression';
import { useQuetes } from '../../quetes/QuetesProvider';

const TITRES: Record<PeriodeQuete, string> = {
  jour: 'Quêtes du jour',
  semaine: 'Quêtes de la semaine',
  mois: 'Quêtes du mois',
  evenement: 'Événements',
  unique: 'Objectifs',
};

const OBJECTIFS: Record<Quete['objectif']['type'], string> = {
  ouvrir_boosters: 'Ouvrir des boosters',
  jouer_combats: 'Jouer des combats',
  gagner_combats: 'Gagner des combats',
  cartes_differentes: 'Posséder des cartes différentes',
};

export default function Quetes() {
  const { quetes } = donnees();
  const { suivi, charge, reclamer } = useQuetes();
  const maintenant = new Date();

  const sections = (Object.keys(TITRES) as PeriodeQuete[])
    .map((periode) => ({
      title: TITRES[periode],
      data: quetes.filter((q) => q.periode === periode && estActive(q, maintenant)),
    }))
    .filter((section) => section.data.length > 0);

  return (
    <SectionList
      style={styles.liste}
      contentContainerStyle={styles.contenu}
      sections={sections}
      keyExtractor={(quete) => quete.id}
      ListHeaderComponent={<Text style={styles.titre}>Quêtes</Text>}
      renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
      renderItem={({ item: quete }) => {
        const { progression, recompenseRecue } = suiviActuel(suivi, quete, maintenant);
        const terminee = estTerminee(suivi, quete, maintenant);
        const recompense = `${quete.recompense.boosters} booster${quete.recompense.boosters > 1 ? 's' : ''}`;
        return (
          <View style={styles.ligne}>
            <View style={styles.texte}>
              <Text style={styles.nom}>{quete.nom}</Text>
              <Text>
                {OBJECTIFS[quete.objectif.type]} : {progression}/{quete.objectif.nombre}
                {quete.periode === 'evenement' ? ` (jusqu'au ${quete.fin})` : ''}
              </Text>
              <Text>Récompense : {recompense}</Text>
            </View>
            {recompenseRecue ? (
              <Text>Reçue ✓</Text>
            ) : (
              <Button title="Récupérer" onPress={() => reclamer(quete.id)} disabled={!charge || !terminee} />
            )}
          </View>
        );
      }}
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
  titre: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  section: {
    fontSize: 18,
    fontWeight: 'bold',
    backgroundColor: '#fff',
    paddingTop: 12,
    paddingBottom: 4,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  texte: {
    flex: 1,
    gap: 2,
  },
  nom: {
    fontWeight: '600',
  },
});
