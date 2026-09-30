import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

import { lignesParRarete, nombreExemplaires } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { donnees, Personnage, Sort } from '../../donnees';

type Carte = ({ genre: 'personnage' } & Personnage) | ({ genre: 'sort' } & Sort);

export default function Collection() {
  const { personnages, sorts, boosters } = donnees();
  const { collection, chargee } = useCollection();
  const [ouverte, setOuverte] = useState<string | null>(null);

  const cartes: Carte[] = [
    ...personnages.map((p) => ({ genre: 'personnage' as const, ...p })),
    ...sorts.map((s) => ({ genre: 'sort' as const, ...s })),
  ];
  const parId = new Map(cartes.map((carte) => [carte.id, carte]));
  const possedees = cartes.filter((carte) => nombreExemplaires(collection, carte.id) > 0).length;

  const sections = lignesParRarete(
    collection,
    boosters.raretes.map((r) => r.nom),
    cartes.map((c) => c.id),
  ).map(({ rarete, lignes }) => ({ title: rarete, data: lignes }));

  return (
    <SectionList
      style={styles.liste}
      contentContainerStyle={styles.contenu}
      sections={sections}
      keyExtractor={(ligne) => `${ligne.idCarte}/${ligne.rarete}`}
      ListHeaderComponent={
        <View style={styles.entete}>
          <Text style={styles.titre}>Collection</Text>
          <Link href="/decks" style={styles.lien}>
            Mes decks →
          </Link>
          <Text>
            {chargee ? `${possedees} cartes différentes sur ${cartes.length}.` : 'Chargement de la collection…'}
          </Text>
        </View>
      }
      ListEmptyComponent={chargee ? <Text>Aucune carte pour l&apos;instant : ouvre un booster !</Text> : null}
      renderSectionHeader={({ section }) => <Text style={styles.rarete}>{section.title}</Text>}
      renderItem={({ item }) => {
        const carte = parId.get(item.idCarte);
        const cle = `${item.idCarte}/${item.rarete}`;
        return (
          <Pressable style={styles.ligne} onPress={() => setOuverte(ouverte === cle ? null : cle)}>
            <View style={styles.resume}>
              <Text style={styles.nom}>{carte?.nom ?? `Carte inconnue (${item.idCarte})`}</Text>
              <Text>×{item.exemplaires}</Text>
            </View>
            {ouverte === cle && carte ? <Detail carte={carte} /> : null}
          </Pressable>
        );
      }}
    />
  );
}

function Detail({ carte }: { carte: Carte }) {
  if (carte.genre === 'sort') {
    return <Text style={styles.detail}>Sort : {carte.effet ?? 'effet pas encore écrit'}</Text>;
  }
  return (
    <View style={styles.detail}>
      <Text>
        Vie {carte.vie ?? '?'} · Attaque {carte.attaque ?? '?'}
      </Text>
      <Text>
        {carte.effet ? `${carte.effet.nom} : ${carte.effet.texte ?? 'texte pas encore écrit'}` : 'Pas encore d’effet'}
      </Text>
      {carte.description ? <Text style={styles.description}>{carte.description}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  liste: {
    backgroundColor: '#fff',
  },
  contenu: {
    padding: 16,
  },
  entete: {
    gap: 4,
    marginBottom: 12,
  },
  titre: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  lien: {
    color: '#1565c0',
    fontWeight: '600',
  },
  rarete: {
    fontSize: 18,
    fontWeight: 'bold',
    backgroundColor: '#fff',
    paddingTop: 12,
    paddingBottom: 4,
  },
  ligne: {
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
  },
  resume: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nom: {
    flexShrink: 1,
    fontWeight: '600',
  },
  detail: {
    marginTop: 4,
    gap: 2,
  },
  description: {
    fontStyle: 'italic',
  },
});
