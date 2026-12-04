import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { DevSettings, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  Brouillon,
  brouillonDePersonnage,
  brouillonDeSort,
  messageErreur,
  nouveauPersonnage,
  nouveauSort,
} from '../../cartesEnLigne/edition';
import { ecouterModifsEnLigne, supprimerModifEnLigne } from '../../cartesEnLigne/enLigne';
import { FormulaireCarte } from '../../components/editeur/FormulaireCarte';
import { LIBELLES_CATEGORIE } from '../../components/carte/infosCarte';
import { Bouton, EcranDefilant, Panneau, Texte, Titre } from '../../components/ui';
import { avecModifs, Donnees, donnees, donneesDuJeu, ModifCarte } from '../../donnees';
import { useCompte } from '../../enLigne/CompteProvider';
import { useEstAdmin } from '../../retours/useEstAdmin';
import { couleurs } from '../../theme/theme';

// Éditeur de cartes, pour les admins (ouvert depuis le Compte) : ajouter ou modifier un personnage
// ou un sort. Les cartes partent dans Firestore et remplacent celles de data/cartes/ au lancement.
export default function Editeur() {
  const { utilisateur } = useCompte();
  const admin = useEstAdmin();
  return utilisateur && admin ? (
    <EditeurAdmin uid={utilisateur.uid} />
  ) : (
    <EcranDefilant>
      <Bouton titre="‹ Compte" variante="discret" onPress={() => router.replace('/compte')} style={styles.retour} />
      <Titre>Éditeur de cartes</Titre>
      <Texte doux>
        {utilisateur
          ? `Ce compte ne peut pas modifier les cartes. Pour l’ajouter, crée dans la console Firebase un document admins/${utilisateur.uid} (vide).`
          : 'Connecte-toi avec un compte admin pour modifier les cartes.'}
      </Texte>
    </EcranDefilant>
  );
}

type Edition = { depart: Brouillon; cle: number };

function EditeurAdmin({ uid }: { uid: string }) {
  const [modifs, setModifs] = useState<ModifCarte[] | null>(null);
  const [erreur, setErreur] = useState(false);
  const [edition, setEdition] = useState<Edition | null>(null);
  // Gardés en revenant à la liste.
  const [genre, setGenre] = useState<'personnage' | 'sort'>('personnage');
  const [recherche, setRecherche] = useState('');

  useEffect(
    () =>
      ecouterModifsEnLigne(
        (liste) => {
          setModifs(liste);
          setErreur(false);
        },
        () => setErreur(true),
      ),
    [],
  );

  const jeu = donneesDuJeu();
  const bilan = modifs ? avecModifs(modifs) : null;
  const base = bilan?.donnees ?? jeu;
  // Le jeu a pris ses cartes au lancement : relancer pour voir les dernières modifications.
  const enRetard =
    bilan !== null &&
    JSON.stringify([donnees().personnages, donnees().sorts]) !== JSON.stringify([base.personnages, base.sorts]);
  const ouvrir = (depart: Brouillon) => setEdition({ depart, cle: Date.now() });

  return (
    <EcranDefilant key={edition ? `edition-${edition.cle}` : 'liste'}>
      <Bouton
        titre={edition ? '‹ Liste des cartes' : '‹ Compte'}
        variante="discret"
        onPress={() => (edition ? setEdition(null) : router.replace('/compte'))}
        style={styles.retour}
      />
      <Titre>Éditeur de cartes</Titre>
      {erreur ? (
        <Text style={styles.erreur}>Lecture des cartes en ligne impossible (règles Firestore publiées ?).</Text>
      ) : modifs === null || bilan === null ? (
        <Texte doux>Chargement…</Texte>
      ) : (
        <>
          {enRetard ? (
            <Panneau or style={styles.bandeau}>
              <Texte>
                Le jeu ouvert ici utilise encore l’ancienne version des cartes. Les joueurs la recevront au prochain
                lancement.
              </Texte>
              <Bouton titre="Relancer le jeu" variante="violet" petit onPress={relancer} />
            </Panneau>
          ) : null}
          {edition ? (
            <FormulaireCarte
              key={edition.cle}
              depart={edition.depart}
              base={base}
              jeu={jeu}
              modifs={modifs}
              uid={uid}
              onFermer={() => setEdition(null)}
            />
          ) : (
            <ListeCartes
              base={base}
              jeu={jeu}
              modifs={modifs}
              rejetees={bilan.rejetees}
              onOuvrir={ouvrir}
              genre={genre}
              onGenre={setGenre}
              recherche={recherche}
              onRecherche={setRecherche}
            />
          )}
        </>
      )}
    </EcranDefilant>
  );
}

function relancer() {
  if (Platform.OS === 'web') window.location.reload();
  else DevSettings.reload();
}

