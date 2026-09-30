import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { nombreExemplaires } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { catalogueDePartie } from '../../combat/preparation';
import { CarteVisuelle } from '../../components/carte/CarteVisuelle';
import { infosCarte } from '../../components/carte/infosCarte';
import {
  BarreProgression,
  Bouton,
  EcranDefilant,
  Panneau,
  Pastille,
  SousTitre,
  Texte,
  Titre,
} from '../../components/ui';
import { ajouterCarte, Deck, erreursDeck, retirerCarte, tailleDeck } from '../../decks/decks';
import { useDecks } from '../../decks/DecksProvider';
import { donnees, estJouable } from '../../donnees';
import { couleurs } from '../../theme/theme';

export default function Decks() {
  const { regles, personnages, sorts } = donnees();
  const { collection } = useCollection();
  const { decks, choisi, charge, enregistrer, supprimer, choisir } = useDecks();
  const [ouvert, setOuvert] = useState<string | null>(null);

  // Les personnages sans vie ni attaque jouent avec les valeurs d'essai de data/regles.json.
  const contexte = { regles, personnages: catalogueDePartie({ personnages, sorts }, regles).personnages, sorts, collection };
  const deck = decks.find((d) => d.id === ouvert) ?? null;

  const nouveau = () => {
    const cree: Deck = {
      id: `deck-${Date.now()}`,
      nom: `Deck ${decks.length + 1}`,
      cartes: {},
    };
    enregistrer(cree);
    setOuvert(cree.id);
  };

  if (!charge) {
    return (
      <EcranDefilant>
        <Texte doux>Chargement des decks…</Texte>
      </EcranDefilant>
    );
  }

  if (deck === null) {
    return (
      <EcranDefilant>
        <Titre>Mes decks</Titre>
        <Texte doux>
          Un deck contient {regles.taille_deck} cartes, {regles.exemplaires_max_par_carte} exemplaires au maximum par
          carte, choisies dans ta collection.
        </Texte>
        <Bouton titre="Nouveau deck" onPress={nouveau} />
        {decks.length === 0 ? <Texte doux>Aucun deck pour l’instant.</Texte> : null}
        {decks.map((item) => {
          const valide = erreursDeck(item, contexte).length === 0;
          return (
            <Pressable key={item.id} onPress={() => setOuvert(item.id)}>
              <Panneau or={choisi === item.id}>
                <View style={styles.ligne}>
                  <Text style={styles.nom}>{item.nom}</Text>
                  {choisi === item.id ? <Pastille or>Pour combattre</Pastille> : null}
                </View>
                <BarreProgression valeur={tailleDeck(item)} max={regles.taille_deck} />
                <Texte doux>
                  {tailleDeck(item)}/{regles.taille_deck} cartes · {valide ? 'prêt' : 'incomplet'}
                </Texte>
              </Panneau>
            </Pressable>
          );
        })}
      </EcranDefilant>
    );
  }

  const erreurs = erreursDeck(deck, contexte);
  const possedees = [...personnages, ...sorts].filter((c) => nombreExemplaires(collection, c.id) > 0);

  return (
    <EcranDefilant>
      <Bouton titre="← Mes decks" variante="discret" onPress={() => setOuvert(null)} style={styles.retour} />
      <TextInput
        style={styles.champ}
        value={deck.nom}
        onChangeText={(nom) => enregistrer({ ...deck, nom })}
        accessibilityLabel="Nom du deck"
        placeholderTextColor={couleurs.texteDoux}
      />
      <Panneau or={erreurs.length === 0}>
        <BarreProgression valeur={tailleDeck(deck)} max={regles.taille_deck} />
        <Texte>
          {tailleDeck(deck)}/{regles.taille_deck} cartes
        </Texte>
        {erreurs.length === 0 ? (
          <Texte style={styles.ok}>Deck prêt à jouer.</Texte>
        ) : (
          erreurs.map((erreur) => (
            <Texte key={erreur} style={styles.erreur}>
              {erreur}
            </Texte>
          ))
        )}
      </Panneau>
      <View style={styles.actions}>
        <Bouton
          titre={choisi === deck.id ? 'Choisi pour combattre' : 'Choisir pour combattre'}
          onPress={() => choisir(deck.id)}
          desactive={erreurs.length > 0 || choisi === deck.id}
          style={styles.action}
        />
        <Bouton
          titre="Supprimer"
          variante="danger"
          onPress={() => {
            supprimer(deck.id);
            setOuvert(null);
          }}
        />
      </View>
      <SousTitre>Cartes de ta collection</SousTitre>
      {possedees.length === 0 ? <Texte doux>Ouvre des boosters pour avoir des cartes !</Texte> : null}
      {possedees.map((carte) => {
        const dansLeDeck = deck.cartes[carte.id] ?? 0;
        const sansStats = 'vie' in carte && !estJouable(carte);
        const infos = infosCarte(carte.id);
        return (
          <Panneau key={carte.id} style={styles.carte} or={dansLeDeck > 0}>
            {infos ? <CarteVisuelle carte={infos} rarete="Commune" largeur={48} miniature /> : null}
            <View style={styles.texte}>
              <Text style={styles.nom}>{carte.nom}</Text>
              <Texte doux>
                Possédées : {nombreExemplaires(collection, carte.id)}
                {sansStats ? ` · jouera avec ${regles.partie_essai.vie} de vie et ${regles.partie_essai.attaque} d’attaque (essai)` : ''}
              </Texte>
            </View>
            <Bouton
              titre="−"
              variante="violet"
              onPress={() => enregistrer(retirerCarte(deck, carte.id))}
              desactive={dansLeDeck === 0}
              style={styles.petit}
            />
            <Text style={styles.compteur}>{dansLeDeck}</Text>
            <Bouton
              titre="+"
              variante="violet"
              onPress={() => enregistrer(ajouterCarte(deck, carte.id))}
              style={styles.petit}
            />
          </Panneau>
        );
      })}
    </EcranDefilant>
  );
}

const styles = StyleSheet.create({
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  nom: {
    flexShrink: 1,
    color: couleurs.texte,
    fontSize: 16,
    fontWeight: '800',
  },
  retour: {
    alignSelf: 'flex-start',
    paddingHorizontal: 0,
  },
  champ: {
    color: couleurs.orClair,
    fontSize: 26,
    fontWeight: '900',
    borderBottomWidth: 2,
    borderBottomColor: couleurs.violet,
    paddingVertical: 4,
  },
  ok: {
    color: couleurs.vert,
    fontWeight: '700',
  },
  erreur: {
    color: '#FF9DAE',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  action: {
    flexGrow: 1,
  },
  carte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
  },
  texte: {
    flex: 1,
  },
  petit: {
    minHeight: 38,
    width: 38,
    paddingHorizontal: 0,
  },
  compteur: {
    color: couleurs.orClair,
    fontSize: 18,
    fontWeight: '900',
    minWidth: 22,
    textAlign: 'center',
  },
});
