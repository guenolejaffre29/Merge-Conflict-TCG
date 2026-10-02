// Choix d'une image dans les photos de l'appareil (ou un fichier sur le web), réduite et
// enregistrée en JPEG encodé en texte, prête à partir dans Firestore.

import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';

import { LONGUEUR_MAX_IMAGE, tailleAEnregistrer } from './illustrations';

// null si l'admin n'a rien choisi. Lève une erreur en français si l'image ne passe pas.
export async function choisirImage(): Promise<string | null> {
  const choix = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (choix.canceled || choix.assets.length === 0) return null;
  const originale = await ImageManipulator.manipulate(choix.assets[0].uri).renderAsync();
  const taille = tailleAEnregistrer(originale.width, originale.height);
  const reduite = taille ? await ImageManipulator.manipulate(originale).resize(taille).renderAsync() : originale;
  for (const compression of [0.7, 0.5, 0.3]) {
    const { base64 } = await reduite.saveAsync({ format: SaveFormat.JPEG, compress: compression, base64: true });
    const image = `data:image/jpeg;base64,${base64 ?? ''}`;
    if (base64 && image.length <= LONGUEUR_MAX_IMAGE) return image;
  }
  throw new Error('Image trop lourde, même compressée : essaie une image plus petite.');
}
