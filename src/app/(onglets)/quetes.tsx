import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import {
  Bouton,
  EcranDefilant,
  Panneau,
  PastilleIcone,
  Puce,
  RangeeDefilante,
  Surtitre,
  Texte,
  Titre,
} from '../../components/ui';
import { LogoStat } from '../../components/accueil/PastillesStats';
import { Boutique, formaterPieces } from '../../components/boutique/Boutique';
import { PeriodeQuete, Quete } from '../../donnees';
import { estActive, estTerminee, suiviActuel } from '../../quetes/progression';
import { useQuetes } from '../../quetes/QuetesProvider';
import { libelleObjectif } from '../../quetes/objectifs';
import { couleurs, polices } from '../../theme/theme';
import { useMaintenant } from '../../boosters/useJourLocal';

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
  mois: { icone: '☾', rythme: 'Renouvelées chaque mois' },
  evenement: { icone: '✦', rythme: 'Pour un temps limité' },
  unique: { icone: '♛', rythme: 'Une seule fois' },
};

// Icône de chaque objectif, dans la pastille de la quête.
const ICONES: Record<Quete['objectif']['type'], string> = {
  ouvrir_boosters: '✦',
  jouer_combats: '⚔',
  gagner_combats: '♛',
  nouvelles_cartes: '★',
  obtenir_cartes: '◆',
  cartes_differentes: '▦',
  versions: '❖',
  exemplaires_max: '⧉',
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
  const { quetes, suivi, charge, reclamer, reclamerTout } = useQuetes();
  const maintenant = useMaintenant();
  const telephone = useWindowDimensions().width < 640;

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
    <EcranDefilant gap={16}>
      <View style={styles.entete}>
        <Surtitre>Défis et récompenses</Surtitre>
        <Titre>Quêtes</Titre>
      </View>
      <Boutique telephone={telephone} />
      {aRecuperer > 0 ? (
        <Panneau or style={styles.annonce}>
          <PastilleIcone icone="🎁" or taille={40} />
          <Texte style={styles.annonceTexte}>
            {aRecuperer} récompense{aRecuperer > 1 ? 's' : ''} à récupérer
          </Texte>
          <Bouton titre="Tout récupérer" petit onPress={reclamerTout} desactive={!charge} />
        </Panneau>
      ) : null}
      <RangeeDefilante>
        {sections.map((section) => (
          <Puce
            key={section.periode}
            titre={BOUTONS[section.periode]}
            icone={ENTETES[section.periode].icone}
            choisie={section.periode === active}
            pastille={enAttente(section.quetes)}
            onPress={() => setChoisie(section.periode)}
          />
        ))}
      </RangeeDefilante>
      {affichees.map((section) => (
        <View key={section.titre} style={styles.section}>
          {/* Le bouton du haut dit déjà le type : ici, le nom de la section et son rythme. */}
          <View style={styles.sectionTete}>
            <Text style={styles.sectionTitre}>{section.titre}</Text>
            <Text style={styles.rythme}>· {ENTETES[section.periode].rythme.toLowerCase()}</Text>
          </View>
          {section.quetes.map((quete) => {
            const { progression, recompenseRecue } = suiviActuel(suivi, quete, maintenant);
            const terminee = estTerminee(suivi, quete, maintenant);
            const recompense = `+${formaterPieces(quete.recompense.pieces)} tokens`;
            const aRecevoir = terminee && !recompenseRecue;
            const part = Math.min(1, progression / Math.max(1, quete.objectif.nombre));
            return (
              <Panneau key={quete.id} or={aRecevoir} style={[styles.quete, recompenseRecue && styles.recueBord]}>
                <PastilleIcone
                  icone={recompenseRecue ? '✓' : ICONES[quete.objectif.type]}
                  or={aRecevoir}
                  taille={telephone ? 38 : 44}
                />
                <View style={styles.contenu}>
                  <View style={styles.ligne}>
                    <Text style={[styles.nom, telephone && styles.nomPetit, recompenseRecue && styles.nomFini]}>
                      {quete.nom}
                    </Text>
                    <LinearGradient
                      colors={['#FFF1B5', '#F5D98A', '#D8A93B']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.recompense, recompenseRecue && styles.recompenseRecue]}
                    >
                      <View style={styles.recompenseLigne}>
                        <LogoStat icone="tokens" taille={14} />
                        <Text style={styles.recompenseTexte}>{recompense}</Text>
                      </View>
                    </LinearGradient>
                  </View>
                  <Texte doux style={styles.objectif}>
                    {libelleObjectif(quete.objectif)}
                    {quete.periode === 'evenement' ? ` · jusqu'au ${quete.fin}` : ''}
                  </Texte>
                  <View style={styles.ligne}>
                    <View style={styles.jauge}>
                      <LinearGradient
                        colors={recompenseRecue ? ['#338059', couleurs.vert] : [couleurs.orFonce, couleurs.or, couleurs.orClair]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[styles.jaugeRemplie, { width: `${part * 100}%` }]}
                      />
                    </View>
                    <Text style={[styles.compte, recompenseRecue && styles.compteFini]}>
                      {progression}/{quete.objectif.nombre}
                    </Text>
                  </View>
                  {recompenseRecue ? (
                    <Text style={styles.recue}>Récompense reçue ✓</Text>
                  ) : terminee ? (
                    <Bouton titre="Récupérer" petit onPress={() => reclamer(quete.id)} desactive={!charge} style={styles.recuperer} />
                  ) : null}
                </View>
              </Panneau>
            );
          })}
        </View>
      ))}
    </EcranDefilant>
  );
}

const styles = StyleSheet.create({
  entete: {
    gap: 6,
  },
  section: {
    gap: 12,
  },
  sectionTete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  sectionTitre: {
    color: couleurs.orClair,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.7,
    textTransform: 'uppercase',
  },
  rythme: {
    color: couleurs.texteDoux,
    fontSize: 12,
    fontWeight: '500',
  },
  annonce: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  annonceTexte: {
    flex: 1,
    fontSize: 14,
    color: couleurs.orClair,
    fontWeight: '800',
  },
  quete: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  recueBord: {
    borderBottomColor: 'rgba(77,179,122,0.60)',
  },
  contenu: {
    flex: 1,
    gap: 6,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  nom: {
    flex: 1,
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 20,
    lineHeight: 27,
  },
  nomPetit: {
    fontSize: 17,
    lineHeight: 23,
  },
  nomFini: {
    color: couleurs.texteDoux,
  },
  recompense: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    boxShadow: '0px 0px 12px rgba(216,169,59,0.40)',
  },
  recompenseRecue: {
    opacity: 0.6,
  },
  recompenseLigne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  recompenseTexte: {
    color: couleurs.violetFonce,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  objectif: {
    fontSize: 13,
  },
  jauge: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(230,220,238,0.08)',
  },
  jaugeRemplie: {
    height: '100%',
    borderRadius: 3,
    boxShadow: '0px 0px 8px rgba(216,169,59,0.5)',
  },
  compte: {
    color: couleurs.orClair,
    fontSize: 14,
    fontWeight: '800',
    minWidth: 36,
    textAlign: 'right',
  },
  compteFini: {
    color: couleurs.texteDoux,
  },
  recue: {
    color: couleurs.vert,
    fontSize: 13,
    fontWeight: '700',
  },
  recuperer: {
    alignSelf: 'flex-start',
  },
});
