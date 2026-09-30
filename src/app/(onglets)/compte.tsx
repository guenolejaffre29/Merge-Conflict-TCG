import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { lignesParRarete } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { CarteVisuelle } from '../../components/carte/CarteVisuelle';
import { infosCarte } from '../../components/carte/infosCarte';
import { Bouton, EcranDefilant, Panneau, SousTitre, Texte, Titre } from '../../components/ui';
import { useDecks } from '../../decks/DecksProvider';
import { donnees } from '../../donnees';
import { useCompte } from '../../enLigne/CompteProvider';
import { estExposee, LONGUEUR_MAX_PSEUDO, statistiques, TAILLE_VITRINE, vitrineVisible } from '../../profil/profil';
import { useProfil } from '../../profil/ProfilProvider';
import { couleurs, estRareteOr } from '../../theme/theme';

export default function Compte() {
  const { personnages, sorts, boosters } = donnees();
  const { collection } = useCollection();
  const { decks } = useDecks();
  const { profil, charge, renommer, basculer } = useProfil();
  const { utilisateur, pret, connexionPossible, erreur, connecter, deconnecter } = useCompte();
  const [edition, setEdition] = useState(false);
  const { width } = useWindowDimensions();

  const ids = [...personnages, ...sorts].map((c) => c.id);
  const raretes = boosters.raretes.map((r) => r.nom);
  const stats = statistiques(collection, raretes, ids);
  const vitrine = vitrineVisible(profil, collection);
  const largeurVitrine = Math.min(130, (Math.min(width, 900) - 32 - 28 - 2 * 10) / 3);

  if (!charge) {
    return (
      <EcranDefilant>
        <Texte doux>Chargement du profil…</Texte>
      </EcranDefilant>
    );
  }

  return (
    <EcranDefilant>
      <Titre>Compte</Titre>
      <Panneau style={styles.enLigne}>
        {!pret ? (
          <Texte doux>Connexion…</Texte>
        ) : utilisateur ? (
          <>
            <Texte>Connecté avec {utilisateur.email ?? utilisateur.nom ?? 'ton compte Google'}.</Texte>
            <Texte doux>Collection, decks, profil, quêtes et boosters sont sauvegardés en ligne.</Texte>
            <Bouton titre="Se déconnecter" variante="discret" onPress={deconnecter} />
          </>
        ) : (
          <>
            <Texte doux>
              Connecte-toi pour sauvegarder ta collection en ligne et la retrouver sur tes autres appareils.
            </Texte>
            <Bouton titre="Se connecter avec Google" onPress={connecter} desactive={!connexionPossible} />
            {!connexionPossible ? (
              <Texte doux>La connexion Google arrivera sur téléphone avec la publication de l’application.</Texte>
            ) : null}
          </>
        )}
        {erreur ? <Texte style={{ color: couleurs.rouge }}>{erreur}</Texte> : null}
      </Panneau>
      <Panneau style={styles.profil}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTexte}>{profil.pseudo.trim()[0]?.toUpperCase() ?? '?'}</Text>
        </View>
        <TextInput
          style={styles.champ}
          value={profil.pseudo}
          onChangeText={renommer}
          placeholder="Ton pseudo"
          placeholderTextColor={couleurs.texteDoux}
          maxLength={LONGUEUR_MAX_PSEUDO}
          accessibilityLabel="Pseudo"
        />
      </Panneau>

      <SousTitre>Statistiques</SousTitre>
      <View style={styles.tuiles}>
        <Tuile valeur={`${stats.cartesDifferentes}/${stats.cartesExistantes}`} libelle="Cartes différentes" />
        <Tuile valeur={String(stats.exemplaires)} libelle="Exemplaires" />
        <Tuile valeur={String(decks.length)} libelle="Decks" />
      </View>
      {stats.parRarete.length > 0 ? (
        <Panneau>
          {stats.parRarete.map(({ rarete, exemplaires }) => (
            <View key={rarete} style={styles.ligne}>
              <Texte style={estRareteOr(rarete) && { color: couleurs.orClair }}>{rarete}</Texte>
              <Texte>{exemplaires}</Texte>
            </View>
          ))}
        </Panneau>
      ) : null}
      <Texte doux>Les statistiques de combat arriveront avec le moteur de partie.</Texte>

      <SousTitre>
        Vitrine ({vitrine.length}/{TAILLE_VITRINE})
      </SousTitre>
      <Panneau or>
        {vitrine.length === 0 ? <Texte doux>Aucune carte exposée.</Texte> : null}
        <View style={styles.vitrine}>
          {vitrine.map((c) => {
            const infos = infosCarte(c.idCarte);
            return infos ? (
              <CarteVisuelle
                key={`${c.idCarte}/${c.rarete}`}
                carte={infos}
                rarete={c.rarete}
                largeur={largeurVitrine}
                miniature
              />
            ) : null;
          })}
        </View>
      </Panneau>
      <Bouton
        titre={edition ? 'Terminer' : 'Modifier la vitrine'}
        variante="violet"
        onPress={() => setEdition(!edition)}
      />
      {edition ? (
        <View style={styles.liste}>
          {stats.exemplaires === 0 ? <Texte doux>Ouvre des boosters pour avoir des cartes à exposer !</Texte> : null}
          {lignesParRarete(collection, raretes, ids).flatMap(({ lignes }) =>
            lignes.map(({ idCarte, rarete }) => {
              const exposee = estExposee(profil, { idCarte, rarete });
              return (
                <Pressable
                  key={`${idCarte}/${rarete}`}
                  style={[styles.choix, exposee && styles.choixActif]}
                  onPress={() => basculer({ idCarte, rarete })}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: exposee }}
                >
                  <Text style={[styles.etoile, exposee && { color: couleurs.or }]}>{exposee ? '★' : '☆'}</Text>
                  <Text style={styles.nom}>{infosCarte(idCarte)?.nom ?? idCarte}</Text>
                  <Texte doux>{rarete}</Texte>
                </Pressable>
              );
            }),
          )}
        </View>
      ) : null}

      <SousTitre>Amis</SousTitre>
      <Texte doux>Les amis et la photo de profil arriveront plus tard.</Texte>
    </EcranDefilant>
  );
}

