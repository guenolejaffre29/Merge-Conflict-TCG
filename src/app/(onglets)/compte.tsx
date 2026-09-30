import { useState } from "react";
import {
  Button,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { lignesParRarete } from "../../collection/collection";
import { useCollection } from "../../collection/CollectionProvider";
import { useDecks } from "../../decks/DecksProvider";
import { donnees } from "../../donnees";
import {
  estExposee,
  LONGUEUR_MAX_PSEUDO,
  statistiques,
  TAILLE_VITRINE,
  vitrineVisible,
} from "../../profil/profil";
import { useProfil } from "../../profil/ProfilProvider";

export default function Compte() {
  const { personnages, sorts, boosters } = donnees();
  const { collection } = useCollection();
  const { decks } = useDecks();
  const { profil, charge, renommer, basculer } = useProfil();
  const [edition, setEdition] = useState(false);

  const cartes = [...personnages, ...sorts];
  const noms = new Map(cartes.map((c) => [c.id, c.nom]));
  const raretes = boosters.raretes.map((r) => r.nom);
  const stats = statistiques(
    collection,
    raretes,
    cartes.map((c) => c.id),
  );
  const vitrine = vitrineVisible(profil, collection);

  if (!charge) {
    return <Text style={styles.contenu}>Chargement du profil…</Text>;
  }

  return (
    <ScrollView style={styles.fond} contentContainerStyle={styles.contenu}>
      <Text style={styles.titre}>Compte</Text>
      <TextInput
        style={styles.champ}
        value={profil.pseudo}
        onChangeText={renommer}
        placeholder="Ton pseudo"
        maxLength={LONGUEUR_MAX_PSEUDO}
        accessibilityLabel="Pseudo"
      />

      <Text style={styles.sousTitre}>Statistiques</Text>
      <Text>
        Cartes différentes : {stats.cartesDifferentes} sur{" "}
        {stats.cartesExistantes}
      </Text>
      <Text>Exemplaires : {stats.exemplaires}</Text>
      {stats.parRarete.map(({ rarete, exemplaires }) => (
        <Text key={rarete}>
          {rarete} : {exemplaires}
        </Text>
      ))}
      <Text>Decks : {decks.length}</Text>
      <Text style={styles.discret}>
        Les statistiques de combat arriveront avec le moteur de partie.
      </Text>

      <Text style={styles.sousTitre}>
        Vitrine ({vitrine.length}/{TAILLE_VITRINE})
      </Text>
      {vitrine.length === 0 ? <Text>Aucune carte exposée.</Text> : null}
      {vitrine.map((c) => (
        <Text key={`${c.idCarte}/${c.rarete}`}>
          {noms.get(c.idCarte) ?? c.idCarte} ({c.rarete})
        </Text>
      ))}
      <Button
        title={edition ? "Terminer" : "Modifier la vitrine"}
        onPress={() => setEdition(!edition)}
      />
      {edition ? (
        <View>
          {stats.exemplaires === 0 ? (
            <Text>Ouvre des boosters pour avoir des cartes à exposer !</Text>
          ) : null}
          {lignesParRarete(
            collection,
            raretes,
            cartes.map((c) => c.id),
          ).flatMap(({ lignes }) =>
            lignes.map(({ idCarte, rarete }) => {
              const exposee = estExposee(profil, { idCarte, rarete });
              return (
                <Pressable
                  key={`${idCarte}/${rarete}`}
                  style={styles.ligne}
                  onPress={() => basculer({ idCarte, rarete })}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: exposee }}
                >
                  <Text style={styles.nom}>
                    {exposee ? "★ " : "☆ "}
                    {noms.get(idCarte) ?? idCarte}
                  </Text>
                  <Text>{rarete}</Text>
                </Pressable>
              );
            }),
          )}
        </View>
      ) : null}

      <Text style={styles.sousTitre}>Connexion et amis</Text>
      <Text style={styles.discret}>
        La connexion Google, les amis et la photo de profil arriveront avec les
        comptes en ligne (étape 10).
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fond: {
    backgroundColor: "#fff",
  },
  contenu: {
    padding: 16,
    gap: 6,
  },
  titre: {
    fontSize: 24,
    fontWeight: "bold",
  },
  sousTitre: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 12,
  },
  champ: {
    fontSize: 20,
    fontWeight: "bold",
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
    paddingVertical: 4,
  },
  discret: {
    color: "#666",
  },
  ligne: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#ccc",
  },
  nom: {
    flexShrink: 1,
    fontWeight: "600",
  },
});
