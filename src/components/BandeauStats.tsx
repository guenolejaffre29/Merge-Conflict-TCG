import { StyleSheet, useWindowDimensions, View } from "react-native";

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
import { TuileStat } from "./ui";

type Tuile = {
  valeur: string | number;
  titre: string;
  icone?: string;
  or?: boolean;
};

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

// Chiffres du joueur dans l'onglet Compte : collection, combats, défi du jour, decks.
export function StatsDuJoueur() {
  const { historique } = useHistorique();
  const { serie: serieDefi, gagnes: defisGagnes } = useDefi();
  const { decks } = useDecks();
  const { cartesDifferentes, cartesExistantes, exemplaires } = useCartes();
  return (
    <Tuiles
      tuiles={[
        {
          valeur: `${cartesDifferentes}/${cartesExistantes}`,
          titre: "Cartes",
          icone: "▦",
        },
        { valeur: exemplaires, titre: "Exemplaires", icone: "❏" },
        {
          valeur: historique.victoires + historique.defaites + historique.aDeux,
          titre: "Parties",
          icone: "⚔",
        },
        {
          valeur: historique.victoires,
          titre: "Victoires",
          icone: "♛",
          or: true,
        },
        {
          valeur: historique.meilleureSerie,
          titre: "Record de série",
          icone: "↗",
        },
        { valeur: defisGagnes, titre: "Défis gagnés", icone: "✦" },
        { valeur: serieDefi, titre: "Série du défi", icone: "☀" },
        { valeur: decks.length, titre: "Decks", icone: "☰" },
      ]}
    />
  );
}

// Chiffres du Compte : 8 tuiles, 4 par ligne sur grand écran, 2 par ligne sur téléphone ;
// aucun texte coupé, les intitulés longs passent sur deux lignes.
function Tuiles({ tuiles }: { tuiles: Tuile[] }) {
  const { width } = useWindowDimensions();
  const parLigne = width < 640 ? 2 : 4;
  return (
    <View style={styles.tuiles}>
      {tuiles.map((t) => (
        <TuileStat
          key={t.titre}
          valeur={t.valeur}
          titre={t.titre}
          icone={t.icone}
          or={t.or}
          style={[
            styles.tuile,
            { flexBasis: `${Math.floor(100 / parLigne) - 4}%` },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tuiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 12,
    rowGap: 12,
  },
  tuile: {
    minWidth: 0,
  },
});
