// Illustration d'une carte dans l'éditeur : seule la place de l'image change (photo du prof ou
// dessin du sort), le cadre et les textes restent ceux de la rareté. L'aperçu montre le résultat.
// Une carte qui a déjà son image dans le jeu (assets/cartes/) peut être recadrée sans rien envoyer.

import { ReactNode, useState } from 'react';
import { ImageSourcePropType, StyleSheet, Text, View } from 'react-native';

import { choisirImage } from '../../cartesEnLigne/choisirImage';
import {
  CADRAGE_DU_JEU,
  CADRAGE_PAR_DEFAUT,
  Cadrage,
  IllustrationEnLigne,
  estImageDuJeu,
  poidsEnKo,
} from '../../cartesEnLigne/illustrations';
import { couleurs } from '../../theme/theme';
import { Bouton } from '../ui';
import { Etiquette } from './champs';
import { ReglageCadrage } from './ReglageCadrage';

export function ChoixIllustration({
  image,
  imageDuJeu,
  changee,
  onChoisir,
  onCadrage,
  onRetirer,
  apercus,
}: {
  image: IllustrationEnLigne | null;
  // Image de la carte dans le jeu (assets/cartes/), cadrée pour une carte normale ; null s'il n'y en a pas.
  imageDuJeu: ImageSourcePropType | null;
  // L'image affichée n'est pas encore enregistrée.
  changee: boolean;
  onChoisir: (image: string) => void;
  onCadrage: (cadrage: Cadrage) => void;
  onRetirer: () => void;
  // Petites cartes qui suivent le cadrage, sous le réglage (la grande carte peut être hors de l'écran).
  apercus?: ReactNode;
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

  // Image envoyée, ou image du jeu (recadrée ou non) ; rien : place réservée.
  const envoyee = image && !estImageDuJeu(image) ? image : null;
  const duJeu = !envoyee && imageDuJeu ? imageDuJeu : null;
  const etat = envoyee
    ? `${changee ? 'Nouvelle image, pas encore enregistrée' : 'Image en ligne'} · ${poidsEnKo(envoyee.image)} Ko`
    : duJeu
      ? image
        ? changee
          ? 'Image du jeu, nouveau cadrage pas encore enregistré'
          : 'Image du jeu, recadrée'
        : changee
          ? 'Image du jeu, cadrage d’origine pas encore enregistré'
          : 'Image du jeu'
      : changee
        ? 'Image retirée, pas encore enregistrée'
        : 'Pas d’image : silhouette et initiales';

  return (
    <View style={styles.bloc}>
      <Etiquette aide="Seulement la place de l’image : le cadre de la carte reste celui de la rareté.">
        Illustration
      </Etiquette>
      <Text style={styles.etat}>{etat}</Text>
      <View style={styles.boutons}>
        <Bouton
          titre={traitement ? 'Préparation…' : envoyee || duJeu ? 'Changer l’image' : 'Choisir une image'}
          variante="violet"
          petit
          desactive={traitement}
          onPress={choisir}
        />
        {envoyee ? (
          <Bouton
            titre={imageDuJeu ? 'Revenir à l’image du jeu' : 'Retirer'}
            variante="discret"
            petit
            onPress={onRetirer}
          />
        ) : duJeu && image ? (
          <Bouton titre="Cadrage d’origine" variante="discret" petit onPress={onRetirer} />
        ) : null}
      </View>
      {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}
      {envoyee ? (
        <ReglageCadrage
          source={{ uri: envoyee.image }}
          cadrage={envoyee}
          parDefaut={CADRAGE_PAR_DEFAUT}
          onCadrage={onCadrage}
          apercus={apercus}
        />
      ) : duJeu ? (
        <ReglageCadrage
          source={duJeu}
          cadrage={image ?? CADRAGE_DU_JEU}
          parDefaut={CADRAGE_DU_JEU}
          onCadrage={onCadrage}
          apercus={apercus}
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
