// Porte du site publié : le jeu ne s'ouvre qu'aux comptes Google invités par un admin, ou aux
// admins (src/invitations/). La base est fermée aux autres par firestore.rules ; cet écran dit
// seulement comment entrer. Ailleurs (téléphone, développement), il laisse passer, une fois la
// connexion connue : les cartes en ligne se lisent avec le compte.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ReactNode, useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { useCompte, Utilisateur } from '../enLigne/CompteProvider';
import { ACCES_SUR_INVITATION } from '../invitations/acces';
import { ecouterMonInvitation } from '../invitations/enLigne';
import { estAdmin } from '../retours/enLigne';
import { couleurs } from '../theme/theme';
import { Bouton, FondEtoile, Panneau, Surtitre, Texte } from './ui';

type Acces = 'attente' | 'oui' | 'non' | 'erreur';
type Reponse = { uid: string; acces: Acces };

// Dernier compte entré sur cet appareil : avec un réseau trop lent pour que Firestore réponde, il
// entre quand même (il joue sur sa sauvegarde de l'appareil) au lieu de rester sur « Vérification ».
// La base reste fermée aux autres par les règles : cet écran n'est qu'une porte d'accueil.
const CLE_ACCES = 'merge-conflict/acces/v1';

// Le compte peut-il entrer ? Admin (document admins/{uid}), ou adresse dans invites/, suivie en
// direct : le jeu s'ouvre dès qu'un admin ajoute l'adresse, et se ferme s'il la retire.
function useAcces(utilisateur: Utilisateur | null): Acces {
  const uid = utilisateur?.uid ?? null;
  const adresse = utilisateur?.email ?? null;
  const [admin, setAdmin] = useState<Reponse | null>(null);
  const [invite, setInvite] = useState<Reponse | null>(null);
  const [dernierEntre, setDernierEntre] = useState<string | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(CLE_ACCES)
      .then(setDernierEntre)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (uid === null) return;
    let actif = true;
    estAdmin(uid).then((oui) => {
      if (actif) setAdmin({ uid, acces: oui ? 'oui' : 'non' });
    });
    const arreter =
      adresse === null
        ? undefined
        : ecouterMonInvitation(
            adresse,
            (oui) => setInvite({ uid, acces: oui === null ? 'attente' : oui ? 'oui' : 'non' }),
            () => setInvite({ uid, acces: 'erreur' }),
          );
    return () => {
      actif = false;
      arreter?.();
    };
  }, [uid, adresse]);

  if (uid === null) return 'non';
  // Les réponses ne valent que pour le compte qui les a demandées.
  const parAdmin = admin?.uid === uid ? admin.acces : 'attente';
  const parInvite = adresse === null ? 'non' : invite?.uid === uid ? invite.acces : 'attente';
  const acces: Acces =
    parAdmin === 'oui' || parInvite === 'oui'
      ? 'oui'
      : parAdmin === 'attente' || parInvite === 'attente'
        ? dernierEntre === uid
          ? 'oui'
          : 'attente'
        : parInvite === 'erreur'
          ? 'erreur'
          : 'non';
  return acces;
}

// Garde le compte entré (ou l'oublie quand Firestore répond qu'il n'est plus invité).
function useRetenirAcces(uid: string | null, acces: Acces) {
  useEffect(() => {
    if (uid === null) return;
    if (acces === 'oui') AsyncStorage.setItem(CLE_ACCES, uid).catch(() => {});
    else if (acces === 'non') AsyncStorage.removeItem(CLE_ACCES).catch(() => {});
  }, [uid, acces]);
}

export function PorteInvitation({ children }: { children: ReactNode }) {
  const { utilisateur, pret } = useCompte();
  const acces = useAcces(ACCES_SUR_INVITATION ? utilisateur : null);
  useRetenirAcces(ACCES_SUR_INVITATION ? (utilisateur?.uid ?? null) : null, acces);
  if (!pret) return null;
  if (!ACCES_SUR_INVITATION || acces === 'oui') return children;
  return <EcranInvitation acces={acces} />;
}

function EcranInvitation({ acces }: { acces: Acces }) {
  const { utilisateur, erreur, connecter, deconnecter } = useCompte();
  return (
    <FondEtoile style={styles.ecran}>
      <View style={styles.colonne}>
        {/* Le logo porte déjà le nom du jeu. */}
        <Image
          source={require('../../assets/logo.webp')}
          style={styles.logo}
          accessibilityLabel="Merge Conflict"
          accessibilityIgnoresInvertColors
        />
        <Panneau or style={styles.panneau}>
          <Surtitre>Accès sur invitation</Surtitre>
          {!utilisateur ? (
            <>
              <Texte>Le jeu est réservé aux personnes invitées. Connecte-toi avec ton compte Google pour entrer.</Texte>
              <Bouton titre="Se connecter avec Google" onPress={connecter} />
            </>
          ) : acces === 'attente' ? (
            <Texte doux>Vérification de ton invitation…</Texte>
          ) : acces === 'erreur' ? (
            <>
              <Texte>Impossible de vérifier ton invitation pour l’instant.</Texte>
              <Texte doux>Vérifie ta connexion à Internet, puis recharge la page.</Texte>
              <Bouton titre="Changer de compte" variante="discret" onPress={deconnecter} />
            </>
          ) : (
            <>
              <Texte>Le compte {utilisateur.email ?? utilisateur.nom ?? 'Google'} n’est pas encore invité.</Texte>
              <Texte doux>
                Donne cette adresse à la personne qui t’a parlé du jeu. Le jeu s’ouvrira tout seul dès qu’elle t’aura
                ajouté.
              </Texte>
              <Bouton titre="Changer de compte" variante="discret" onPress={deconnecter} />
              {/* Pour créer le premier admin dans la console Firebase (src/enLigne/README.md). */}
              <Text style={styles.identifiant} selectable>
                Identifiant du compte : {utilisateur.uid}
              </Text>
            </>
          )}
          {erreur ? <Texte style={styles.erreur}>{erreur}</Texte> : null}
        </Panneau>
      </View>
    </FondEtoile>
  );
}

const styles = StyleSheet.create({
  ecran: {
    justifyContent: 'center',
    padding: 16,
  },
  colonne: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 12,
  },
  logo: {
    width: 180,
    height: 180,
  },
  panneau: {
    alignSelf: 'stretch',
    gap: 12,
  },
  identifiant: {
    color: couleurs.texteDoux,
    fontSize: 11,
  },
  erreur: {
    color: couleurs.rouge,
  },
});
