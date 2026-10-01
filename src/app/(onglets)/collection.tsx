import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { lignesParRarete, nombreExemplaires } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { CarteInclinable } from '../../components/carte/CarteInclinable';
import { CarteVisuelle, DosDeCarte } from '../../components/carte/CarteVisuelle';
import { infosCarte } from '../../components/carte/infosCarte';
import { BarreProgression, Bouton, EcranDefilant, Panneau, SousTitre, Texte, Titre } from '../../components/ui';
import { donnees } from '../../donnees';
import { couleurs, estRareteOr, styleRarete } from '../../theme/theme';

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
  const largeurZoom = Math.min(340, width - 48, (height - 160) / 1.4);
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
            titre="Catalogue"
            variante="violet"
            onPress={() => router.push('/cartes')}
            style={styles.bouton}
          />
        </View>
        {sections.length > 0 ? (
          <View style={styles.resume}>
            {sections.map(({ rarete, lignes }) => (
              <View key={rarete} style={[styles.puce, estRareteOr(rarete) && styles.puceOr]}>
                <Text style={[styles.puceSymbole, estRareteOr(rarete) && { color: couleurs.or }]}>
                  {styleRarete(rarete).symbole}
                </Text>
                <Text style={styles.puceTexte}>{lignes.length}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </Panneau>

      {chargee && sections.length === 0 ? (
        <View style={styles.vide}>
          <View style={styles.pile}>
            <View style={{ transform: [{ rotate: '-10deg' }, { translateX: -18 }] }}>
              <DosDeCarte largeur={96} />
            </View>
            <View style={[styles.pileDessus, { transform: [{ rotate: '6deg' }, { translateX: 18 }] }]}>
              <DosDeCarte largeur={96} />
            </View>
          </View>
          <Texte doux style={styles.centreTexte}>
            Aucune carte pour l’instant : ouvre un booster pour commencer ta collection !
          </Texte>
          <Bouton titre="Ouvrir un booster" onPress={() => router.push('/')} />
        </View>
      ) : null}

      {sections.map(({ rarete, lignes }) => (
        <View key={rarete} style={styles.section}>
          <View style={styles.titreSection}>
            <SousTitre style={estRareteOr(rarete) && { color: couleurs.orClair }}>
              {styleRarete(rarete).symbole} {rarete}
            </SousTitre>
            <View style={[styles.trait, estRareteOr(rarete) && { backgroundColor: couleurs.orFonce }]} />
            <Text style={styles.nombre}>{lignes.length}</Text>
          </View>
          <View style={styles.grille}>
            {lignes.map((ligne) => {
              const infos = infosCarte(ligne.idCarte);
              if (!infos) return null;
              return (
                <Pressable key={`${ligne.idCarte}/${ligne.rarete}`} onPress={() => setOuverte(ligne)}>
                  <CarteInclinable rarete={ligne.rarete} largeur={largeurMini}>
                    <CarteVisuelle carte={infos} rarete={ligne.rarete} largeur={largeurMini} miniature />
                  </CarteInclinable>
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
              {/* La carte garde le toucher pour elle : la toucher l'incline sans fermer le zoom. */}
              <View onStartShouldSetResponder={() => true}>
                <CarteInclinable rarete={ouverte.rarete} largeur={largeurZoom} angle={18}>
                  <CarteVisuelle carte={infosOuverte} rarete={ouverte.rarete} largeur={largeurZoom} />
                </CarteInclinable>
              </View>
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
  vide: {
    alignItems: 'center',
    gap: 16,
    paddingVertical: 20,
  },
  pile: {
    height: 150,
    width: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pileDessus: {
    position: 'absolute',
  },
  centreTexte: {
    textAlign: 'center',
  },
  titreSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  trait: {
    flex: 1,
    height: 1,
    backgroundColor: couleurs.violet,
  },
  nombre: {
    color: couleurs.texteDoux,
    fontWeight: '900',
    fontSize: 15,
  },
  resume: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  puce: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: couleurs.violet,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  puceOr: {
    borderColor: couleurs.orFonce,
  },
  puceSymbole: {
    color: couleurs.violetVif,
    fontSize: 11,
    fontWeight: '900',
  },
  puceTexte: {
    color: couleurs.texte,
    fontSize: 13,
    fontWeight: '800',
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
