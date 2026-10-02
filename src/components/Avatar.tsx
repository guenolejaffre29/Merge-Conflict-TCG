// Photo de profil ronde : initiale du pseudo, photo du compte Google, ou un prof de la collection
// (ses initiales sur fond violet, en attendant les photos des profs).

import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, Text, View } from 'react-native';

import type { Avatar as AvatarProfil } from '../profil/profil';
import { couleurs, degrades, polices } from '../theme/theme';
import { infosCarte, initiales } from './carte/infosCarte';

export function Avatar({
  avatar,
  pseudo,
  photo,
  taille = 56,
}: {
  avatar: AvatarProfil;
  pseudo: string;
  // Photo du compte Google, utilisée si l'avatar est « google ».
  photo: string | null;
  taille?: number;
}) {
  const rond = { width: taille, height: taille, borderRadius: taille / 2, borderWidth: Math.max(2, taille / 18) };
  if (avatar.type === 'google' && photo) {
    return <Image source={{ uri: photo }} style={[styles.rond, rond]} accessibilityLabel="Photo de profil" />;
  }
  const carte = avatar.type === 'carte' ? infosCarte(avatar.idCarte) : null;
  const texte = carte ? initiales(carte.nom) : (pseudo.trim()[0]?.toUpperCase() ?? '?');
  return (
    <View style={[styles.rond, rond]} accessibilityLabel={carte ? `Photo de profil : ${carte.nom}` : 'Photo de profil'}>
      <LinearGradient colors={degrades.pastilleClaire} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
      <Text style={[styles.texte, { fontSize: taille * (texte.length > 1 ? 0.36 : 0.43) }]}>{texte}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  rond: {
    overflow: 'hidden',
    borderColor: couleurs.orClair,
    boxShadow: '0px 0px 14px rgba(216,169,59,0.45)',
    backgroundColor: couleurs.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texte: {
    color: couleurs.orClair,
    fontFamily: polices.titreGras,
  },
});
