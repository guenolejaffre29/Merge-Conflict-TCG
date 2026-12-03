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

// Chiffres de la page principale, à la manière d'Hémicycle : boosters, collection, quêtes, succès.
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
  const telephone = useWindowDimensions().width < 640;

  return (
    <Tuiles
      tuiles={[
        {
          valeur: illimite ? "∞" : disponibles,
          titre: "Boosters",
          icone: "✦",
          or: true,
        },
        {
          valeur: `${cartesDifferentes}/${cartesExistantes}`,
          titre: "Cartes",
          icone: "▦",
        },
        { valeur: exemplaires, titre: "Exemplaires", icone: "❏" },
        {
          valeur: `${terminees}/${actives.length}`,
          titre: "Quêtes faites",
          icone: "★",
        },
        {
          valeur: `${succes.debloques.length}/${listeSucces.length}`,
          titre: "Succès",
          icone: "♛",
        },
      ]}
      colonnes={telephone ? 2 : undefined}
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

// Page principale : 5 tuiles sur une ligne sur grand écran (elles se partagent la largeur, et
// passent à la ligne sous 132 px chacune), 2 par ligne sur téléphone (Boosters seule en haut sur
// toute la largeur, puis 2 × 2) ; aucun texte coupé, les intitulés longs passent sur deux lignes ;
// 8 tuiles : 4 par ligne sur grand écran, 2 par ligne sur téléphone.
function Tuiles({
  tuiles,
  colonnes,
}: {
  tuiles: Tuile[];
  // Nombre de tuiles par ligne imposé (grille), sinon choisi d'après leur nombre.
  colonnes?: number;
}) {
  const { width } = useWindowDimensions();
  const telephone = width < 640;
  const parLigne =
    colonnes ?? (tuiles.length % 4 === 0
      ? telephone
        ? 2
        : 4
      : telephone
        ? 3
        : tuiles.length);
  return (
    <View
      style={[
        styles.tuiles,
        telephone && colonnes !== undefined && styles.tuilesSerrees,
        tuiles.length === 5 && width >= 1100 && styles.tuilesLarges,
      ]}
    >
      {tuiles.map((t, i) => (
        <TuileStat
          key={t.titre}
          valeur={t.valeur}
          titre={t.titre}
          icone={t.icone}
          or={t.or}
          compact={telephone && parLigne === 3}
          petite={telephone && colonnes !== undefined}
          style={[
            styles.tuile,
            parLigne === tuiles.length
              ? styles.tuileSurUneLigne
              : { flexBasis: `${Math.floor(100 / parLigne) - 4}%` },
            // Grille au nombre impair (5 tuiles sur 2 colonnes) : la première (Boosters) prend
            // toute la largeur en haut, les autres font du 2 × 2 en dessous.
            colonnes !== undefined &&
              i === 0 &&
              tuiles.length % parLigne === 1 && { flexBasis: "100%" },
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
  tuilesSerrees: {
    columnGap: 8,
    rowGap: 8,
  },
  // Sur un grand écran, les 5 chiffres de la page principale débordent un peu de la colonne (Figma).
  tuilesLarges: {
    marginHorizontal: -80,
  },
  tuile: {
    minWidth: 0,
  },
  // Toutes les tuiles sur une ligne : parts égales de la largeur, sans trou à droite.
  tuileSurUneLigne: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 132,
  },
});
