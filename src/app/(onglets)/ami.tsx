import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { nomJoueur } from '../../amis/amis';
import { useAmis } from '../../amis/AmisProvider';
import { Avatar } from '../../components/Avatar';
import { Bouton, EcranDefilant, Panneau, SousTitre, Texte, Titre } from '../../components/ui';
import { Vitrine } from '../../components/Vitrine';

// Profil d'un ami, ouvert depuis la liste d'amis de l'onglet Compte.
export default function Ami() {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const { amis, retirer } = useAmis();
  const ami = amis.find((a) => a.uid === uid);
  const profil = ami?.profil ?? null;

  if (!ami) {
    return (
      <EcranDefilant>
        <Texte doux>Cet ami n’est plus dans ta liste.</Texte>
        <Bouton titre="Retour" variante="violet" onPress={() => router.replace('/compte')} />
      </EcranDefilant>
    );
  }

  return (
    <EcranDefilant>
      <Bouton titre="‹ Retour" variante="discret" onPress={() => router.replace('/compte')} style={styles.retour} />
      <Panneau style={styles.entete}>
        <Avatar avatar={profil?.avatar ?? { type: 'initiale' }} pseudo={profil?.pseudo ?? ''} photo={profil?.photo ?? null} taille={72} />
        <View style={styles.nom}>
          <Titre>{nomJoueur(profil)}</Titre>
          {profil ? <Texte doux>Code ami : {profil.code}</Texte> : <Texte doux>Chargement…</Texte>}
        </View>
      </Panneau>
      {profil ? (
        <>
          <Texte>
            {profil.cartesDifferentes} cartes différentes, {profil.exemplaires} exemplaires.
          </Texte>
          <SousTitre>Vitrine</SousTitre>
          <Vitrine cartes={profil.vitrine} vide="Aucune carte exposée pour l’instant." />
        </>
      ) : null}
      <Texte doux>Les défis entre amis arriveront avec les parties en ligne.</Texte>
      <Bouton
        titre="Retirer de mes amis"
        variante="danger"
        onPress={() => {
          retirer(ami.uid);
          router.replace('/compte');
        }}
      />
    </EcranDefilant>
  );
}

const styles = StyleSheet.create({
  retour: {
    alignSelf: 'flex-start',
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  nom: {
    flex: 1,
    gap: 4,
  },
});
