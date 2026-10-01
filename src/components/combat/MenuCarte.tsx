import { Pressable, StyleSheet, Text, View } from 'react-native';

import { couleurs } from '../../theme/theme';
import type { Rect } from './disposition';

export type OptionMenu = {
  libelle: string;
  actif?: boolean;
  onPress: () => void;
};

type Props = {
  // Carte à côté de laquelle le menu s'ouvre, et taille de l'écran de jeu.
  carte: Rect;
  largeurEcran: number;
  hauteurEcran: number;
  // Au-dessus de la main, au milieu (cartes de la main), plutôt qu'à côté de la carte.
  auDessus?: boolean;
  // Côté préféré (vers le bord de l'écran, pour ne pas cacher le milieu du plateau).
  aGauche?: boolean;
  titre: string;
  texte?: string | null;
  note?: string | null;
  options: OptionMenu[];
};

const LARGEUR = 176;
const ECART = 8;

// Petit menu ouvert à côté de la carte touchée : son nom, son effet et ce qu'elle peut faire.
export function MenuCarte({
  carte,
  largeurEcran,
  hauteurEcran,
  auDessus = false,
  aGauche = false,
  titre,
  texte,
  note,
  options,
}: Props) {
  const largeur = Math.min(LARGEUR, largeurEcran - 2 * ECART);
  const borne = (x: number) => Math.max(ECART, Math.min(largeurEcran - largeur - ECART, x));
  const position = auDessus
    ? // Au milieu de l'écran : les places de la salle des profs, sur les bords, restent visibles.
      {
        left: borne(largeurEcran / 2 - largeur / 2),
        bottom: hauteurEcran - carte.y + ECART,
      }
    : {
        left: (() => {
          const droite = carte.x + carte.largeur + ECART;
          const gauche = carte.x - ECART - largeur;
          const tientADroite = droite + largeur <= largeurEcran;
          const tientAGauche = gauche >= 0;
          if (aGauche ? tientAGauche : !tientADroite && tientAGauche) return gauche;
          return tientADroite ? droite : borne(gauche);
        })(),
        top: Math.max(ECART, Math.min(carte.y, hauteurEcran * 0.55)),
      };
  return (
    <View style={[styles.menu, { width: largeur }, position]}>
      <Text style={styles.titre} numberOfLines={2}>
        {titre}
      </Text>
      {texte ? (
        <Text style={styles.texte} numberOfLines={5}>
          {texte}
        </Text>
      ) : null}
      {options.map((option, i) => (
        <Pressable
          key={i}
          onPress={option.onPress}
          style={({ pressed }) => [styles.option, option.actif && styles.optionActive, pressed && styles.appuye]}
        >
          <Text style={[styles.optionTexte, option.actif && styles.optionTexteActive]}>{option.libelle}</Text>
        </Pressable>
      ))}
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  menu: {
    position: 'absolute',
    zIndex: 20,
    gap: 5,
    padding: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(36,16,48,0.97)',
    borderWidth: 1,
    borderColor: couleurs.bordOr,
    boxShadow: '0px 6px 18px rgba(0,0,0,0.55)',
  },
  titre: {
    color: couleurs.orClair,
    fontSize: 13,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  texte: {
    color: couleurs.texte,
    fontSize: 11,
    lineHeight: 14,
  },
  option: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: couleurs.bordOr,
    backgroundColor: couleurs.panneauClair,
  },
  optionActive: {
    backgroundColor: couleurs.or,
    borderColor: couleurs.orClair,
  },
  appuye: {
    opacity: 0.8,
  },
  optionTexte: {
    color: couleurs.texte,
    fontSize: 13,
    fontWeight: '800',
  },
  optionTexteActive: {
    color: couleurs.encre,
  },
  note: {
    color: couleurs.texteDoux,
    fontSize: 11,
    fontStyle: 'italic',
  },
});
