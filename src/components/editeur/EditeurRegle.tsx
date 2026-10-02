// Effet programmé d'une carte dans l'éditeur : le type d'effet, puis ses champs (valeurs, cible…)
// et les options communes. Les listes d'effets (au hasard, plusieurs, au choix) s'écrivent en JSON.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  BrouillonRegle,
  changerType,
  avecOption,
  LIBELLES_CHAMPS,
  LIBELLES_CIBLES,
  LIBELLES_EFFETS,
  nombreSaisi,
  TYPES_EFFET,
} from '../../cartesEnLigne/edition';
import { Cible, CIBLES_CARTE, FORMES, Forme, ZONES } from '../../donnees';
import { couleurs } from '../../theme/theme';
import { ChampTexte, Etiquette, Interrupteur, Puces } from './champs';

const CAMPS = [
  ['soi', 'Soi'],
  ['adverse', 'Adversaire'],
] as const;
const QUAND = [
  ['maintenant', 'Maintenant'],
  ['prochain_tour', 'Au prochain tour'],
] as const;
const cibles = (liste: readonly Cible[]) => liste.map((c) => [c, LIBELLES_CIBLES[c]] as const);

export function EditeurRegle({
  regle,
  onChange,
  personnage,
}: {
  regle: BrouillonRegle | null;
  onChange: (regle: BrouillonRegle | null) => void;
  // Les options « à chaque tour » ne valent que pour un effet de personnage.
  personnage: boolean;
}) {
  const [ouverte, setOuverte] = useState(false);
  const choisir = (nouvelle: BrouillonRegle | null) => {
    onChange(nouvelle);
    setOuverte(false);
  };
  return (
    <View style={styles.bloc}>
      <Etiquette aide="Ce que fait la carte en partie. Sans effet programmé, elle ne peut pas le jouer.">
        Effet programmé
      </Etiquette>
      <Pressable
        onPress={() => setOuverte(!ouverte)}
        accessibilityRole="button"
        accessibilityLabel="Choisir le type d’effet"
        style={styles.choix}
      >
        <View style={styles.flex}>
          <Text style={styles.choixNom}>{regle ? LIBELLES_EFFETS[regle.type].nom : 'Pas encore programmé'}</Text>
          <Text style={styles.choixAide}>
            {regle ? LIBELLES_EFFETS[regle.type].aide : 'Touche pour choisir ce que fait la carte.'}
          </Text>
        </View>
        <Text style={styles.fleche}>{ouverte ? '▴' : '▾'}</Text>
      </Pressable>
      {ouverte ? (
        <View style={styles.liste}>
          <OptionType
            nom="Pas encore programmé"
            aide="La carte ne joue pas son effet"
            active={!regle}
            onPress={() => choisir(null)}
          />
          {TYPES_EFFET.map((type) => (
            <OptionType
              key={type}
              nom={LIBELLES_EFFETS[type].nom}
              aide={LIBELLES_EFFETS[type].aide}
              active={regle?.type === type}
              onPress={() => choisir(changerType(regle, type))}
            />
          ))}
        </View>
      ) : null}
      {regle ? <ChampsRegle key={regle.type} regle={regle} onChange={onChange} personnage={personnage} /> : null}
    </View>
  );
}

function OptionType({
  nom,
  aide,
  active,
  onPress,
}: {
  nom: string;
  aide: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.option, active && styles.optionActive]}
    >
      <Text style={[styles.optionNom, active && styles.optionNomActif]}>{nom}</Text>
      <Text style={styles.optionAide}>{aide}</Text>
    </Pressable>
  );
}

function ChampsRegle({
  regle,
  onChange,
  personnage,
}: {
  regle: BrouillonRegle;
  onChange: (regle: BrouillonRegle) => void;
  personnage: boolean;
}) {
  const changer = (champ: string, valeur: unknown) => onChange({ ...regle, [champ]: valeur });
  return (
    <View style={styles.champs}>
      {Object.entries(FORMES[regle.type]).map(([champ, forme]) => (
        <ChampRegle key={champ} champ={champ} forme={forme} valeur={regle[champ]} onChange={(v) => changer(champ, v)} />
      ))}
      <ChampTexte
        titre="Coût en actions"
        aide="Vide : 1 action."
        valeur={regle.cout === undefined ? '' : String(regle.cout)}
        onChange={(t) => onChange(avecOption(regle, 'cout', nombreSaisi(t)))}
        placeholder="1"
        clavier="number-pad"
        largeur={160}
      />
      <Interrupteur
        titre="La carte part au licenciement après son effet"
        valeur={regle.puis_meurt === true}
        onChange={(v) => onChange(avecOption(regle, 'puis_meurt', v))}
      />
      <Interrupteur
        titre="Seulement si la salle de classe adverse est pleine"
        valeur={regle.condition === 'salle_de_classe_adverse_pleine'}
        onChange={(v) => onChange(avecOption(regle, 'condition', v ? 'salle_de_classe_adverse_pleine' : null))}
      />
      {personnage ? (
        <Interrupteur
          titre="Resservir à chaque tour (au lieu d’une fois par partie)"
          valeur={regle.chaque_tour === true}
          onChange={(v) => onChange(avecOption(regle, 'chaque_tour', v))}
        />
      ) : null}
    </View>
  );
}

