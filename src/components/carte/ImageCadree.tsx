// Illustration d'une carte avec son cadrage (position et zoom), dans la place qu'on lui donne :
// place de l'illustration, carte entière en Full Art, zone de réglage de l'éditeur.
// Le cadrage vient de l'éditeur de cartes (src/cartesEnLigne/) : pour une image envoyée par un admin
// ou pour l'image du jeu (assets/cartes/).

import { Image, ImageLoadEventData } from 'expo-image';
import { ImageSourcePropType, StyleSheet, View } from 'react-native';

import { Cadrage, IllustrationEnLigne, estImageDuJeu } from '../../cartesEnLigne/illustrations';
import { IMAGE_PLEINE } from './illustrations';

export type Affichee = { source: ImageSourcePropType; cadrage: Cadrage | null };

// Image à montrer : celle envoyée depuis l'éditeur, sinon celle du jeu (avec le cadrage réglé dans
// l'éditeur, s'il y en a un). null : pas d'image, la carte garde sa place réservée.
export function illustrationAffichee(
  enLigne: IllustrationEnLigne | null,
  duJeu: ImageSourcePropType | null,
): Affichee | null {
  if (enLigne && !estImageDuJeu(enLigne)) return { source: { uri: enLigne.image }, cadrage: enLigne };
  return duJeu ? { source: duJeu, cadrage: enLigne } : null;
}

export function ImageCadree({
  source,
  cadrage,
  onLoad,
}: {
  source: ImageSourcePropType;
  cadrage: Cadrage | null;
  onLoad?: (event: ImageLoadEventData) => void;
}) {
  if (!cadrage) return <Image source={source} contentFit="cover" style={IMAGE_PLEINE} onLoad={onLoad} />;
  const { gauche, haut, zoom } = cadrage;
  // L'image couvre sa place, calée à (gauche %, haut %) ; agrandie autour de ce même point, elle
  // revient à une image plus grande calée pareil : gauche 0 garde toujours son bord gauche visible.
  const agrandie = zoom > 1 ? { transform: [{ scale: zoom }], transformOrigin: `${gauche}% ${haut}%` } : null;
  return (
    <View style={styles.place}>
      <View style={[StyleSheet.absoluteFill, agrandie]}>
        <Image
          source={source}
          contentFit="cover"
          contentPosition={{ top: `${haut}%`, left: `${gauche}%` }}
          style={IMAGE_PLEINE}
          onLoad={onLoad}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  place: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
});
