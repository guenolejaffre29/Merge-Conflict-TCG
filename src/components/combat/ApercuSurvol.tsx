// Carte survolée à la souris (PC) : une bulle s'ouvre juste à côté d'elle, avec son nom, sa vie
// et son attaque du moment, le texte de son effet, ses états et sa description, sans qu'on ait
// à cliquer.

import { StyleSheet, Text, View } from 'react-native';

import type { CarteEnJeu, Partie } from '../../combat/partie';
import { couleurs, polices } from '../../theme/theme';
import { etatsDeCarte, infosEnJeu } from './CarteJeu';

const LARGEUR = 260;
const ECART = 10;

type Rect = { x: number; y: number; largeur: number; hauteur: number };

export function ApercuSurvol({
  partie,
  carte,
  ancre,
  zone,
}: {
  partie: Partie;
  carte: CarteEnJeu;
  // Place de la carte survolée, dans le repère du plateau.
  ancre: Rect;
  // Taille du plateau, pour que la bulle n'en sorte pas.
  zone: { largeur: number; hauteur: number };
}) {
  const infos = infosEnJeu(partie, carte);
  if (!infos) return null;
  const etats = etatsDeCarte(partie, carte);
  // À droite de la carte s'il y a la place, sinon à gauche.
  const aDroite = ancre.x + ancre.largeur + ECART + LARGEUR <= zone.largeur - 8;
  const left = aDroite ? ancre.x + ancre.largeur + ECART : Math.max(8, ancre.x - ECART - LARGEUR);
  // Carte du haut de l'écran : bulle alignée sur son haut ; du bas (la main) : sur son bas.
  const enHaut = ancre.y + ancre.hauteur / 2 < zone.hauteur / 2;
  const vertical = enHaut
    ? { top: Math.max(8, ancre.y) }
    : { bottom: Math.max(8, zone.hauteur - (ancre.y + ancre.hauteur)) };
  const blessee = carte.genre === 'personnage' && carte.vie < carte.vieBase;
  return (
    <View
      pointerEvents="none"
      style={[styles.bulle, { left, width: LARGEUR, maxHeight: zone.hauteur - 16 }, vertical]}
      accessibilityLabel={`Infos de ${carte.nom}`}
    >
      <Text style={styles.nom}>{infos.nom}</Text>
      {infos.genre === 'personnage' ? (
        <Text style={styles.stats}>
          ⚔ {infos.attaque ?? 0}
          {'   '}
          <Text style={blessee && styles.blessee}>
            ♥ {infos.vie ?? 0}
            {blessee ? ` / ${carte.vieBase}` : ''}
          </Text>
        </Text>
      ) : (
        <Text style={styles.surtitre}>Sort · {infos.etiquette}</Text>
      )}
      {infos.texte ? (
        <View style={styles.effet}>
          {infos.genre === 'personnage' && infos.etiquette ? (
            <Text style={styles.surtitre}>Effet · {infos.etiquette}</Text>
          ) : null}
          <Text style={styles.texte}>{infos.texte}</Text>
        </View>
      ) : (
        <Text style={styles.doux}>Pas d’effet.</Text>
      )}
      {etats.length > 0 ? <Text style={styles.etats}>{etats.join(' · ')}</Text> : null}
      {infos.description ? <Text style={styles.description}>« {infos.description} »</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bulle: {
    position: 'absolute',
    zIndex: 40,
    gap: 6,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: couleurs.bordOr,
    backgroundColor: 'rgba(22,9,32,0.96)',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  nom: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 17,
  },
  stats: {
    color: couleurs.orClair,
    fontSize: 14,
    fontWeight: '800',
  },
  blessee: {
    color: couleurs.rouge,
  },
  surtitre: {
    color: couleurs.orClair,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  effet: {
    gap: 3,
  },
  texte: {
    color: couleurs.texte,
    fontSize: 13,
    lineHeight: 18,
  },
  doux: {
    color: couleurs.texteDoux,
    fontSize: 12,
  },
  etats: {
    color: couleurs.orClair,
    fontSize: 12,
  },
  description: {
    color: couleurs.texteDoux,
    fontSize: 12,
    fontStyle: 'italic',
    lineHeight: 16,
  },
});
