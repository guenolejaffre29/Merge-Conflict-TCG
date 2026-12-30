import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { nomJoueur } from '../../amis/amis';
import { useAmis } from '../../amis/AmisProvider';
import { Collection, lignesParRarete, nombreExemplaires } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { Avatar } from '../../components/Avatar';
import { infosCarte } from '../../components/carte/infosCarte';
import { ApercuEchange, EchangesEnCours } from '../../components/Echanges';
import { ListeSucces } from '../../components/Succes';
import { Bouton, EcranDefilant, Panneau, Pastille, SousTitre, Texte, Titre } from '../../components/ui';
import { Vitrine } from '../../components/Vitrine';
import { donnees } from '../../donnees';
import type { CarteEchangee } from '../../echanges/echanges';
import { useEchanges } from '../../echanges/EchangesProvider';
import { useCollectionAmi } from '../../echanges/useCollectionAmi';
import { useCombatEnRodage } from '../../combat/rodage';
import { usePartiesEnLigne } from '../../partiesEnLigne/PartiesEnLigneProvider';
import { couleurs, estRareteOr } from '../../theme/theme';

// Profil d'un ami, ouvert depuis la liste d'amis de l'onglet Compte.
export default function Ami() {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const { amis, retirer } = useAmis();
  const { chercher, recherche } = usePartiesEnLigne();
  // Pas de défi tant que le combat est en rodage : l'ami ne pourrait pas le jouer.
  const enRodage = useCombatEnRodage();
  const ami = amis.find((a) => a.uid === uid);
  const profil = ami?.profil ?? null;

  if (!ami) {
    return (
      <EcranDefilant>
        <Texte doux>Cet ami n’est plus dans ta liste.</Texte>
        <Bouton titre="Retour" variante="violet" onPress={() => router.replace('/compte')} />
      </EcranDefilant>
    );
  }

  return (
    <EcranDefilant>
      <Bouton titre="‹ Retour" variante="discret" onPress={() => router.replace('/compte')} style={styles.retour} />
      <Panneau style={styles.entete}>
        <Avatar avatar={profil?.avatar ?? { type: 'initiale' }} pseudo={profil?.pseudo ?? ''} photo={profil?.photo ?? null} taille={72} />
        <View style={styles.nom}>
          <Titre>{nomJoueur(profil)}</Titre>
          {profil ? <Texte doux>Code ami : {profil.code}</Texte> : <Texte doux>Chargement…</Texte>}
        </View>
      </Panneau>
      {profil ? (
        <>
          <Texte>
            {profil.cartesDifferentes} cartes différentes, {profil.exemplaires} exemplaires.
          </Texte>
          <Texte>
            {profil.victoires} victoire{profil.victoires > 1 ? 's' : ''} en combat
            {profil.meilleureSerie > 1 ? `, meilleure série de ${profil.meilleureSerie}` : ''}.
          </Texte>
          <SousTitre>Vitrine</SousTitre>
          <Vitrine cartes={profil.vitrine} vide="Aucune carte exposée pour l’instant." />
          <SousTitre>Succès ({profil.succes.filter((id) => donnees().succes.some((s) => s.id === id)).length})</SousTitre>
          <ListeSucces etat={{ debloques: profil.succes.map((id) => ({ id, date: '' })) }} />
        </>
      ) : null}
      {enRodage ? null : (
        <>
          <SousTitre>Défier</SousTitre>
          <Texte doux>
            Une partie en ligne avec ton deck choisi, comptée au classement. {nomJoueur(profil)} reçoit le défi dans son
            onglet Combat.
          </Texte>
          <Bouton
            titre={recherche?.ami?.uid === ami.uid ? 'Défi envoyé…' : `Défier ${nomJoueur(profil)}`}
            desactive={recherche?.ami?.uid === ami.uid}
            onPress={() => {
              chercher({ uid: ami.uid, pseudo: nomJoueur(profil) });
              router.push('/combat');
            }}
          />
        </>
      )}
      <SousTitre>Échanger</SousTitre>
      <EchangesEnCours ami={ami.uid} />
      <Proposition ami={ami.uid} nom={nomJoueur(profil)} />
      <Bouton
        titre="Retirer de mes amis"
        variante="danger"
        onPress={() => {
          retirer(ami.uid);
          router.replace('/compte');
        }}
      />
    </EcranDefilant>
  );
}

