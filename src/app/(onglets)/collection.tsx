import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { lignesParRarete, nombreExemplaires } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { CarteVisuelle } from '../../components/carte/CarteVisuelle';
import { infosCarte } from '../../components/carte/infosCarte';
import { BarreProgression, Bouton, EcranDefilant, Panneau, SousTitre, Texte, Titre } from '../../components/ui';
import { donnees } from '../../donnees';
import { couleurs, estRareteOr } from '../../theme/theme';

type Ouverte = { idCarte: string; rarete: string; exemplaires: number };

export default function Collection() {
  const { personnages, sorts, boosters } = donnees();
  const { collection, chargee } = useCollection();
  const [ouverte, setOuverte] = useState<Ouverte | null>(null);
  const { width, height } = useWindowDimensions();

  const ids = [...personnages, ...sorts].map((c) => c.id);
  const possedees = ids.filter((id) => nombreExemplaires(collection, id) > 0).length;
  const sections = lignesParRarete(
    collection,
    boosters.raretes.map((r) => r.nom),
    ids,
  );

  const largeurUtile = Math.min(width, 900) - 32;
  const parLigne = largeurUtile > 700 ? 5 : 3;
  const largeurMini = (largeurUtile - (parLigne - 1) * 10) / parLigne;
  const infosOuverte = ouverte ? infosCarte(ouverte.idCarte) : null;

  return (
    <EcranDefilant>
      <Titre>Collection</Titre>
      <Panneau style={styles.entete}>
        <View style={styles.ligneEntete}>
          <View style={styles.texteEntete}>
            <Text style={styles.compteur}>
              {possedees}
              <Text style={styles.compteurTotal}> / {ids.length}</Text>
            </Text>
            <Texte doux>{chargee ? 'cartes différentes' : 'Chargement de la collection…'}</Texte>
          </View>
          <Text style={styles.pourcentage}>{Math.round((possedees / Math.max(1, ids.length)) * 100)} %</Text>
        </View>
        <BarreProgression valeur={possedees} max={ids.length} />
        <View style={styles.boutons}>
          <Bouton titre="Mes decks" variante="violet" onPress={() => router.push('/decks')} style={styles.bouton} />
          <Bouton
            titre="Toutes les cartes"
            variante="violet"
            onPress={() => router.push('/cartes')}
            style={styles.bouton}
          />
        </View>
      </Panneau>

      {chargee && sections.length === 0 ? <Texte doux>Aucune carte pour l’instant : ouvre un booster !</Texte> : null}

      {sections.map(({ rarete, lignes }) => (
        <View key={rarete} style={styles.section}>
          <SousTitre style={estRareteOr(rarete) && { color: couleurs.orClair }}>
            {rarete} · {lignes.length}
          </SousTitre>
          <View style={styles.grille}>
            {lignes.map((ligne) => {
              const infos = infosCarte(ligne.idCarte);
              if (!infos) return null;
              return (
                <Pressable key={`${ligne.idCarte}/${ligne.rarete}`} onPress={() => setOuverte(ligne)}>
                  <CarteVisuelle carte={infos} rarete={ligne.rarete} largeur={largeurMini} miniature />
                  {ligne.exemplaires > 1 ? (
                    <View style={styles.exemplaires}>
                      <Text style={styles.exemplairesTexte}>×{ligne.exemplaires}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      <Modal visible={ouverte !== null} transparent animationType="fade" onRequestClose={() => setOuverte(null)}>
        <Pressable style={styles.voile} onPress={() => setOuverte(null)} accessibilityLabel="Fermer">
          {ouverte && infosOuverte ? (
            <View style={styles.zoom}>
              <CarteVisuelle
                carte={infosOuverte}
                rarete={ouverte.rarete}
                largeur={Math.min(340, width - 48, (height - 160) / 1.4)}
              />
              <Texte>
                {ouverte.rarete} · {ouverte.exemplaires} exemplaire
                {ouverte.exemplaires > 1 ? 's' : ''}
              </Texte>
              <Bouton titre="Fermer" variante="discret" onPress={() => setOuverte(null)} />
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </EcranDefilant>
  );
}

const styles = StyleSheet.create({
  entete: {
    gap: 10,
  },
  ligneEntete: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  pourcentage: {
    color: couleurs.texteDoux,
    fontSize: 16,
    fontWeight: '900',
  },
  boutons: {
    flexDirection: 'row',
    gap: 10,
  },
  bouton: {
    flex: 1,
    paddingHorizontal: 10,
  },
  texteEntete: {
    flexShrink: 1,
  },
  compteur: {
    color: couleurs.orClair,
    fontSize: 30,
    fontWeight: '900',
  },
  compteurTotal: {
    color: couleurs.texteDoux,
    fontSize: 18,
  },
  section: {
    gap: 10,
  },
  grille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  exemplaires: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    backgroundColor: couleurs.or,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: couleurs.nuit,
  },
  exemplairesTexte: {
    color: couleurs.encre,
    fontWeight: '900',
    fontSize: 12,
  },
  voile: {
    flex: 1,
    backgroundColor: 'rgba(10,4,14,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  zoom: {
    alignItems: 'center',
    gap: 12,
  },
});
