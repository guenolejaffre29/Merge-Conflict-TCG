import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  BarreProgression,
  Bouton,
  EcranDefilant,
  Panneau,
  Pastille,
  SousTitre,
  Texte,
  Titre,
} from '../../components/ui';
import { donnees, PeriodeQuete, Quete } from '../../donnees';
import { estActive, estTerminee, suiviActuel } from '../../quetes/progression';
import { useQuetes } from '../../quetes/QuetesProvider';
import { couleurs } from '../../theme/theme';

const TITRES: Record<PeriodeQuete, string> = {
  jour: 'Quêtes du jour',
  semaine: 'Quêtes de la semaine',
  mois: 'Quêtes du mois',
  evenement: 'Événements',
  unique: 'Objectifs',
};

// Icône et rythme de renouvellement de chaque section.
const ENTETES: Record<PeriodeQuete, { icone: string; rythme: string }> = {
  jour: { icone: '☀', rythme: 'Renouvelées chaque jour' },
  semaine: { icone: '◷', rythme: 'Renouvelées chaque lundi' },
  mois: { icone: '◐', rythme: 'Renouvelées chaque mois' },
  evenement: { icone: '✦', rythme: 'Pour un temps limité' },
  unique: { icone: '♛', rythme: 'Une seule fois' },
};

const OBJECTIFS: Record<Quete['objectif']['type'], string> = {
  ouvrir_boosters: 'Ouvrir des boosters',
  jouer_combats: 'Jouer des combats',
  gagner_combats: 'Gagner des combats',
  cartes_differentes: 'Posséder des cartes différentes',
};

// Nom court de chaque type, sur les boutons du haut.
const BOUTONS: Record<PeriodeQuete, string> = {
  jour: 'Jour',
  semaine: 'Semaine',
  mois: 'Mois',
  evenement: 'Événements',
  unique: 'Objectifs',
};

