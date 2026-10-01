import { useAmis } from '../amis/AmisProvider';
import { useCollection } from '../collection/CollectionProvider';
import { useDefi } from '../defi/DefiProvider';
import { donnees, estSecrete } from '../donnees';
import { useHistorique } from '../historique/HistoriqueProvider';
import { statistiques } from '../profil/profil';
import { StatistiquesSucces } from './succes';

// Chiffres du joueur pour les succès, tirés de la collection, des combats, du défi et des amis.
// `pret` est faux tant qu'une de ces sauvegardes n'est pas relue.
export function useStatistiquesSucces(): { stats: StatistiquesSucces; pret: boolean } {
  const { personnages, sorts } = donnees();
  const { collection, aJour: collectionAJour } = useCollection();
  const { historique, charge: historiqueCharge } = useHistorique();
  const { meilleureSerie, gagnes, charge: defiCharge } = useDefi();
  const { amis } = useAmis();
  const { cartesDifferentes, cartesExistantes } = statistiques(
    collection,
    [],
    [...personnages, ...sorts].map((c) => c.id),
  );
  return {
    pret: collectionAJour && historiqueCharge && defiCharge,
    stats: {
      parties: historique.victoires + historique.defaites + historique.aDeux,
      victoires: historique.victoires,
      defaites: historique.defaites,
      victoiresParfaites: historique.victoiresParfaites,
      meilleureSerie: historique.meilleureSerie,
      victoireLaPlusRapide: historique.victoireLaPlusRapide,
      partiesADeux: historique.aDeux,
      meilleureSerieDefi: meilleureSerie,
      defisGagnes: gagnes,
      cartesDifferentes,
      cartesExistantes,
      cartesSecretes: personnages.filter((p) => estSecrete(p) && Object.values(collection[p.id] ?? {}).some((n) => n > 0))
        .length,
      amis: amis.length,
    },
  };
}
