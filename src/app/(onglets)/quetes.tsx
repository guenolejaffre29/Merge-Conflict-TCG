import { StyleSheet, Text, View } from 'react-native';

import {
  BarreProgression,
  Bouton,
  EcranDefilant,
  Panneau,
  Pastille,
  SousTitre,
  Texte,
  Titre,
} from '../../components/ui';
import { donnees, PeriodeQuete, Quete } from '../../donnees';
import { estActive, estTerminee, suiviActuel } from '../../quetes/progression';
import { useQuetes } from '../../quetes/QuetesProvider';
import { couleurs } from '../../theme/theme';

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
      titre: TITRES[periode],
      quetes: quetes.filter((q) => q.periode === periode && estActive(q, maintenant)),
    }))
    .filter((section) => section.quetes.length > 0);

  return (
    <EcranDefilant>
      <Titre>Quêtes</Titre>
      {sections.map((section) => (
        <View key={section.titre} style={styles.section}>
          <SousTitre>{section.titre}</SousTitre>
          {section.quetes.map((quete) => {
            const { progression, recompenseRecue } = suiviActuel(suivi, quete, maintenant);
            const terminee = estTerminee(suivi, quete, maintenant);
            const recompense = `${quete.recompense.boosters} booster${quete.recompense.boosters > 1 ? 's' : ''}`;
            return (
              <Panneau key={quete.id} or={terminee && !recompenseRecue}>
                <View style={styles.ligne}>
                  <Text style={styles.nom}>{quete.nom}</Text>
                  <Pastille or>{`+ ${recompense}`}</Pastille>
                </View>
                <Texte doux>
                  {OBJECTIFS[quete.objectif.type]}
                  {quete.periode === 'evenement' ? ` · jusqu'au ${quete.fin}` : ''}
                </Texte>
                <View style={styles.ligne}>
                  <View style={styles.barre}>
                    <BarreProgression valeur={progression} max={quete.objectif.nombre} />
                  </View>
                  <Text style={styles.compte}>
                    {progression}/{quete.objectif.nombre}
                  </Text>
                </View>
                {recompenseRecue ? (
                  <Texte style={styles.recue}>Récompense reçue ✓</Texte>
                ) : terminee ? (
                  <Bouton titre="Récupérer" onPress={() => reclamer(quete.id)} desactive={!charge} />
                ) : null}
              </Panneau>
            );
          })}
        </View>
      ))}
    </EcranDefilant>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nom: {
    flex: 1,
    color: couleurs.texte,
    fontSize: 16,
    fontWeight: '800',
  },
  barre: {
    flex: 1,
  },
  compte: {
    color: couleurs.orClair,
    fontWeight: '800',
    minWidth: 44,
    textAlign: 'right',
  },
  recue: {
    color: couleurs.vert,
    fontWeight: '700',
  },
});