// Proposer un échange : on choisit une carte de l'ami, puis une des siennes à donner en retour.
function Proposition({ ami, nom }: { ami: string; nom: string }) {
  const { pret, proposer } = useEchanges();
  const { collection } = useCollection();
  const { collection: collectionAmi, erreur } = useCollectionAmi(ami);
  const [ouverte, setOuverte] = useState(false);
  const [demande, setDemande] = useState<CarteEchangee | null>(null);
  const [donne, setDonne] = useState<CarteEchangee | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const fermer = () => {
    setOuverte(false);
    setDemande(null);
    setDonne(null);
  };

  if (!ouverte) {
    return (
      <>
        {message ? <Texte doux>{message}</Texte> : null}
        <Bouton
          titre="Proposer un échange"
          variante="violet"
          desactive={!pret}
          onPress={() => {
            setMessage(null);
            setOuverte(true);
          }}
        />
      </>
    );
  }

  if (erreur) {
    return (
      <Panneau>
        <Texte doux>Impossible de voir la collection de {nom} pour l’instant.</Texte>
        <Bouton titre="Fermer" variante="discret" onPress={fermer} />
      </Panneau>
    );
  }

  const envoyer = () => {
    if (!demande || !donne || !collectionAmi) return;
    setEnvoi(true);
    proposer(ami, collectionAmi, donne, demande).then((reponse) => {
      setEnvoi(false);
      if (reponse) {
        setMessage(reponse);
        return;
      }
      // La proposition apparaît dans les échanges en cours, juste au-dessus.
      fermer();
    });
  };

  return (
    <Panneau style={styles.proposition}>
      {!demande ? (
        <>
          <Texte style={styles.etape}>1. Choisis la carte que tu veux de {nom}</Texte>
          {!collectionAmi ? (
            <Texte doux>Chargement de sa collection…</Texte>
          ) : (
            <ListeCartes
              collection={collectionAmi}
              vide={`${nom} n’a pas encore de cartes.`}
              marque={(c) => (nombreExemplaires(collection, c.idCarte) === 0 ? 'Nouvelle pour toi' : null)}
              choisir={setDemande}
            />
          )}
        </>
      ) : !donne ? (
        <>
          <Texte style={styles.etape}>2. Choisis la carte que tu donnes en échange</Texte>
          <ListeCartes
            collection={collection}
            vide="Tu n’as pas encore de cartes à donner."
            marque={(c) => ((collection[c.idCarte]?.[c.rarete] ?? 0) > 1 ? 'En double' : null)}
            choisir={setDonne}
          />
          <Bouton titre="‹ Changer la carte demandée" variante="discret" onPress={() => setDemande(null)} />
        </>
      ) : (
        <>
          <Texte style={styles.etape}>3. Vérifie et envoie</Texte>
          <ApercuEchange donne={donne} recoit={demande} />
          <Texte doux>
            Ta carte est mise de côté jusqu’à la réponse de {nom}. Tu la récupères s’il refuse ou si tu annules.
          </Texte>
          {message ? <Texte style={{ color: couleurs.rouge }}>{message}</Texte> : null}
          <Bouton titre="Envoyer la proposition" onPress={envoyer} desactive={envoi} />
          <Bouton titre="‹ Changer ma carte" variante="discret" onPress={() => setDonne(null)} />
        </>
      )}
      <Bouton titre="Fermer" variante="discret" onPress={fermer} />
    </Panneau>
  );
}

// Cartes d'une collection, de la plus rare à la plus commune, à toucher pour en choisir une.
function ListeCartes({
  collection,
  vide,
  marque,
  choisir,
}: {
  collection: Collection;
  vide: string;
  marque: (carte: CarteEchangee) => string | null;
  choisir: (carte: CarteEchangee) => void;
}) {
  const { personnages, sorts, boosters } = donnees();
  const lignes = lignesParRarete(
    collection,
    boosters.raretes.map((r) => r.nom),
    [...personnages, ...sorts].map((c) => c.id),
  ).flatMap((groupe) => groupe.lignes);
  if (lignes.length === 0) return <Texte doux>{vide}</Texte>;
  return (
    <View style={styles.liste}>
      {lignes.map(({ idCarte, rarete, exemplaires }) => {
        const etiquette = marque({ idCarte, rarete });
        return (
          <Pressable
            key={`${idCarte}/${rarete}`}
            style={({ pressed }) => [styles.choix, pressed && styles.choixAppuye]}
            onPress={() => choisir({ idCarte, rarete })}
            accessibilityRole="button"
          >
            <View style={styles.choixNom}>
              <Text style={styles.nomCarte}>{infosCarte(idCarte)?.nom ?? 'Carte indisponible'}</Text>
              <Text style={[styles.rarete, estRareteOr(rarete) && { color: couleurs.orClair }]}>
                {rarete} · ×{exemplaires}
              </Text>
            </View>
            {etiquette ? <Pastille or>{etiquette}</Pastille> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  proposition: {
    gap: 10,
  },
  etape: {
    fontWeight: '800',
  },
  liste: {
    gap: 6,
  },
  choix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: couleurs.panneauClair,
  },
  choixAppuye: {
    opacity: 0.7,
  },
  choixNom: {
    flex: 1,
    gap: 2,
  },
  nomCarte: {
    color: couleurs.texte,
    fontWeight: '700',
  },
  rarete: {
    color: couleurs.texteDoux,
    fontSize: 13,
  },
  retour: {
    alignSelf: 'flex-start',
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  nom: {
    flex: 1,
    gap: 4,
  },
});
