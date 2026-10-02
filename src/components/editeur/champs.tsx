// Champs du formulaire de l'éditeur de cartes : étiquette, texte, puces à choisir, interrupteur.

import { ReactNode } from 'react';
import { KeyboardTypeOptions, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { couleurs } from '../../theme/theme';

export function Etiquette({ children, aide }: { children: ReactNode; aide?: string }) {
  return (
    <View style={styles.etiquette}>
      <Text style={styles.etiquetteTexte}>{children}</Text>
      {aide ? <Text style={styles.aide}>{aide}</Text> : null}
    </View>
  );
}

export function ChampTexte({
  titre,
  aide,
  valeur,
  onChange,
  placeholder,
  multiligne = false,
  clavier,
  largeur,
}: {
  titre: string;
  aide?: string;
  valeur: string;
  onChange: (texte: string) => void;
  placeholder?: string;
  multiligne?: boolean;
  clavier?: KeyboardTypeOptions;
  largeur?: number;
}) {
  return (
    <View style={[styles.champ, largeur !== undefined && { width: largeur }]}>
      <Etiquette aide={aide}>{titre}</Etiquette>
      <TextInput
        style={[styles.saisie, multiligne && styles.multiligne]}
        value={valeur}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={couleurs.texteDoux}
        multiline={multiligne}
        textAlignVertical={multiligne ? 'top' : 'center'}
        keyboardType={clavier}
        autoCorrect={!clavier}
        accessibilityLabel={titre}
      />
    </View>
  );
}

// Puces : une seule choisie (`choisies` d'un élément) ou plusieurs.
export function Puces<T extends string | number | null>({
  titre,
  aide,
  options,
  choisies,
  onChoisir,
}: {
  titre?: string;
  aide?: string;
  options: readonly (readonly [T, string])[];
  choisies: readonly unknown[];
  onChoisir: (valeur: T) => void;
}) {
  return (
    <View style={styles.champ}>
      {titre ? <Etiquette aide={aide}>{titre}</Etiquette> : null}
      <View style={styles.puces}>
        {options.map(([valeur, libelle]) => {
          const active = choisies.includes(valeur);
          return (
            <Pressable
              key={String(valeur)}
              onPress={() => onChoisir(valeur)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.puce, active && styles.puceActive]}
            >
              <Text style={[styles.puceTexte, active && styles.puceTexteActive]}>{libelle}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Interrupteur({
  titre,
  valeur,
  onChange,
}: {
  titre: string;
  valeur: boolean;
  onChange: (valeur: boolean) => void;
}) {
  return (
    <View style={styles.interrupteur}>
      <Text style={styles.interrupteurTexte}>{titre}</Text>
      <Switch
        value={valeur}
        onValueChange={onChange}
        trackColor={{ true: couleurs.or, false: couleurs.panneauClair }}
        thumbColor={couleurs.lavandeClaire}
        accessibilityLabel={titre}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  etiquette: {
    gap: 2,
  },
  etiquetteTexte: {
    color: couleurs.orClair,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  aide: {
    color: couleurs.texteDoux,
    fontSize: 12,
  },
  champ: {
    gap: 6,
  },
  saisie: {
    color: couleurs.texte,
    fontSize: 15,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: 'rgba(22,9,32,0.6)',
  },
  multiligne: {
    minHeight: 80,
  },
  puces: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  puce: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: couleurs.panneau,
  },
  puceActive: {
    borderColor: couleurs.or,
    backgroundColor: couleurs.panneauClair,
  },
  puceTexte: {
    color: couleurs.texteDoux,
    fontSize: 13,
    fontWeight: '700',
  },
  puceTexteActive: {
    color: couleurs.orClair,
  },
  interrupteur: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  interrupteurTexte: {
    flex: 1,
    color: couleurs.texte,
    fontSize: 14,
  },
});