export default function Quetes() {
  const { quetes } = donnees();
  const { suivi, charge, reclamer, reclamerTout } = useQuetes();
  const maintenant = new Date();

  const sections = (Object.keys(TITRES) as PeriodeQuete[])
    .map((periode) => ({
      periode,
      titre: TITRES[periode],
      quetes: quetes.filter((q) => q.periode === periode && estActive(q, maintenant)),
    }))
    .filter((section) => section.quetes.length > 0);

  const enAttente = (liste: Quete[]) =>
    liste.filter((q) => estTerminee(suivi, q, maintenant) && !suiviActuel(suivi, q, maintenant).recompenseRecue)
      .length;
  const aRecuperer = enAttente(sections.flatMap((section) => section.quetes));

  // Un bouton par type de quête en haut ; on ne voit que les quêtes du type choisi.
  const [choisie, setChoisie] = useState<PeriodeQuete>('jour');
  const visibles = sections.filter((section) => section.periode === choisie);
  const affichees = visibles.length > 0 ? visibles : sections.slice(0, 1);
  const active = affichees[0]?.periode;

  return (
    <EcranDefilant>
      <Titre>Quêtes</Titre>
      {aRecuperer > 0 ? (
        <Panneau or style={styles.annonce}>
          <View style={styles.annonceLigne}>
            <Text style={styles.annonceIcone}>🎁</Text>
            <Texte style={styles.annonceTexte}>
              {aRecuperer} récompense{aRecuperer > 1 ? 's' : ''} à récupérer
            </Texte>
          </View>
          <Bouton titre="Tout récupérer" onPress={reclamerTout} desactive={!charge} />
        </Panneau>
      ) : null}
      <View style={styles.boutons}>
        {sections.map((section) => {
          const attente = enAttente(section.quetes);
          const selectionne = section.periode === active;
          return (
            <Pressable
              key={section.periode}
              onPress={() => setChoisie(section.periode)}
              accessibilityRole="tab"
              accessibilityState={{ selected: selectionne }}
              style={[styles.bouton, selectionne && styles.boutonActif]}
            >
              <Text style={[styles.boutonIcone, selectionne && styles.boutonTexteActif]}>
                {ENTETES[section.periode].icone}
              </Text>
              <Text style={[styles.boutonTexte, selectionne && styles.boutonTexteActif]}>
                {BOUTONS[section.periode]}
              </Text>
              {attente > 0 ? (
                <View style={styles.boutonPastille}>
                  <Text style={styles.boutonPastilleTexte}>{attente}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {affichees.map((section) => (
        <View key={section.titre} style={styles.section}>
          <View style={styles.entete}>
            <View style={styles.pictogramme}>
              <Text style={styles.pictogrammeTexte}>{ENTETES[section.periode].icone}</Text>
            </View>
            <View style={styles.enteteTexte}>
              <SousTitre>{section.titre}</SousTitre>
              <Texte doux style={styles.rythme}>
                {ENTETES[section.periode].rythme}
              </Texte>
            </View>
          </View>
          {section.quetes.map((quete) => {
            const { progression, recompenseRecue } = suiviActuel(suivi, quete, maintenant);
            const terminee = estTerminee(suivi, quete, maintenant);
            const recompense = `${quete.recompense.boosters} booster${quete.recompense.boosters > 1 ? 's' : ''}`;
            return (
              <Panneau key={quete.id} or={terminee && !recompenseRecue} style={recompenseRecue && styles.finie}>
                <View style={styles.ligne}>
                  <Text style={styles.nom}>{quete.nom}</Text>
                  <Pastille or>{`+ ${recompense}`}</Pastille>
                </View>
                <Texte doux>
                  {OBJECTIFS[quete.objectif.type]}
                  {quete.periode === 'evenement' ? ` · jusqu'au ${quete.fin}` : ''}
                </Texte>
                <View style={styles.ligne}>
                  <View style={styles.barre}>
                    <BarreProgression valeur={progression} max={quete.objectif.nombre} />
                  </View>
                  <Text style={styles.compte}>
                    {progression}/{quete.objectif.nombre}
                  </Text>
                </View>
                {recompenseRecue ? (
                  <Texte style={styles.recue}>Récompense reçue ✓</Texte>
                ) : terminee ? (
                  <Bouton titre="Récupérer" onPress={() => reclamer(quete.id)} desactive={!charge} />
                ) : null}
              </Panneau>
            );
          })}
        </View>
      ))}
    </EcranDefilant>
  );
}

const styles = StyleSheet.create({
  boutons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bouton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: couleurs.nuitClaire,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  boutonActif: {
    backgroundColor: 'rgba(216,169,59,0.16)',
    borderColor: couleurs.bordOr,
  },
  boutonIcone: {
    color: couleurs.texteDoux,
    fontSize: 14,
  },
  boutonTexte: {
    color: couleurs.texteDoux,
    fontWeight: '800',
    fontSize: 13,
  },
  boutonTexteActif: {
    color: couleurs.orClair,
  },
  boutonPastille: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: couleurs.or,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutonPastilleTexte: {
    color: couleurs.encre,
    fontSize: 11,
    fontWeight: '900',
  },
  section: {
    gap: 10,
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pictogramme: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: couleurs.nuitClaire,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pictogrammeTexte: {
    color: couleurs.orClair,
    fontSize: 18,
  },
  enteteTexte: {
    flex: 1,
  },
  rythme: {
    fontSize: 12,
  },
  annonce: {
    gap: 10,
  },
  annonceLigne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  annonceIcone: {
    fontSize: 22,
  },
  annonceTexte: {
    flex: 1,
    color: couleurs.orClair,
    fontWeight: '800',
  },
  finie: {
    opacity: 0.6,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nom: {
    flex: 1,
    color: couleurs.texte,
    fontSize: 16,
    fontWeight: '800',
  },
  barre: {
    flex: 1,
  },
  compte: {
    color: couleurs.orClair,
    fontWeight: '800',
    minWidth: 44,
    textAlign: 'right',
  },
  recue: {
    color: couleurs.vert,
    fontWeight: '700',
  },
});
