import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useBoosters } from '../boosters/BoostersProvider';
import { useCollection } from '../collection/CollectionProvider';
import { useDecks } from '../decks/DecksProvider';
import { useDefi } from '../defi/DefiProvider';
import { donnees } from '../donnees';
import { useHistorique } from '../historique/HistoriqueProvider';
import { useNotifications } from '../notifications/NotificationsProvider';
import { statistiques } from '../profil/profil';
import { estActive, estTerminee } from '../quetes/progression';
import { useQuetes } from '../quetes/QuetesProvider';
import { useSucces } from '../succes/SuccesProvider';
import { couleurs, polices } from '../theme/theme';
import { Panneau, Surtitre, Texte, TuileStat } from './ui';

// En-tête de la page principale, à la manière d'Hémicycle : le jeu en une phrase
// et les chiffres du joueur (boosters, collection, quêtes, succès, combats).
export function BandeauStats() {
  const { personnages, sorts, quetes, succes: listeSucces } = donnees();
  const { collection } = useCollection();
  const { disponibles, illimite } = useBoosters();
  const { suivi } = useQuetes();
  const { etat: succes } = useSucces();
  const { historique } = useHistorique();
  const { serie: serieDefi, gagnes: defisGagnes } = useDefi();
  const { width } = useWindowDimensions();
  const { decks } = useDecks();
  const { cartesNouvelles } = useNotifications();

  const maintenant = new Date();
  const ids = [...personnages, ...sorts].map((c) => c.id);
  const { cartesDifferentes, cartesExistantes, exemplaires } = statistiques(collection, [], ids);
  const actives = quetes.filter((q) => estActive(q, maintenant));
  const terminees = actives.filter((q) => estTerminee(suivi, q, maintenant)).length;

  const tuiles: { valeur: string | number; titre: string; or?: boolean }[] = [
    { valeur: illimite ? '∞' : disponibles, titre: 'Boosters', or: true },
    { valeur: `${cartesDifferentes}/${cartesExistantes}`, titre: 'Cartes' },
    { valeur: exemplaires, titre: 'Exemplaires' },
    { valeur: cartesNouvelles.length, titre: 'Nouvelles', or: cartesNouvelles.length > 0 },
    { valeur: `${terminees}/${actives.length}`, titre: 'Quêtes faites' },
    { valeur: `${succes.debloques.length}/${listeSucces.length}`, titre: 'Succès' },
    { valeur: historique.victoires + historique.defaites + historique.aDeux, titre: 'Parties' },
    { valeur: historique.victoires, titre: 'Victoires' },
    { valeur: historique.meilleureSerie, titre: 'Record de série' },
    { valeur: defisGagnes, titre: 'Défis gagnés' },
    { valeur: serieDefi, titre: 'Série du défi' },
    { valeur: decks.length, titre: 'Decks' },
  ];

  return (
    <Panneau style={styles.bandeau}>
      <Surtitre>Le jeu de cartes de l’IUT info</Surtitre>
      <Text style={styles.titre}>
        Merge <Text style={styles.titreOr}>Conflict</Text>
      </Text>
      <Texte doux style={styles.phrase}>
        Ouvre des boosters, complète ta collection et pars en partiel.
      </Texte>
      <View style={styles.tuiles}>
        {tuiles.map((t) => (
          <TuileStat
            key={t.titre}
            valeur={t.valeur}
            titre={t.titre}
            or={t.or}
            // 12 tuiles : 4 par ligne sur téléphone, 6 sur grand écran.
            style={[styles.tuile, { flexBasis: width > 640 ? '14%' : '22%' }]}
          />
        ))}
      </View>
    </Panneau>
  );
}

const styles = StyleSheet.create({
  bandeau: {
    gap: 6,
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 30,
    fontWeight: '700',
  },
  titreOr: {
    color: couleurs.orClair,
    fontStyle: 'italic',
  },
  phrase: {
    fontSize: 14,
  },
  tuiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  tuile: {
    minWidth: 0,
  },
});
