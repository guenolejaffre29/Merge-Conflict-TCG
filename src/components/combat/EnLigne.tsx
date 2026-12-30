// Parties en ligne dans l'onglet Combat, avant une partie : défis reçus, recherche en cours,
// classement et bouton pour chercher un adversaire.

import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { MINUTES_SANS_JOUER, POINTS_DEFAITE, POINTS_VICTOIRE } from '../../partiesEnLigne/partieEnLigne';
import { useClassement, usePartiesEnLigne } from '../../partiesEnLigne/PartiesEnLigneProvider';
import { couleurs } from '../../theme/theme';
import { Bouton, Panneau, Pastille, SousTitre, Texte, TuileStat } from '../ui';

// Défis reçus et défi envoyé à un ami : en haut de l'onglet, quel que soit l'adversaire choisi.
export function EnLigneEnCours() {
  const { defis, recherche, message, accepterDefi, refuserDefi, arreterRecherche } = usePartiesEnLigne();
  const defiEnvoye = recherche?.ami ?? null;
  if (defis.length === 0 && !defiEnvoye && !message) return null;
  return (
    <View style={styles.colonne}>
      {defis.map((defi) => (
        <Panneau or key={defi.uid} style={styles.defi}>
          <View style={styles.ligne}>
            <Pastille or>Défi</Pastille>
            <Text style={styles.defiTexte} numberOfLines={2}>
              {defi.pseudo} te défie en ligne
            </Text>
          </View>
          <View style={styles.ligne}>
            <Bouton titre="Accepter" onPress={() => accepterDefi(defi)} style={styles.flex} />
            <Bouton titre="Refuser" variante="violet" onPress={() => refuserDefi(defi)} style={styles.flex} />
          </View>
        </Panneau>
      ))}
      {defiEnvoye ? <Recherche texte={`En attente de ${defiEnvoye.pseudo}…`} onAnnuler={arreterRecherche} /> : null}
      {message ? <Texte style={styles.message}>{message}</Texte> : null}
    </View>
  );
}

function Recherche({ texte, onAnnuler }: { texte: string; onAnnuler: () => void }) {
  return (
    <Panneau style={styles.recherche}>
      <ActivityIndicator color={couleurs.orClair} />
      <Texte style={styles.flex}>{texte}</Texte>
      <Bouton titre="Annuler" variante="violet" petit onPress={onAnnuler} />
    </Panneau>
  );
}

// Choix « En ligne » : son classement, la recherche d'un adversaire et les meilleurs joueurs.
export function PanneauEnLigne() {
  const { connecte, monClassement, recherche, chercher, arreterRecherche } = usePartiesEnLigne();
  const classement = useClassement();
  const compact = useWindowDimensions().width < 640;
  if (!connecte) {
    return (
      <Panneau style={styles.colonne}>
        <Texte>Connecte-toi dans l’onglet Compte pour jouer en ligne et entrer au classement.</Texte>
        <Bouton titre="Aller au Compte" variante="violet" onPress={() => router.push('/compte')} />
      </Panneau>
    );
  }
  const rang = monClassement ? classement.findIndex((c) => c.uid === monClassement.uid) : -1;
  return (
    <View style={styles.colonne}>
      <View style={styles.ligne}>
        <TuileStat or icone="✦" titre="Points" valeur={monClassement?.points ?? 0} compact={compact} style={styles.flex} />
        <TuileStat icone="♛" titre="Rang" valeur={rang >= 0 ? `${rang + 1}e` : '–'} compact={compact} style={styles.flex} />
        <TuileStat
          icone="⚔"
          titre={compact ? 'V · D' : 'Victoires · défaites'}
          valeur={`${monClassement?.victoires ?? 0} · ${monClassement?.defaites ?? 0}`}
          compact={compact}
          style={styles.flex}
        />
      </View>
      <Texte doux style={styles.petit}>
        Victoire : +{POINTS_VICTOIRE} points ; défaite : −{POINTS_DEFAITE} (jamais sous zéro). Si ton adversaire ne joue
        plus pendant {MINUTES_SANS_JOUER} minutes, tu peux réclamer la victoire.
      </Texte>
      {recherche && !recherche.ami ? (
        <Recherche texte="Recherche d’un adversaire…" onAnnuler={arreterRecherche} />
      ) : (
        <Bouton titre="Chercher un adversaire" desactive={recherche !== null} onPress={() => chercher()} />
      )}
      {classement.length > 0 ? (
        <>
          <SousTitre>Classement</SousTitre>
          <Panneau style={styles.liste}>
            {classement.slice(0, 10).map((c, i) => {
              const moi = c.uid === monClassement?.uid;
              return (
                <View key={c.uid} style={styles.ligneClassement}>
                  <Text style={[styles.rang, i < 3 && styles.podium]}>{i + 1}</Text>
                  <Text style={[styles.pseudo, moi && styles.moi]} numberOfLines={1}>
                    {c.pseudo}
                    {moi ? ' (toi)' : ''}
                  </Text>
                  <Text style={styles.points}>{c.points}</Text>
                </View>
              );
            })}
          </Panneau>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  colonne: {
    gap: 10,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
  defi: {
    gap: 10,
  },
  defiTexte: {
    flex: 1,
    color: couleurs.orClair,
    fontSize: 16,
    fontWeight: '800',
  },
  recherche: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  message: {
    color: '#F7A8B6',
    fontWeight: '700',
  },
  petit: {
    fontSize: 13,
  },
  liste: {
    gap: 6,
  },
  ligneClassement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rang: {
    width: 24,
    color: couleurs.texteDoux,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'right',
  },
  podium: {
    color: couleurs.orClair,
  },
  pseudo: {
    flex: 1,
    color: couleurs.texte,
    fontSize: 15,
  },
  moi: {
    color: couleurs.orClair,
    fontWeight: '800',
  },
  points: {
    color: couleurs.orClair,
    fontSize: 15,
    fontWeight: '900',
  },
});
