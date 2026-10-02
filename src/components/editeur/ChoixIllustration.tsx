// Illustration d'une carte dans l'éditeur : seule la place de l'image change (photo du prof ou
// dessin du sort), le cadre et les textes restent ceux de la rareté. L'aperçu montre le résultat.

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { choisirImage } from '../../cartesEnLigne/choisirImage';
import { CADRAGES, IllustrationEnLigne, poidsEnKo } from '../../cartesEnLigne/illustrations';
import { couleurs } from '../../theme/theme';
import { Bouton } from '../ui';
import { Etiquette, Puces } from './champs';

export function ChoixIllustration({
  image,
  changee,
  onChoisir,
  onCadrage,
  onRetirer,
}: {
  image: IllustrationEnLigne | null;
  // L'image affichée n'est pas encore enregistrée.
  changee: boolean;
  onChoisir: (image: string) => void;
  onCadrage: (haut: number) => void;
  onRetirer: () => void;
}) {
  const [traitement, setTraitement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const choisir = () => {
    setTraitement(true);
    setErreur(null);
    choisirImage().then(
      (choisie) => {
        setTraitement(false);
        if (choisie) onChoisir(choisie);
      },
      (e: Error) => {
        setTraitement(false);
        setErreur(e.message || 'Image illisible.');
      },
    );
  };

  return (
    <View style={styles.bloc}>
      <Etiquette aide="Seulement la place de l’image : le cadre de la carte reste celui de la rareté.">
        Illustration
      </Etiquette>
      <Text style={styles.etat}>
        {image
          ? `${changee ? 'Nouvelle image, pas encore enregistrée' : 'Image en ligne'} · ${poidsEnKo(image.image)} Ko`
          : changee
            ? 'Image retirée, pas encore enregistrée'
            : 'Pas d’image : silhouette et initiales'}
      </Text>
      <View style={styles.boutons}>
        <Bouton
          titre={traitement ? 'Préparation…' : image ? 'Changer l’image' : 'Choisir une image'}
          variante="violet"
          petit
          desactive={traitement}
          onPress={choisir}
        />
        {image ? <Bouton titre="Retirer" variante="discret" petit onPress={onRetirer} /> : null}
      </View>
      {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
      {image ? (
        <Puces
          titre="Cadrage"
          aide="Partie de l’image gardée sur les cartes normales, plus larges que hautes."
          options={CADRAGES}
          choisies={[image.haut]}
          onChoisir={onCadrage}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: {
    alignSelf: 'stretch',
    gap: 8,
  },
  etat: {
    color: couleurs.texteDoux,
    fontSize: 12,
  },
  boutons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  erreur: {
    color: '#F7A8B6',
    fontSize: 12,
    fontWeight: '700',
  },
});
