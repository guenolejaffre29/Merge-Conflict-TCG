import { useAmis } from '../amis/AmisProvider';
import { useCollection } from '../collection/CollectionProvider';
import { useDefi } from '../defi/DefiProvider';
import { donnees, estSecrete, idsDesCartesComptees, raretesDeCarte } from '../donnees';
import { useHistorique } from '../historique/HistoriqueProvider';
import { statistiques, vitrineVisible } from '../profil/profil';
import { useProfil } from '../profil/ProfilProvider';
import { estActive, estTerminee } from '../quetes/progression';
import { useQuetes } from '../quetes/QuetesProvider';
import { mesureDeCollection, StatistiquesSucces } from './succes';
import { useSucces } from './SuccesProvider';
import { useMaintenant } from '../boosters/useJourLocal';

// Chiffres du joueur pour les succès, tirés de la collection, des combats, du défi, des amis,
// des quêtes, de la vitrine et des compteurs gardés avec les succès.
// `pret` est faux tant qu'une de ces sauvegardes n'est pas relue.
export function useStatistiquesSucces(): { stats: StatistiquesSucces; pret: boolean } {
  const d = donnees();
  const { personnages, boosters } = d;
  const { collection, aJour: collectionAJour } = useCollection();
  const { historique, charge: historiqueCharge } = useHistorique();
  const { meilleureSerie, gagnes, charge: defiCharge } = useDefi();
  const { amis } = useAmis();
  const { etat } = useSucces();
  const { quetes, suivi, charge: quetesChargees } = useQuetes();
  const { profil } = useProfil();
  const ids = idsDesCartesComptees(d);
  const { cartesDifferentes, cartesExistantes } = statistiques(collection, [], ids);
  const idsPersonnages = new Set(personnages.map((p) => p.id));
  const cartesDuJeu = ids.map((id) => ({
    id,
    genre: idsPersonnages.has(id) ? ('personnage' as const) : ('sort' as const),
  }));
  const maintenant = useMaintenant();
  const quetesDuJour = quetes.filter((q) => q.periode === 'jour' && estActive(q, maintenant));
  return {
    pret: collectionAJour && historiqueCharge && defiCharge && quetesChargees,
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
      collection: mesureDeCollection(
        collection,
        cartesDuJeu,
        (id) => raretesDeCarte(id, d),
        boosters.raretes.map((r) => r.nom),
      ),
      compteurs: etat.compteurs,
      quetesDuJourFaites: quetesDuJour.length > 0 && quetesDuJour.every((q) => estTerminee(suivi, q, maintenant)),
      vitrine: vitrineVisible(profil, collection).length,
    },
  };
}