function ListeCartes({
  base,
  jeu,
  modifs,
  rejetees,
  onOuvrir,
  genre,
  onGenre: setGenre,
  recherche,
  onRecherche: setRecherche,
}: {
  base: Donnees;
  jeu: Donnees;
  modifs: ModifCarte[];
  rejetees: { id: string; erreurs: string[] }[];
  onOuvrir: (depart: Brouillon) => void;
  genre: 'personnage' | 'sort';
  onGenre: (genre: 'personnage' | 'sort') => void;
  recherche: string;
  onRecherche: (texte: string) => void;
}) {
  const ids = new Set([...base.personnages, ...base.sorts].map((c) => c.id));
  const dansLeJeu = new Set([...jeu.personnages, ...jeu.sorts].map((c) => c.id));
  const enLigne = new Set(modifs.map((m) => m.id));
  const reservees = new Set(modifs.filter((m) => m.adminsSeulement).map((m) => m.id));
  const rejeteesIds = new Set(rejetees.map((r) => r.id));
  const etat = (id: string) =>
    !enLigne.has(id) || rejeteesIds.has(id)
      ? null
      : `${dansLeJeu.has(id) ? 'Modifiée' : 'Ajoutée'}${reservees.has(id) ? ' · admins' : ''}`;
  const cherche = recherche.trim().toLowerCase();
  const trouve = (nom: string) => cherche === '' || nom.toLowerCase().includes(cherche);
  const raretesParDefaut = base.boosters.raretes.slice(0, 3).map((r) => r.nom);
  // Identifiant provisoire d'une nouvelle carte, remplacé par celui tiré de son nom.
  let provisoire = 'nouvelle-carte';
  for (let n = 2; ids.has(provisoire); n++) provisoire = `nouvelle-carte-${n}`;

  return (
    <>
      <Texte doux>
        Les cartes enregistrées ici partent pour tous les joueurs, ou pour les admins seulement si on le choisit, au
        prochain lancement du jeu. Elles passent les mêmes vérifications que les fichiers de data/.
      </Texte>
      {rejetees.length > 0 ? (
        <Panneau style={styles.rejetees}>
          <Text style={styles.erreurTitre}>Cartes en ligne refusées par le jeu</Text>
          {rejetees.map((r) => (
            <View key={r.id} style={styles.rejetee}>
              <Text style={styles.erreur}>
                {r.id} : {r.erreurs.map(messageErreur).join(' ')}
              </Text>
              <Bouton
                titre="Supprimer la version en ligne"
                variante="discret"
                petit
                onPress={() => supprimerModifEnLigne(r.id).catch(() => {})}
              />
            </View>
          ))}
        </Panneau>
      ) : null}
      <View style={styles.boutons}>
        <Bouton
          titre="+ Nouveau personnage"
          petit
          onPress={() => onOuvrir(nouveauPersonnage(provisoire, raretesParDefaut))}
          style={styles.flex}
        />
        <Bouton
          titre="+ Nouveau sort"
          variante="violet"
          petit
          onPress={() => onOuvrir(nouveauSort(provisoire))}
          style={styles.flex}
        />
      </View>
      <View style={styles.filtres}>
        <Filtre
          actif={genre === 'personnage'}
          titre={`Personnages (${base.personnages.length})`}
          onPress={() => setGenre('personnage')}
        />
        <Filtre actif={genre === 'sort'} titre={`Sorts (${base.sorts.length})`} onPress={() => setGenre('sort')} />
      </View>
      <TextInput
        style={styles.recherche}
        value={recherche}
        onChangeText={setRecherche}
        placeholder="Chercher une carte"
        placeholderTextColor={couleurs.texteDoux}
        accessibilityLabel="Chercher une carte"
      />
      <View style={styles.liste}>
        {genre === 'personnage'
          ? base.personnages
              .filter((p) => trouve(p.nom))
              .map((p) => (
                <Ligne
                  key={p.id}
                  nom={p.nom}
                  detail={`♥ ${p.vie ?? '?'} · ⚔ ${p.attaque ?? '?'} · ${p.raretes.join(', ')}${p.effet?.regle ? '' : p.effet ? ' · effet pas programmé' : ''}`}
                  etat={etat(p.id)}
                  onPress={() => onOuvrir(brouillonDePersonnage(p))}
                />
              ))
          : base.sorts
              .filter((s) => trouve(s.nom))
              .map((s) => (
                <Ligne
                  key={s.id}
                  nom={s.nom}
                  detail={`${LIBELLES_CATEGORIE[s.categorie]}${s.regle ? '' : ' · effet pas programmé'}`}
                  etat={etat(s.id)}
                  onPress={() => onOuvrir(brouillonDeSort(s))}
                />
              ))}
      </View>
    </>
  );
}

function Ligne({
  nom,
  detail,
  etat,
  onPress,
}: {
  nom: string;
  detail: string;
  etat: string | null;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Modifier ${nom}`}
      style={({ pressed }) => [styles.ligne, pressed && styles.appuye]}
    >
      <View style={styles.flex}>
        <Text style={styles.nom}>{nom}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      {etat ? <Text style={styles.etat}>{etat}</Text> : null}
      <Text style={styles.fleche}>›</Text>
    </Pressable>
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
  flex: {
    flex: 1,
  },
  erreur: {
    color: '#F7A8B6',
    fontSize: 13,
  },
  erreurTitre: {
    color: '#F7A8B6',
    fontWeight: '800',
  },
  bandeau: {
    gap: 8,
  },
  rejetees: {
    gap: 8,
    borderColor: 'rgba(208,68,92,0.6)',
  },
  rejetee: {
    gap: 4,
  },
  boutons: {
    flexDirection: 'row',
    gap: 10,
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
  recherche: {
    color: couleurs.texte,
    fontSize: 15,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: 'rgba(22,9,32,0.6)',
  },
  liste: {
    gap: 6,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: couleurs.panneau,
  },
  appuye: {
    opacity: 0.7,
  },
  nom: {
    color: couleurs.texte,
    fontSize: 15,
    fontWeight: '800',
  },
  detail: {
    color: couleurs.texteDoux,
    fontSize: 12,
  },
  etat: {
    color: couleurs.orClair,
    fontSize: 12,
    fontWeight: '800',
  },
  fleche: {
    color: couleurs.texteDoux,
    fontSize: 20,
  },
});
