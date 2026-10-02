import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Bouton, EcranDefilant, Panneau, Texte, Titre } from '../../components/ui';
import { useCompte } from '../../enLigne/CompteProvider';
import { ecouterRetours, marquerLu, supprimerRetour } from '../../retours/enLigne';
import { LIBELLES_RETOUR, Retour } from '../../retours/retours';
import { useEstAdmin } from '../../retours/useEstAdmin';
import { couleurs } from '../../theme/theme';

// Retours envoyés par les joueurs, pour les admins (ouvert depuis le Compte).
export default function Retours() {
  const { utilisateur } = useCompte();
  const admin = useEstAdmin();
  return (
    <EcranDefilant>
      <Bouton titre="‹ Compte" variante="discret" onPress={() => router.replace('/compte')} style={styles.retour} />
      <Titre>Retours des joueurs</Titre>
      {!utilisateur ? (
        <Texte doux>Connecte-toi avec un compte admin pour lire les retours.</Texte>
      ) : !admin ? (
        <Texte doux>
          Ce compte ne peut pas lire les retours. Pour l’ajouter, crée dans la console Firebase un document admins/
          {utilisateur.uid} (vide).
        </Texte>
      ) : (
        <ListeRetours />
      )}
    </EcranDefilant>
  );
}

function ListeRetours() {
  const [retours, setRetours] = useState<Retour[] | null>(null);
  const [erreur, setErreur] = useState(false);
  const [tous, setTous] = useState(false);
  // Retour dont on confirme la suppression.
  const [aSupprimer, setASupprimer] = useState<string | null>(null);

  useEffect(
    () =>
      ecouterRetours(
        (liste) => {
          setRetours(liste);
          setErreur(false);
        },
        () => setErreur(true),
      ),
    [],
  );

  if (erreur) return <Texte style={styles.erreur}>Lecture des retours impossible (règles Firestore publiées ?).</Texte>;
  if (retours === null) return <Texte doux>Chargement…</Texte>;
  const nonLus = retours.filter((r) => !r.lu);
  const affiches = tous ? retours : nonLus;

  return (
    <>
      <View style={styles.filtres}>
        <Filtre actif={!tous} titre={`Non lus (${nonLus.length})`} onPress={() => setTous(false)} />
        <Filtre actif={tous} titre={`Tous (${retours.length})`} onPress={() => setTous(true)} />
      </View>
      {affiches.length === 0 ? (
        <Texte doux>{tous ? 'Aucun retour pour l’instant.' : 'Tout est lu.'}</Texte>
      ) : (
        affiches.map((r) => (
          <Panneau key={r.id} or={!r.lu} style={[styles.carte, r.lu && styles.lu]}>
            <View style={styles.enTete}>
              <Text style={styles.type}>
                {LIBELLES_RETOUR[r.type].icone} {LIBELLES_RETOUR[r.type].nom}
              </Text>
              <Texte doux style={styles.petit}>
                {r.date
                  ? new Date(r.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
                  : 'à l’instant'}
              </Texte>
            </View>
            <Texte>{r.texte}</Texte>
            <Texte doux style={styles.petit}>
              {r.pseudo ?? (r.uid ? 'Joueur connecté sans pseudo' : 'Anonyme')} · onglet {r.onglet || '?'} · version{' '}
              {r.version || '?'} · {r.appareil || 'appareil inconnu'}
            </Texte>
            <View style={styles.boutons}>
              <Bouton
                titre={r.lu ? 'Marquer non lu' : 'Marquer lu'}
                variante="violet"
                petit
                onPress={() => marquerLu(r.id, !r.lu).catch(() => setErreur(true))}
              />
              {aSupprimer === r.id ? (
                <>
                  <Bouton
                    titre="Confirmer"
                    variante="danger"
                    petit
                    onPress={() => {
                      setASupprimer(null);
                      supprimerRetour(r.id).catch(() => setErreur(true));
                    }}
                  />
                  <Bouton titre="Garder" variante="discret" petit onPress={() => setASupprimer(null)} />
                </>
              ) : (
                <Bouton titre="Supprimer" variante="discret" petit onPress={() => setASupprimer(r.id)} />
              )}
            </View>
          </Panneau>
        ))
      )}
    </>
  );
}

function Filtre({ actif, titre, onPress }: { actif: boolean; titre: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: actif }}
      style={[styles.filtre, actif && styles.filtreActif]}
    >
      <Text style={[styles.filtreTexte, actif && styles.filtreTexteActif]}>{titre}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  retour: {
    alignSelf: 'flex-start',
  },
  erreur: {
    color: '#F7A8B6',
  },
  filtres: {
    flexDirection: 'row',
    gap: 8,
  },
  filtre: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: couleurs.panneau,
  },
  filtreActif: {
    borderColor: couleurs.or,
    backgroundColor: couleurs.panneauClair,
  },
  filtreTexte: {
    color: couleurs.texteDoux,
    fontWeight: '800',
  },
  filtreTexteActif: {
    color: couleurs.orClair,
  },
  carte: {
    gap: 6,
  },
  lu: {
    opacity: 0.7,
  },
  enTete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  type: {
    color: couleurs.orClair,
    fontSize: 15,
    fontWeight: '900',
  },
  petit: {
    fontSize: 12,
  },
  boutons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
