import { Pressable, StyleSheet, Text, View } from 'react-native';

import { aEtat, CarteEnJeu, Partie } from '../../combat/partie';

type Props = {
  partie: Partie;
  carte: CarteEnJeu;
  // Texte de l'effet tel qu'écrit dans les données (null s'il n'est pas encore écrit).
  texteEffet: string | null;
  // Vrai si la vie et l'attaque sont les valeurs d'essai de data/regles.json.
  essai: boolean;
  selectionnee?: boolean;
  onPress?: () => void;
};

// Une carte pendant une partie : nom, vie, attaque, effet et états en cours.
export function CarteJeu({ partie, carte, texteEffet, essai, selectionnee, onPress }: Props) {
  const etats = [
    aEtat(partie, carte, 'endormie') && 'ne peut pas attaquer',
    aEtat(partie, carte, 'immunisee') && 'immunisée',
    aEtat(partie, carte, 'sans_effet') && 'effet bloqué',
    aEtat(partie, carte, 'condamnee') && 'condamnée',
    carte.aAttaque && 'a attaqué',
    carte.genre === 'personnage' && carte.effetUtilise && 'effet utilisé',
  ].filter(Boolean);
  const effet = carte.genre === 'sort' ? texteEffet : carte.nomEffet && `${carte.nomEffet}${texteEffet ? ` : ${texteEffet}` : ''}`;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={[styles.carte, carte.genre === 'sort' && styles.sort, selectionnee && styles.selectionnee]}
    >
      <Text style={styles.nom} numberOfLines={2}>
        {carte.nom}
      </Text>
      {carte.genre === 'personnage' ? (
        <Text style={styles.stats}>
          Vie {carte.vie} · Att {carte.attaque}
          {essai ? <Text style={styles.essai}> (essai)</Text> : null}
        </Text>
      ) : (
        <Text style={styles.stats}>Sort</Text>
      )}
      {effet ? (
        <Text style={styles.effet} numberOfLines={4}>
          {effet}
        </Text>
      ) : null}
      {effet && !carte.regle ? <Text style={styles.etats}>effet pas encore programmé</Text> : null}
      {etats.length > 0 ? <Text style={styles.etats}>{etats.join(', ')}</Text> : null}
    </Pressable>
  );
}

// Place vide de la salle de classe.
export function PlaceVide({ numero }: { numero: number }) {
  return (
    <View style={[styles.carte, styles.vide]}>
      <Text style={styles.videTexte}>Place {numero}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: {
    width: 112,
    minHeight: 96,
    padding: 6,
    gap: 2,
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 6,
    backgroundColor: '#fff',
  },
  sort: {
    backgroundColor: '#eef3ff',
  },
  selectionnee: {
    borderColor: '#1a5fd0',
    borderWidth: 3,
  },
  vide: {
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videTexte: {
    color: '#999',
  },
  nom: {
    fontWeight: 'bold',
    fontSize: 13,
  },
  stats: {
    fontSize: 12,
  },
  essai: {
    color: '#a05a00',
    fontStyle: 'italic',
  },
  effet: {
    fontSize: 11,
    color: '#444',
  },
  etats: {
    fontSize: 11,
    color: '#b00020',
  },
});
