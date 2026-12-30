import { useBoosters } from "../boosters/BoostersProvider";
import { useCollection } from "../collection/CollectionProvider";
import { useDecks } from "../decks/DecksProvider";
import { useDefi } from "../defi/DefiProvider";
import { compterVersions } from "../collection/collection";
import { donnees, idsDesCartesComptees, raretesDeCarte } from "../donnees";
import { useHistorique } from "../historique/HistoriqueProvider";
import { statistiques } from "../profil/profil";
import { estActive, estTerminee } from "../quetes/progression";
import { useQuetes } from "../quetes/QuetesProvider";
import { useSucces } from "../succes/SuccesProvider";
import { useWindowDimensions } from "react-native";

import { RangeePastilles } from "./accueil/PastillesStats";
import { useMaintenant } from '../boosters/useJourLocal';

function useCartes() {
  const { collection } = useCollection();
  const ids = idsDesCartesComptees();
  // « Cartes » compte les versions (carte × rareté), comme le compteur de la Collection.
  const { possedees, total } = compterVersions(collection, ids, raretesDeCarte);
  return {
    ...statistiques(collection, [], ids),
    versionsPossedees: possedees,
    versionsTotal: total,
  };
}

// Chiffres de la page principale, en pastilles (plus petites sur téléphone) à la manière d'Hémicycle : petit logo
// en couleur, chiffre et intitulé.
export function StatsPrincipales() {
  const { succes: listeSucces } = donnees();
  const { disponibles, illimite, pieces } = useBoosters();
  const { quetes, suivi } = useQuetes();
  const { etat: succes } = useSucces();
  const { versionsPossedees, versionsTotal, exemplaires } = useCartes();
  const maintenant = useMaintenant();
  const actives = quetes.filter((q) => estActive(q, maintenant));
  const terminees = actives.filter((q) =>
    estTerminee(suivi, q, maintenant),
  ).length;

  const { width } = useWindowDimensions();
  const petites = width < 640;
  // Sur PC, les 6 pastilles tiennent sur une ligne en dépassant un peu de la colonne (860 px) si
  // la fenêtre a de la place de chaque côté.
  const debord = petites ? 0 : Math.max(0, Math.min(70, (width - 860) / 2 - 8));
  return (
    <RangeePastilles
      petites={petites}
      debord={debord}
      chiffres={[
        // Sur téléphone, le nombre de boosters est déjà dans l'étiquette dorée sous le sachet.
        ...(petites
          ? []
          : [
              {
                icone: "booster" as const,
                valeur: illimite ? "∞" : disponibles,
                titre: "Boosters",
                or: true,
              },
              { icone: "tokens" as const, valeur: pieces.toLocaleString("fr-FR"), titre: "Tokens" },
            ]),
        {
          icone: "cartes",
          valeur: versionsPossedees,
          total: versionsTotal,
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
          valeur: succes.debloques.filter((d) => listeSucces.some((s) => s.id === d.id)).length,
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
  const { pieces } = useBoosters();
  const { versionsPossedees, versionsTotal, exemplaires } = useCartes();
  return (
    <RangeePastilles
      aGauche
      chiffres={[
        { icone: "tokens", valeur: pieces.toLocaleString("fr-FR"), titre: "Tokens", or: true },
        {
          icone: "cartes",
          valeur: versionsPossedees,
          total: versionsTotal,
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
