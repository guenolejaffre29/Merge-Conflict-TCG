// Illustration envoyée depuis l'éditeur de cartes, avec son cadrage (position et zoom), dans la
// place qu'on lui donne : place de l'illustration, carte entière en Full Art, réglage de l'éditeur.

import { Image, ImageLoadEventData } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { IllustrationEnLigne } from '../../cartesEnLigne/illustrations';
import { IMAGE_PLEINE } from './illustrations';

export function ImageEnLigne({
  illustration,
  onLoad,
}: {
  illustration: IllustrationEnLigne;
  onLoad?: (event: ImageLoadEventData) => void;
}) {
  const { gauche, haut, zoom } = illustration;
  // L'image couvre sa place, calée à (gauche %, haut %) ; agrandie autour de ce même point, elle
  // revient à une image plus grande calée pareil : gauche 0 garde toujours son bord gauche visible.
  const agrandie = zoom > 1 ? { transform: [{ scale: zoom }], transformOrigin: `${gauche}% ${haut}%` } : null;
  return (
    <View style={styles.place}>
      <View style={[StyleSheet.absoluteFill, agrandie]}>
        <Image
          source={{ uri: illustration.image }}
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
