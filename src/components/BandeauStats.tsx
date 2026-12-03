import { useBoosters } from "../boosters/BoostersProvider";
import { useCollection } from "../collection/CollectionProvider";
import { useDecks } from "../decks/DecksProvider";
import { useDefi } from "../defi/DefiProvider";
import { donnees } from "../donnees";
import { useHistorique } from "../historique/HistoriqueProvider";
import { statistiques } from "../profil/profil";
import { estActive, estTerminee } from "../quetes/progression";
import { useQuetes } from "../quetes/QuetesProvider";
import { useSucces } from "../succes/SuccesProvider";
import { RangeePastilles } from "./accueil/PastillesStats";

function useCartes() {
  const { personnages, sorts } = donnees();
  const { collection } = useCollection();
  return statistiques(
    collection,
    [],
    [...personnages, ...sorts].map((c) => c.id),
  );
}

// Chiffres de la page principale (PC), en pastilles à la manière d'Hémicycle : petit logo
// en couleur, chiffre et intitulé.
export function StatsPrincipales() {
  const { quetes, succes: listeSucces } = donnees();
  const { disponibles, illimite } = useBoosters();
  const { suivi } = useQuetes();
  const { etat: succes } = useSucces();
  const { cartesDifferentes, cartesExistantes, exemplaires } = useCartes();
  const maintenant = new Date();
  const actives = quetes.filter((q) => estActive(q, maintenant));
  const terminees = actives.filter((q) =>
    estTerminee(suivi, q, maintenant),
  ).length;

  return (
    <RangeePastilles
      chiffres={[
        {
          icone: "booster",
          valeur: illimite ? "∞" : disponibles,
          titre: "Boosters",
          or: true,
        },
        {
          icone: "cartes",
          valeur: cartesDifferentes,
          total: cartesExistantes,
          titre: "Cartes",
        },
        { icone: "exemplaires", valeur: exemplaires, titre: "Exemplaires" },
        {
          icone: "quetes",
          valeur: terminees,
          total: actives.length,
          titre: "Quêtes faites",
        },
        {
          icone: "succes",
          valeur: succes.debloques.length,
          total: listeSucces.length,
          titre: "Succès",
        },
      ]}
    />
  );
}

// Chiffres du joueur dans l'onglet Compte, dans les mêmes pastilles que l'accueil :
// collection, combats, défi du jour, decks.
export function StatsDuJoueur() {
  const { historique } = useHistorique();
  const { serie: serieDefi, gagnes: defisGagnes } = useDefi();
  const { decks } = useDecks();
  const { cartesDifferentes, cartesExistantes, exemplaires } = useCartes();
  return (
    <RangeePastilles
      aGauche
      chiffres={[
        {
          icone: "cartes",
          valeur: cartesDifferentes,
          total: cartesExistantes,
          titre: "Cartes",
        },
        { icone: "exemplaires", valeur: exemplaires, titre: "Exemplaires" },
        {
          icone: "parties",
          valeur: historique.victoires + historique.defaites + historique.aDeux,
          titre: "Parties",
        },
        {
          icone: "victoires",
          valeur: historique.victoires,
          titre: "Victoires",
          or: true,
        },
        {
          icone: "record",
          valeur: historique.meilleureSerie,
          titre: "Record de série",
        },
        { icone: "defis", valeur: defisGagnes, titre: "Défis gagnés" },
        { icone: "serie", valeur: serieDefi, titre: "Série du défi" },
        { icone: "decks", valeur: decks.length, titre: "Decks" },
      ]}
    />
  );
}
