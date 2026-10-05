// Carte survolée à la souris (PC) : elle s'affiche en grand dans la colonne du journal, avec sa
// vie et son attaque du moment et ses états en toutes lettres, sans qu'on ait à cliquer.

import { StyleSheet, Text, View } from 'react-native';

import type { CarteEnJeu, Partie } from '../../combat/partie';
import { couleurs, polices } from '../../theme/theme';
import { CarteVisuelle, FORMAT_CARTE } from '../carte/CarteVisuelle';
import { etatsDeCarte, infosEnJeu } from './CarteJeu';
import type { Rect } from './disposition';

// Place gardée sous la carte pour ses états.
const HAUTEUR_LEGENDE = 56;

export function ApercuSurvol({
  zone,
  partie,
  carte,
  rarete,
}: {
  zone: Rect;
  partie: Partie;
  carte: CarteEnJeu;
  rarete: string;
}) {
  const infos = infosEnJeu(partie, carte);
  if (!infos) return null;
  const largeur = Math.max(0, Math.min(zone.largeur, (zone.hauteur - HAUTEUR_LEGENDE) / FORMAT_CARTE));
  const etats = etatsDeCarte(partie, carte);
  return (
    <View
      pointerEvents="none"
      style={[styles.zone, { left: zone.x, top: zone.y, width: zone.largeur, height: zone.hauteur }]}
      accessibilityLabel={`Aperçu de ${carte.nom}`}
    >
      <CarteVisuelle carte={infos} rarete={rarete} largeur={largeur} agrandissable={false} />
      {etats.length > 0 ? (
        <Text style={[styles.etats, { width: zone.largeur }]} numberOfLines={3}>
          {etats.join(' · ')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  zone: {
    position: 'absolute',
    alignItems: 'center',
    gap: 8,
    // Cache le journal, qui revient dès que la souris quitte la carte.
    backgroundColor: 'rgba(22,9,32,0.94)',
    borderRadius: 12,
  },
  etats: {
    color: couleurs.orClair,
    fontFamily: polices.titre,
    fontSize: 13,
    textAlign: 'center',
  },
});
