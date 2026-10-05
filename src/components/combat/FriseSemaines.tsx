// Frise du semestre, dans la barre du tour : un point par semaine, rempli une fois la semaine
// passée, cerclé d'or pour la semaine en cours ; les semaines du calendrier universitaire sont
// en couleur. La dernière semaine est celle des partiels (ou de la mort subite, 💀).

import { StyleSheet, Text, View } from 'react-native';

import { couleurs } from '../../theme/theme';

// Couleur des semaines à événement (celle du calendrier).
export const COULEUR_EVENEMENT = '#5BB8E8';

type Props = {
  semaine: number;
  semaines: number;
  // Semaines où un événement du calendrier a lieu, avec son nom.
  evenements: { semaine: number; nom: string }[];
  mortSubite: boolean;
  // Points plus petits (téléphone).
  compact?: boolean;
};

export function FriseSemaines({ semaine, semaines, evenements, mortSubite, compact = false }: Props) {
  const taille = compact ? 7 : 9;
  const ecart = compact ? 3 : 5;
  const finie = semaine > semaines || (mortSubite && semaine >= semaines);
  return (
    <View
      style={[styles.frise, { gap: ecart }]}
      accessibilityLabel={`Semaine ${Math.min(semaine, semaines)} sur ${semaines}${
        mortSubite ? ', mort subite à la dernière' : ', partiels à la dernière'
      }`}
    >
      {Array.from({ length: semaines - 1 }, (_, i) => {
        const numero = i + 1;
        const evenement = evenements.find((e) => e.semaine === numero);
        const passee = numero < semaine;
        const enCours = numero === semaine;
        const couleur = evenement ? COULEUR_EVENEMENT : couleurs.lavande;
        const d = enCours ? taille + 4 : taille;
        return (
          <View
            key={numero}
            accessibilityLabel={`Semaine ${numero}${evenement ? ` : ${evenement.nom}` : ''}`}
            style={[
              styles.point,
              {
                width: d,
                height: d,
                borderRadius: d / 2,
                borderColor: enCours ? couleurs.or : couleur,
                backgroundColor: passee || enCours ? couleur : 'transparent',
                opacity: passee ? 0.55 : 1,
              },
              enCours && styles.enCours,
            ]}
          />
        );
      })}
      {/* Dernière semaine : les partiels, ou la mort subite. */}
      <View
        style={[
          styles.fin,
          { height: taille + 6, paddingHorizontal: compact ? 4 : 6 },
          mortSubite && styles.finMortSubite,
          finie && (mortSubite ? styles.finMortSubiteActive : styles.finActive),
        ]}
      >
        <Text style={[styles.finTexte, { fontSize: compact ? 9 : 10 }]}>
          {mortSubite ? (compact ? '💀' : '💀 S' + semaines) : compact ? 'P' : 'Partiels'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frise: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  point: {
    borderWidth: 1.5,
  },
  enCours: {
    borderWidth: 2,
    shadowColor: couleurs.or,
    shadowOpacity: 0.8,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },
  fin: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: couleurs.bordOr,
    justifyContent: 'center',
  },
  finActive: {
    borderColor: couleurs.or,
    backgroundColor: 'rgba(216,169,59,0.25)',
  },
  finMortSubite: {
    borderColor: 'rgba(208,68,92,0.6)',
  },
  finMortSubiteActive: {
    borderColor: couleurs.rouge,
    backgroundColor: 'rgba(208,68,92,0.3)',
  },
  finTexte: {
    color: couleurs.orClair,
    fontWeight: '800',
  },
});
