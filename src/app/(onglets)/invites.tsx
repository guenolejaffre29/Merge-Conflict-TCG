import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Bouton, EcranDefilant, Panneau, Texte, Titre } from '../../components/ui';
import { useCompte } from '../../enLigne/CompteProvider';
import { ecouterInvites, inviter, retirerInvite } from '../../invitations/enLigne';
import { Invite, normaliserAdresse, raisonRefusInvite } from '../../invitations/invitations';
import { useEstAdmin } from '../../retours/useEstAdmin';
import { couleurs } from '../../theme/theme';

// Invités du jeu en ligne, pour les admins (ouvert depuis le Compte).
export default function Invites() {
  const { utilisateur } = useCompte();
  const admin = useEstAdmin();
  return (
    <EcranDefilant>
      <Bouton titre="‹ Compte" variante="discret" onPress={() => router.replace('/compte')} style={styles.retour} />
      <Titre>Invités</Titre>
      <Texte doux>
        Sur le site publié, seuls ces comptes Google et les admins peuvent jouer. Une personne ajoutée entre tout de
        suite ; une personne retirée perd l’accès aussitôt (sa collection reste en ligne).
      </Texte>
      {!utilisateur ? (
        <Texte doux>Connecte-toi avec un compte admin pour gérer les invités.</Texte>
      ) : !admin ? (
        <Texte doux>Ce compte ne peut pas gérer les invités : il n’est pas admin.</Texte>
      ) : (
        <ListeInvites uid={utilisateur.uid} />
      )}
    </EcranDefilant>
  );
}

function ListeInvites({ uid }: { uid: string }) {
  const [invites, setInvites] = useState<Invite[] | null>(null);
  const [lectureImpossible, setLectureImpossible] = useState(false);
  const [adresse, setAdresse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  // Invité dont on confirme le retrait.
  const [aRetirer, setARetirer] = useState<string | null>(null);

  useEffect(
    () =>
      ecouterInvites(
        (liste) => {
          setInvites(liste);
          setLectureImpossible(false);
        },
        () => setLectureImpossible(true),
      ),
    [],
  );

  const ajouter = () => {
    const refus = raisonRefusInvite(adresse, invites ?? []);
    if (refus) {
      setErreur(refus);
      return;
    }
    setErreur(null);
    setAdresse('');
    inviter(normaliserAdresse(adresse), uid).catch(() => setErreur('Invitation refusée (règles Firestore publiées ?).'));
  };

  if (lectureImpossible) {
    return <Texte style={styles.erreur}>Lecture des invités impossible (règles Firestore publiées ?).</Texte>;
  }
  if (invites === null) return <Texte doux>Chargement…</Texte>;

  return (
    <>
      <Panneau or style={styles.ajout}>
        <TextInput
          style={styles.champ}
          value={adresse}
          onChangeText={(texte) => {
            setAdresse(texte);
            setErreur(null);
          }}
          onSubmitEditing={ajouter}
          placeholder="adresse@gmail.com"
          placeholderTextColor={couleurs.texteDoux}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          inputMode="email"
          maxLength={200}
          accessibilityLabel="Adresse Gmail à inviter"
        />
        <Bouton titre="Inviter" petit onPress={ajouter} />
        {erreur ? <Texte style={[styles.erreur, styles.pleineLigne]}>{erreur}</Texte> : null}
      </Panneau>
      <Texte doux>
        {invites.length === 0 ? 'Personne n’est encore invité.' : `${invites.length} invité${invites.length > 1 ? 's' : ''}`}
      </Texte>
      {invites.map((invite) => (
        <Panneau key={invite.adresse} style={styles.ligne}>
          <View style={styles.flexible}>
            <Texte>{invite.adresse}</Texte>
            <Texte doux style={styles.petit}>
              {invite.date ? `Ajouté le ${new Date(invite.date).toLocaleDateString('fr-FR')}` : 'Ajouté dans la console'}
            </Texte>
          </View>
          {aRetirer === invite.adresse ? (
            <View style={styles.boutons}>
              <Bouton
                titre="Confirmer"
                variante="danger"
                petit
                onPress={() => {
                  setARetirer(null);
                  retirerInvite(invite.adresse).catch(() => setErreur('Retrait refusé (règles Firestore publiées ?).'));
                }}
              />
              <Bouton titre="Garder" variante="discret" petit onPress={() => setARetirer(null)} />
            </View>
          ) : (
            <Bouton titre="Retirer" variante="discret" petit onPress={() => setARetirer(invite.adresse)} />
          )}
        </Panneau>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  retour: {
    alignSelf: 'flex-start',
  },
  erreur: {
    color: '#F7A8B6',
  },
  ajout: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  champ: {
    flex: 1,
    minWidth: 180,
    color: couleurs.texte,
    fontSize: 15,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: 'rgba(22,9,32,0.6)',
  },
  pleineLigne: {
    width: '100%',
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  flexible: {
    flex: 1,
    minWidth: 0,
  },
  petit: {
    fontSize: 12,
  },
  boutons: {
    flexDirection: 'row',
    gap: 6,
  },
});