function ChampRegle({
  champ,
  forme,
  valeur,
  onChange,
}: {
  champ: string;
  forme: Forme;
  valeur: unknown;
  onChange: (valeur: unknown) => void;
}) {
  const titre = LIBELLES_CHAMPS[champ] ?? champ;
  switch (forme) {
    case 'entier':
    case 'entier_non_nul':
    case 'entier_positif':
      return (
        <ChampTexte
          titre={titre}
          aide={forme === 'entier_non_nul' ? 'Négatif pour un malus.' : undefined}
          valeur={valeur === null || valeur === undefined ? '' : String(valeur)}
          onChange={(t) => onChange(nombreSaisi(t))}
          clavier="numbers-and-punctuation"
          largeur={160}
        />
      );
    case 'camp':
      return <Puces titre={titre} options={CAMPS} choisies={[valeur as string]} onChoisir={onChange} />;
    case 'quand':
      return <Puces titre={titre} options={QUAND} choisies={[valeur as string]} onChoisir={onChange} />;
    case 'cible':
      return (
        <Puces
          titre={titre}
          aide="Les cibles « une carte » se choisissent en jouant ; les autres touchent un groupe."
          options={cibles([...CIBLES_CARTE, ...ZONES])}
          choisies={[valeur as Cible]}
          onChoisir={onChange}
        />
      );
    case 'cible_carte':
      return <Puces titre={titre} options={cibles(CIBLES_CARTE)} choisies={[valeur as Cible]} onChoisir={onChange} />;
    case 'liste':
      return <ChampListe titre={titre} valeur={valeur} onChange={onChange} />;
  }
}

// Liste d'effets en JSON ; le texte reste tel quel tant qu'il n'est pas du JSON valide.
function ChampListe({
  titre,
  valeur,
  onChange,
}: {
  titre: string;
  valeur: unknown;
  onChange: (valeur: unknown) => void;
}) {
  const [texte, setTexte] = useState(() =>
    Array.isArray(valeur) ? JSON.stringify(valeur, null, 2) : String(valeur ?? ''),
  );
  const [illisible, setIllisible] = useState(false);
  return (
    <View style={styles.champs}>
      <ChampTexte
        titre={titre}
        aide={
          'Au moins 2 effets, en JSON comme dans data/cartes/, par exemple [{ "type": "moyenne", "valeur": 1, "joueur": "soi" }, { "type": "piocher", "nombre": 1 }]'
        }
        valeur={texte}
        onChange={(t) => {
          setTexte(t);
          try {
            onChange(JSON.parse(t));
            setIllisible(false);
          } catch {
            onChange(t);
            setIllisible(true);
          }
        }}
        multiligne
        clavier="ascii-capable"
      />
      {illisible ? <Text style={styles.erreur}>Ce n’est pas du JSON valide.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: {
    gap: 8,
  },
  flex: {
    flex: 1,
  },
  choix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: couleurs.bordOr,
    backgroundColor: couleurs.panneauClair,
  },
  choixNom: {
    color: couleurs.orClair,
    fontSize: 15,
    fontWeight: '800',
  },
  choixAide: {
    color: couleurs.texteDoux,
    fontSize: 12,
  },
  fleche: {
    color: couleurs.orClair,
    fontSize: 16,
  },
  liste: {
    gap: 4,
    padding: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: 'rgba(22,9,32,0.6)',
  },
  option: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  optionActive: {
    backgroundColor: couleurs.panneauClair,
  },
  optionNom: {
    color: couleurs.texte,
    fontSize: 14,
    fontWeight: '700',
  },
  optionNomActif: {
    color: couleurs.orClair,
  },
  optionAide: {
    color: couleurs.texteDoux,
    fontSize: 12,
  },
  champs: {
    gap: 10,
  },
  erreur: {
    color: '#F7A8B6',
    fontSize: 12,
    fontWeight: '700',
  },
});
