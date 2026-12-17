// Succès : déblocage automatique avec une bannière, et liste des succès (Compte, page d'un ami).

import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { donnees } from '../donnees';
import { aDebloquer, avancee, EtatSucces, StatistiquesSucces } from '../succes/succes';
import { useSucces } from '../succes/SuccesProvider';
import { useStatistiquesSucces } from '../succes/useStatistiquesSucces';
import { couleurs, degrades } from '../theme/theme';
import { PremierPlan } from './PremierPlan';
import { BarreProgression, Panneau, Texte } from './ui';

// Durée d'affichage de la bannière d'un succès débloqué.
const DUREE_BANNIERE = 4000;

// Débloque les succès atteints et les annonce en haut de l'écran. À placer une fois, sous tous les fournisseurs.
export function SuccesAutomatiques() {
  const { succes } = donnees();
  const { etat, aJour, debloquer, nouveaux, oublierNouveaux } = useSucces();
  const { stats, pret } = useStatistiquesSucces();
  const { top } = useSafeAreaInsets();
  const atteints = aJour && pret ? aDebloquer(succes, etat, stats).map((s) => s.id) : [];
  const cle = atteints.join(',');

  useEffect(() => {
    if (cle) debloquer(cle.split(','));
  }, [cle, debloquer]);

  useEffect(() => {
    if (nouveaux.length === 0) return;
    const minuteur = setTimeout(oublierNouveaux, DUREE_BANNIERE);
    return () => clearTimeout(minuteur);
  }, [nouveaux, oublierNouveaux]);

  if (nouveaux.length === 0) return null;
  const premier = succes.find((s) => s.id === nouveaux[0]);
  // Au premier plan : devant le bandeau du jeu et l'écran d'ouverture des boosters.
  return (
    <PremierPlan>
      <View style={[styles.banniere, { top: top + 10 }]}>
        <LinearGradient colors={degrades.or} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banniereFond}>
          <Text style={styles.trophee}>🏆</Text>
          <View style={styles.banniereTexte}>
            <Text style={styles.banniereTitre}>
              {nouveaux.length > 1 ? `${nouveaux.length} succès débloqués !` : 'Succès débloqué !'}
            </Text>
            <Text style={styles.banniereNom} numberOfLines={1}>
              {nouveaux.length > 1
                ? nouveaux.map((id) => succes.find((s) => s.id === id)?.nom ?? id).join(', ')
                : (premier?.nom ?? '')}
            </Text>
          </View>
        </LinearGradient>
      </View>
    </PremierPlan>
  );
}

// Tous les succès, débloqués en or, les autres avec leur avancée (sans `stats` : seulement les débloqués).
// Avec `limite`, les derniers débloqués d'abord puis les plus avancés.
export function ListeSucces({
  etat,
  stats,
  limite,
}: {
  etat: Pick<EtatSucces, 'debloques'>;
  stats?: StatistiquesSucces;
  limite?: number;
}) {
  const { succes } = donnees();
  const debloques = new Map(etat.debloques.map((d) => [d.id, d.date]));
  const ordre = (id: string) => etat.debloques.findIndex((d) => d.id === id);
  const part = (s: (typeof succes)[number]) => {
    if (!stats) return 0;
    const { valeur, objectif } = avancee(s, stats);
    return valeur / objectif;
  };
  const tries =
    limite === undefined
      ? succes
      : [
          ...succes.filter((s) => debloques.has(s.id)).sort((a, b) => ordre(b.id) - ordre(a.id)),
          ...succes.filter((s) => !debloques.has(s.id)).sort((a, b) => part(b) - part(a)),
        ];
  const liste = (stats ? tries : tries.filter((s) => debloques.has(s.id))).slice(0, limite);
  if (liste.length === 0) return <Texte doux>Aucun succès pour l’instant.</Texte>;
  return (
    <View style={styles.liste}>
      {liste.map((s) => {
        const fait = debloques.has(s.id);
        // Date vide pour les succès d'un ami : on ne connaît que leur nom.
        const date = debloques.get(s.id);
        // Un succès caché ne montre ni son nom, ni son texte, ni son avancée avant d'être débloqué.
        const cache = s.cache === true && !fait;
        const progres = stats && !fait && !cache ? avancee(s, stats) : null;
        return (
          <Panneau key={s.id} or={fait} style={[styles.succes, !fait && styles.verrouille]}>
            <Text style={styles.icone}>{fait ? '🏆' : cache ? '❔' : '🔒'}</Text>
            <View style={styles.contenu}>
              <Text style={[styles.nom, fait && styles.nomOr]}>{cache ? 'Succès caché' : s.nom}</Text>
              <Texte doux style={styles.texte}>
                {cache ? 'Continue à jouer pour le découvrir.' : s.texte}
              </Texte>
              {date ? (
                <Texte doux style={styles.date}>
                  Débloqué le{' '}
                  {new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                </Texte>
              ) : null}
              {progres && progres.objectif > 1 ? (
                <View style={styles.progres}>
                  <View style={styles.barre}>
                    <BarreProgression valeur={progres.valeur} max={progres.objectif} />
                  </View>
                  <Texte doux style={styles.date}>
                    {progres.valeur}/{progres.objectif}
                  </Texte>
                </View>
              ) : null}
            </View>
          </Panneau>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  banniere: {
    position: 'absolute',
    pointerEvents: 'none',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  banniereFond: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    boxShadow: '0px 6px 18px rgba(0,0,0,0.45)',
  },
  trophee: {
    fontSize: 30,
  },
  banniereTexte: {
    flex: 1,
    gap: 2,
  },
  banniereTitre: {
    color: couleurs.encre,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  banniereNom: {
    color: couleurs.encre,
    fontSize: 17,
    fontWeight: '800',
  },
  liste: {
    gap: 8,
  },
  succes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  verrouille: {
    opacity: 0.75,
  },
  icone: {
    fontSize: 24,
  },
  contenu: {
    flex: 1,
    gap: 2,
  },
  nom: {
    color: couleurs.texte,
    fontSize: 16,
    fontWeight: '800',
  },
  nomOr: {
    color: couleurs.orClair,
  },
  texte: {
    fontSize: 13,
  },
  date: {
    fontSize: 12,
  },
  progres: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  barre: {
    flex: 1,
  },
});