function Tuile({ valeur, libelle }: { valeur: string; libelle: string }) {
  return (
    <Panneau style={styles.tuile}>
      <Text style={styles.tuileValeur}>{valeur}</Text>
      <Texte doux style={styles.tuileLibelle}>
        {libelle}
      </Texte>
    </Panneau>
  );
}

const styles = StyleSheet.create({
  enLigne: {
    gap: 8,
  },
  profil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: couleurs.violet,
    borderWidth: 3,
    borderColor: couleurs.or,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexte: {
    color: couleurs.orClair,
    fontSize: 24,
    fontWeight: '900',
  },
  champ: {
    flex: 1,
    minWidth: 0,
    color: couleurs.texte,
    fontSize: 22,
    fontWeight: '800',
    borderBottomWidth: 2,
    borderBottomColor: couleurs.violet,
    paddingVertical: 4,
  },
  tuiles: {
    flexDirection: 'row',
    gap: 10,
  },
  tuile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
  },
  tuileValeur: {
    color: couleurs.orClair,
    fontSize: 22,
    fontWeight: '900',
  },
  tuileLibelle: {
    fontSize: 12,
    textAlign: 'center',
  },
  ligne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  vitrine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  liste: {
    gap: 6,
  },
  choix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: couleurs.panneau,
  },
  choixActif: {
    borderWidth: 1.5,
    borderColor: couleurs.or,
  },
  etoile: {
    color: couleurs.texteDoux,
    fontSize: 20,
  },
  nom: {
    flex: 1,
    color: couleurs.texte,
    fontWeight: '700',
  },
});
