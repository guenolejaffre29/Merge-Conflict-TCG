import { StyleSheet, useWindowDimensions, View } from 'react-native';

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
import { TuileStat } from './ui';

type Tuile = { valeur: string | number; titre: string; icone?: string; or?: boolean };

function useCartes() {
  const { personnages, sorts } = donnees();
  const { collection } = useCollection();
  return statistiques(
    collection,
    [],
    [...personnages, ...sorts].map((c) => c.id),
  );
}

// Chiffres de la page principale, à la manière d'Hémicycle : boosters, collection, quêtes, succès.
export function StatsPrincipales() {
  const { quetes, succes: listeSucces } = donnees();
  const { disponibles, illimite } = useBoosters();
  const { suivi } = useQuetes();
  const { etat: succes } = useSucces();
  const { cartesNouvelles } = useNotifications();
  const { cartesDifferentes, cartesExistantes, exemplaires } = useCartes();
  const maintenant = new Date();
  const actives = quetes.filter((q) => estActive(q, maintenant));
  const terminees = actives.filter((q) => estTerminee(suivi, q, maintenant)).length;

  return (
    <Tuiles
      tuiles={[
        { valeur: illimite ? '∞' : disponibles, titre: 'Boosters', icone: '✦', or: true },
        { valeur: `${cartesDifferentes}/${cartesExistantes}`, titre: 'Cartes', icone: '▦' },
        { valeur: exemplaires, titre: 'Exemplaires', icone: '❏' },
        { valeur: cartesNouvelles.length, titre: 'Nouvelles', icone: '✷', or: cartesNouvelles.length > 0 },
        { valeur: `${terminees}/${actives.length}`, titre: 'Quêtes faites', icone: '★' },
        { valeur: `${succes.debloques.length}/${listeSucces.length}`, titre: 'Succès', icone: '♛' },
      ]}
    />
  );
}

// Chiffres du joueur dans l'onglet Compte : collection, combats, défi du jour, decks.
export function StatsDuJoueur() {
  const { historique } = useHistorique();
  const { serie: serieDefi, gagnes: defisGagnes } = useDefi();
  const { decks } = useDecks();
  const { cartesDifferentes, cartesExistantes, exemplaires } = useCartes();
  return (
    <Tuiles
      tuiles={[
        { valeur: `${cartesDifferentes}/${cartesExistantes}`, titre: 'Cartes' },
        { valeur: exemplaires, titre: 'Exemplaires' },
        { valeur: historique.victoires + historique.defaites + historique.aDeux, titre: 'Parties' },
        { valeur: historique.victoires, titre: 'Victoires', or: true },
        { valeur: historique.meilleureSerie, titre: 'Record de série' },
        { valeur: defisGagnes, titre: 'Défis gagnés' },
        { valeur: serieDefi, titre: 'Série du défi' },
        { valeur: decks.length, titre: 'Decks' },
      ]}
    />
  );
}

// 6 tuiles : 3 par ligne sur téléphone, 6 sur grand écran ; 8 tuiles : 4 par ligne.
function Tuiles({ tuiles }: { tuiles: Tuile[] }) {
  const { width } = useWindowDimensions();
  const parLigne = width > 640 ? Math.min(tuiles.length, 8) : tuiles.length % 4 === 0 ? 4 : 3;
  return (
    <View style={styles.tuiles}>
      {tuiles.map((t) => (
        <TuileStat
          key={t.titre}
          valeur={t.valeur}
          titre={t.titre}
          icone={t.icone}
          or={t.or}
          style={[styles.tuile, { flexBasis: `${Math.floor(100 / parLigne) - 3}%` }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tuiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tuile: {
    minWidth: 0,
  },
});
