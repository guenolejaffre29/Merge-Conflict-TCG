import { useState } from 'react';
import { Button, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { nombreExemplaires } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { ajouterCarte, Deck, erreursDeck, retirerCarte, tailleDeck } from '../../decks/decks';
import { useDecks } from '../../decks/DecksProvider';
import { donnees, estJouable } from '../../donnees';

export default function Decks() {
  const { regles, personnages, sorts } = donnees();
  const { collection } = useCollection();
  const { decks, choisi, charge, enregistrer, supprimer, choisir } = useDecks();
  const [ouvert, setOuvert] = useState<string | null>(null);

  const contexte = { regles, personnages, sorts, collection };
  const deck = decks.find((d) => d.id === ouvert) ?? null;

  const nouveau = () => {
    const cree: Deck = { id: `deck-${Date.now()}`, nom: `Deck ${decks.length + 1}`, cartes: {} };
    enregistrer(cree);
    setOuvert(cree.id);
  };

  if (!charge) {
    return <Text style={styles.contenu}>Chargement des decks…</Text>;
  }

  if (deck === null) {
    return (
      <FlatList
        style={styles.fond}
        contentContainerStyle={styles.contenu}
        data={decks}
        keyExtractor={(d) => d.id}
        ListHeaderComponent={
          <View style={styles.entete}>
            <Text style={styles.titre}>Mes decks</Text>
            <Text>
              Un deck contient {regles.taille_deck} cartes, {regles.exemplaires_max_par_carte} exemplaires au maximum par
              carte, choisies dans ta collection.
            </Text>
            <Button title="Nouveau deck" onPress={nouveau} />
          </View>
        }
        ListEmptyComponent={<Text>Aucun deck pour l’instant.</Text>}
        renderItem={({ item }) => {
          const valide = erreursDeck(item, contexte).length === 0;
          return (
            <Pressable style={styles.ligne} onPress={() => setOuvert(item.id)}>
              <Text style={styles.nom}>
                {item.nom}
                {choisi === item.id ? ' (choisi pour combattre)' : ''}
              </Text>
              <Text>
                {tailleDeck(item)}/{regles.taille_deck} · {valide ? 'prêt' : 'incomplet'}
              </Text>
            </Pressable>
          );
        }}
      />
    );
  }

  const erreurs = erreursDeck(deck, contexte);
  const possedees = [...personnages, ...sorts].filter((c) => nombreExemplaires(collection, c.id) > 0);

  return (
    <FlatList
      style={styles.fond}
      contentContainerStyle={styles.contenu}
      data={possedees}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={
        <View style={styles.entete}>
          <Button title="← Mes decks" onPress={() => setOuvert(null)} />
          <TextInput
            style={styles.champ}
            value={deck.nom}
            onChangeText={(nom) => enregistrer({ ...deck, nom })}
            accessibilityLabel="Nom du deck"
          />
          <Text>
            {tailleDeck(deck)}/{regles.taille_deck} cartes
          </Text>
          {erreurs.length === 0 ? (
            <Text style={styles.ok}>Deck prêt à jouer.</Text>
          ) : (
            erreurs.map((erreur) => (
              <Text key={erreur} style={styles.erreur}>
                {erreur}
              </Text>
            ))
          )}
          <View style={styles.actions}>
            <Button
              title={choisi === deck.id ? 'Choisi pour combattre' : 'Choisir pour combattre'}
              onPress={() => choisir(deck.id)}
              disabled={erreurs.length > 0 || choisi === deck.id}
            />
            <Button
              title="Supprimer"
              color="#b00020"
              onPress={() => {
                supprimer(deck.id);
                setOuvert(null);
              }}
            />
          </View>
          <Text style={styles.sousTitre}>Cartes de ta collection</Text>
          {possedees.length === 0 ? <Text>Ouvre des boosters pour avoir des cartes !</Text> : null}
        </View>
      }
      renderItem={({ item: carte }) => {
        const dansLeDeck = deck.cartes[carte.id] ?? 0;
        const sansStats = 'vie' in carte && !estJouable(carte);
        return (
          <View style={styles.ligne}>
            <View style={styles.texte}>
              <Text style={styles.nom}>{carte.nom}</Text>
              <Text>
                Possédées : {nombreExemplaires(collection, carte.id)}
                {sansStats ? ' · pas encore de vie ni d’attaque' : ''}
              </Text>
            </View>
            <Button title="−" onPress={() => enregistrer(retirerCarte(deck, carte.id))} disabled={dansLeDeck === 0} />
            <Text style={styles.compteur}>{dansLeDeck}</Text>
            <Button title="+" onPress={() => enregistrer(ajouterCarte(deck, carte.id))} />
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  fond: {
    backgroundColor: '#fff',
  },
  contenu: {
    padding: 16,
  },
  entete: {
    gap: 8,
    marginBottom: 12,
  },
  titre: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  sousTitre: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 8,
  },
  champ: {
    fontSize: 20,
    fontWeight: 'bold',
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    paddingVertical: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  ok: {
    color: '#1b5e20',
  },
  erreur: {
    color: '#b00020',
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  texte: {
    flex: 1,
  },
  nom: {
    flexShrink: 1,
    fontWeight: '600',
  },
  compteur: {
    minWidth: 20,
    textAlign: 'center',
  },
});
