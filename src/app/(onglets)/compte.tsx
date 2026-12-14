import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { nomJoueur } from '../../amis/amis';
import { useAmis } from '../../amis/AmisProvider';
import { useBoosters } from '../../boosters/BoostersProvider';
import { lignesParRarete } from '../../collection/collection';
import { useCollection } from '../../collection/CollectionProvider';
import { Avatar } from '../../components/Avatar';
import { StatsDuJoueur } from '../../components/BandeauStats';
import { EchangesEnCours } from '../../components/Echanges';
import { ListeSucces } from '../../components/Succes';
import { infosCarte } from '../../components/carte/infosCarte';
import { Bouton, EcranDefilant, Gemme, Panneau, PastilleIcone, Surtitre, Texte, Titre } from '../../components/ui';
import { Vitrine } from '../../components/Vitrine';
import { useDefi } from '../../defi/DefiProvider';
import { donnees, idsDesCartesComptees } from '../../donnees';
import { useCompte } from '../../enLigne/CompteProvider';
import { carteLaPlusJouee, PartieJouee } from '../../historique/historique';
import { useHistorique } from '../../historique/HistoriqueProvider';
import {
  avatarVisible,
  estExposee,
  LONGUEUR_MAX_PSEUDO,
  statistiques,
  TAILLE_VITRINE,
  vitrineVisible,
} from '../../profil/profil';
import { useProfil } from '../../profil/ProfilProvider';
import { useEstAdmin } from '../../retours/useEstAdmin';
import { useReglages } from '../../sons/ReglagesProvider';
import { useNotifications } from '../../notifications/NotificationsProvider';
import { useSucces } from '../../succes/SuccesProvider';
import { useStatistiquesSucces } from '../../succes/useStatistiquesSucces';
import { couleurs, estRareteOr, polices } from '../../theme/theme';

export default function Compte() {
  const { personnages, boosters } = donnees();
  const { collection } = useCollection();
  const { profil, charge, renommer, basculer, changerAvatar } = useProfil();
  const { utilisateur, pret, connexionPossible, erreur, connecter, deconnecter } = useCompte();
  const [edition, setEdition] = useState(false);
  const [choixAvatar, setChoixAvatar] = useState(false);
  const admin = useEstAdmin();
  // Ouvrir le Compte vaut lecture des succès débloqués : leur pastille disparaît.
  const { marquerSuccesVus } = useNotifications();
  useFocusEffect(marquerSuccesVus);
  const large = useWindowDimensions().width >= 640;

  const ids = idsDesCartesComptees();
  const raretes = boosters.raretes.map((r) => r.nom);
  const stats = statistiques(collection, raretes, ids);
  const vitrine = vitrineVisible(profil, collection);
  const avatar = avatarVisible(profil, collection);
  // Profs possédés, qui peuvent servir de photo de profil.
  const profsPossedes = personnages.filter((p) => Object.values(collection[p.id] ?? {}).some((n) => n > 0));

  if (!charge) {
    return (
      <EcranDefilant>
        <Texte doux>Chargement du profil…</Texte>
      </EcranDefilant>
    );
  }

  return (
    <EcranDefilant>
      <Titre>Compte</Titre>
      <Panneau or style={styles.profil}>
        <Pressable
          onPress={() => setChoixAvatar(!choixAvatar)}
          accessibilityRole="button"
          accessibilityLabel="Changer de photo de profil"
        >
          <Avatar avatar={avatar} pseudo={profil.pseudo} photo={utilisateur?.photo ?? null} />
        </Pressable>
        <View style={styles.pseudo}>
          <TextInput
            style={[styles.champ, !large && styles.champPetit]}
            value={profil.pseudo}
            onChangeText={renommer}
            placeholder="Ton pseudo"
            placeholderTextColor="rgba(185,166,200,0.55)"
            maxLength={LONGUEUR_MAX_PSEUDO}
            accessibilityLabel="Pseudo"
          />
          <LinearGradient
            colors={['rgba(216,169,59,0.6)', 'rgba(216,169,59,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.trait}
          />
        </View>
      </Panneau>
      <Panneau style={styles.enLigne}>
        {!pret ? (
          <Texte doux>Connexion…</Texte>
        ) : utilisateur ? (
          <>
            <View style={styles.connecte}>
              <View style={styles.voyant} />
              <Texte style={styles.flexible}>Connecté avec {utilisateur.email ?? utilisateur.nom ?? 'ton compte Google'}.</Texte>
            </View>
            <Texte doux style={styles.petitTexte}>Collection, decks, profil, quêtes et boosters sont sauvegardés en ligne.</Texte>
            {admin ? (
              <View style={[styles.boutonsAdmin, large && styles.boutonsAdminLigne]}>
                <Bouton
                  titre="Lire les retours des joueurs"
                  variante="violet"
                  onPress={() => router.push('/retours')}
                  style={large && styles.flexible}
                />
                <Bouton
                  titre="Modifier les cartes"
                  variante="violet"
                  onPress={() => router.push('/editeur')}
                  style={large && styles.flexible}
                />
                <Bouton
                  titre="Gérer les invités"
                  variante="violet"
                  onPress={() => router.push('/invites')}
                  style={large && styles.flexible}
                />
              </View>
            ) : null}
            <Bouton titre="Se déconnecter" variante="discret" onPress={deconnecter} />
          </>
        ) : (
          <>
            <Texte doux style={styles.petitTexte}>
              Connecte-toi pour sauvegarder ta collection en ligne et la retrouver sur tes autres appareils.
            </Texte>
            <Bouton titre="Se connecter avec Google" petit onPress={connecter} desactive={!connexionPossible} />
            {!connexionPossible ? (
              <Texte doux>La connexion Google arrivera sur téléphone avec la publication de l’application.</Texte>
            ) : null}
          </>
        )}
        {erreur ? <Texte style={{ color: couleurs.rouge }}>{erreur}</Texte> : null}
      </Panneau>

      {choixAvatar ? (
        <Panneau style={styles.liste}>
          <Texte doux>Choisis ta photo de profil : un prof de ta collection, ou ta photo Google.</Texte>
          <View style={styles.avatars}>
            {[
              { type: 'initiale' as const },
              ...(utilisateur?.photo ? [{ type: 'google' as const }] : []),
              ...profsPossedes.map((p) => ({ type: 'carte' as const, idCarte: p.id })),
            ].map((choix) => {
              const cle = choix.type === 'carte' ? choix.idCarte : choix.type;
              const actif = JSON.stringify(choix) === JSON.stringify(avatar);
              return (
                <Pressable
                  key={cle}
                  onPress={() => {
                    changerAvatar(choix);
                    setChoixAvatar(false);
                  }}
                  style={[styles.choixAvatar, actif && styles.choixActif]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: actif }}
                >
                  <Avatar avatar={choix} pseudo={profil.pseudo} photo={utilisateur?.photo ?? null} taille={48} />
                </Pressable>
              );
            })}
          </View>
          {profsPossedes.length === 0 ? <Texte doux>Ouvre des boosters pour débloquer des profs.</Texte> : null}
        </Panneau>
      ) : null}

      <Surtitre>Statistiques</Surtitre>
      <StatsDuJoueur />
      {stats.parRarete.length > 0 ? (
        <Panneau style={styles.raretes}>
          {stats.parRarete.map(({ rarete, exemplaires }, i) => (
            <View key={rarete} style={[styles.rarete, i > 0 && styles.separation]}>
              <Gemme rarete={rarete} />
              <Text style={[styles.rareteNom, estRareteOr(rarete) && styles.or]}>{rarete}</Text>
              <Text style={[styles.rareteNombre, estRareteOr(rarete) && styles.or]}>{exemplaires}</Text>
            </View>
          ))}
        </Panneau>
      ) : null}
      <Combats ids={ids} />
      <SuccesDuJoueur />

      <Surtitre>
        Vitrine ({vitrine.length}/{TAILLE_VITRINE})
      </Surtitre>
      <Vitrine cartes={vitrine} />
      <Bouton
        titre={edition ? 'Terminer' : 'Modifier la vitrine'}
        variante="violet"
        onPress={() => setEdition(!edition)}
      />
      {edition ? (
        <View style={styles.liste}>
          {stats.exemplaires === 0 ? <Texte doux>Ouvre des boosters pour avoir des cartes à exposer !</Texte> : null}
          {lignesParRarete(collection, raretes, ids).flatMap(({ lignes }) =>
            lignes.map(({ idCarte, rarete }) => {
              const exposee = estExposee(profil, { idCarte, rarete });
              return (
                <Pressable
                  key={`${idCarte}/${rarete}`}
                  style={[styles.choix, exposee && styles.choixActif]}
                  onPress={() => basculer({ idCarte, rarete })}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: exposee }}
                >
                  <Text style={[styles.etoile, exposee && { color: couleurs.or }]}>{exposee ? '★' : '☆'}</Text>
                  <Text style={styles.nom}>{infosCarte(idCarte)?.nom ?? 'Carte indisponible'}</Text>
                  <Texte doux>{rarete}</Texte>
                </Pressable>
              );
            }),
          )}
        </View>
      ) : null}

      <Reglages admin={admin} />

      <Surtitre>Amis</Surtitre>
      {utilisateur ? <Amis /> : <Texte doux>Connecte-toi pour ajouter des amis, voir leur vitrine et échanger des cartes.</Texte>}
    </EcranDefilant>
  );
}

function Amis() {
  const { code, amis, demandes, ajouter, accepter, refuser } = useAmis();
  const [saisie, setSaisie] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const envoyer = () => {
    setMessage('…');
    ajouter(saisie).then((reponse) => {
      setMessage(reponse);
      if (reponse !== 'Aucun joueur n’a ce code.') setSaisie('');
    });
  };

  return (
    <>
      <Panneau style={styles.liste}>
        <Texte>
          Ton code ami : <Text style={styles.code}>{code ?? '…'}</Text>
        </Texte>
        <Texte doux>Donne-le à tes amis pour qu’ils t’ajoutent.</Texte>
        <View style={styles.ajout}>
          <TextInput
            style={[styles.champ, styles.champCode]}
            value={saisie}
            onChangeText={setSaisie}
            placeholder="Code d’un ami"
            placeholderTextColor={couleurs.texteDoux}
            autoCapitalize="characters"
            maxLength={10}
            accessibilityLabel="Code d’un ami"
            onSubmitEditing={envoyer}
          />
          <Bouton titre="Ajouter" variante="violet" onPress={envoyer} desactive={saisie.trim() === ''} />
        </View>
        {message ? <Texte doux>{message}</Texte> : null}
      </Panneau>

      {demandes.map(({ uid, profil }) => (
        <Panneau key={uid} style={styles.ami}>
          <Avatar avatar={profil?.avatar ?? { type: 'initiale' }} pseudo={profil?.pseudo ?? ''} photo={profil?.photo ?? null} taille={40} />
          <Texte style={styles.nom}>{nomJoueur(profil)} veut être ton ami</Texte>
          <Bouton titre="Accepter" onPress={() => accepter(uid)} />
          <Bouton titre="Refuser" variante="discret" onPress={() => refuser(uid)} />
        </Panneau>
      ))}

      <EchangesEnCours />

      {amis.length === 0 ? <Texte doux>Pas encore d’amis.</Texte> : null}
      {amis.map(({ uid, profil }) => (
        <Pressable
          key={uid}
          onPress={() => router.push({ pathname: '/ami', params: { uid } })}
          accessibilityRole="button"
          accessibilityLabel={`Voir le profil de ${nomJoueur(profil)}`}
        >
          <Panneau style={styles.ami}>
            <Avatar avatar={profil?.avatar ?? { type: 'initiale' }} pseudo={profil?.pseudo ?? ''} photo={profil?.photo ?? null} taille={40} />
            <Texte style={styles.nom}>{nomJoueur(profil)}</Texte>
            <Texte doux>{profil ? `${profil.cartesDifferentes} cartes` : ''} ›</Texte>
          </Panneau>
        </Pressable>
      ))}
    </>
  );
}

const LIBELLES_RESULTAT: Record<PartieJouee['resultat'], string> = {
  victoire: 'Victoire',
  defaite: 'Défaite',
  joueur1: 'Joueur 1 gagne',
  joueur2: 'Joueur 2 gagne',
};

const LIBELLES_MODE: Record<PartieJouee['mode'], string> = {
  ordinateur: 'contre l’ordinateur',
  defi: 'au défi du jour',
  deux: 'à deux',
  en_ligne: 'en ligne',
};

// Statistiques de combat : totaux, séries, carte la plus jouée et dernières parties.
function Combats({ ids }: { ids: string[] }) {
  const { historique } = useHistorique();
  const { serie: serieDefi } = useDefi();
  const { victoires, defaites, aDeux, serie, meilleureSerie, dernieres } = historique;
  const favorite = carteLaPlusJouee(historique, ids);
  const infos = favorite ? infosCarte(favorite.idCarte) : null;

  if (victoires + defaites + aDeux === 0) {
    return (
      <>
        <Surtitre>Combats</Surtitre>
        <Panneau style={styles.aucunCombat}>
          <PastilleIcone icone="⚔" or taille={40} />
          <Texte doux style={styles.flexible}>
            Pas encore de partie finie. Lance-toi dans l’onglet Combat !
          </Texte>
        </Panneau>
      </>
    );
  }

  return (
    <>
      <Surtitre>Combats</Surtitre>
      <View style={styles.tuiles}>
        <Tuile valeur={String(victoires)} libelle="Victoires" />
        <Tuile valeur={String(defaites)} libelle="Défaites" />
        <Tuile valeur={String(meilleureSerie)} libelle="Meilleure série" />
      </View>
      <Panneau>
        <View style={styles.ligne}>
          <Texte>Série en cours</Texte>
          <Texte>
            {serie} victoire{serie > 1 ? 's' : ''}
          </Texte>
        </View>
        <View style={styles.ligne}>
          <Texte>Défi du jour réussi</Texte>
          <Texte>
            {serieDefi} jour{serieDefi > 1 ? 's' : ''} d’affilée
          </Texte>
        </View>
        {aDeux > 0 ? (
          <View style={styles.ligne}>
            <Texte>Parties à deux</Texte>
            <Texte>{aDeux}</Texte>
          </View>
        ) : null}
        {favorite && infos ? (
          <View style={styles.ligne}>
            <Texte>Carte la plus jouée</Texte>
            <Texte style={{ color: couleurs.orClair }}>
              {infos.nom} ({favorite.parties} partie{favorite.parties > 1 ? 's' : ''})
            </Texte>
          </View>
        ) : null}
      </Panneau>
      <Panneau style={styles.liste}>
        <Texte doux>Dernières parties</Texte>
        {dernieres.slice(0, 5).map((p, i) => (
          <View key={i} style={styles.ligne}>
            <Texte
              style={
                p.resultat === 'victoire'
                  ? { color: couleurs.orClair }
                  : p.resultat === 'defaite'
                    ? { color: couleurs.rouge }
                    : undefined
              }
            >
              {LIBELLES_RESULTAT[p.resultat]} {LIBELLES_MODE[p.mode]}
            </Texte>
            <Texte doux>
              {p.tours} tours · {new Date(p.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
            </Texte>
          </View>
        ))}
      </Panneau>
    </>
  );
}

// Son, vibrations et cartes épurées, réglés pour cet appareil ; boosters illimités pour les admins (test).
function Reglages({ admin }: { admin: boolean }) {
  const { reglages, changer } = useReglages();
  const { godPackDemande, demanderGodPack } = useBoosters();
  return (
    <>
      <Surtitre>Réglages</Surtitre>
      <Panneau>
        <View style={styles.ligne}>
          <Texte>Sons</Texte>
          <Switch
            value={reglages.son}
            onValueChange={(son) => changer({ son })}
            trackColor={{ true: couleurs.or, false: couleurs.panneauClair }}
            thumbColor={couleurs.lavandeClaire}
            accessibilityLabel="Sons"
          />
        </View>
        <View style={styles.ligne}>
          <Texte>Vibrations (sur téléphone)</Texte>
          <Switch
            value={reglages.vibrations}
            onValueChange={(vibrations) => changer({ vibrations })}
            trackColor={{ true: couleurs.or, false: couleurs.panneauClair }}
            thumbColor={couleurs.lavandeClaire}
            accessibilityLabel="Vibrations"
          />
        </View>
        <View style={styles.ligne}>
          <Texte style={styles.flexible}>Cartes épurées (Full Art, Secrètes, Créateurs : nom et description seulement)</Texte>
          <Switch
            value={reglages.cartesEpurees}
            onValueChange={(cartesEpurees) => changer({ cartesEpurees })}
            trackColor={{ true: couleurs.or, false: couleurs.panneauClair }}
            thumbColor={couleurs.lavandeClaire}
            accessibilityLabel="Cartes épurées"
          />
        </View>
        {admin ? (
          <View style={styles.ligne}>
            <Texte style={styles.flexible}>Boosters illimités (test, admins)</Texte>
            <Switch
              value={reglages.boostersIllimites}
              onValueChange={(boostersIllimites) => changer({ boostersIllimites })}
              trackColor={{ true: couleurs.or, false: couleurs.panneauClair }}
              thumbColor={couleurs.lavandeClaire}
              accessibilityLabel="Boosters illimités"
            />
          </View>
        ) : null}
        {admin && donnees().boosters.god_pack ? (
          <View style={styles.ligne}>
            <Texte style={styles.flexible}>
              {godPackDemande ? 'God pack prêt : ton prochain booster en est un' : 'God pack (test, admins)'}
            </Texte>
            <Bouton
              titre={godPackDemande ? 'Prêt' : 'Déclencher'}
              petit
              variante="or"
              desactive={godPackDemande}
              onPress={demanderGodPack}
            />
          </View>
        ) : null}
      </Panneau>
    </>
  );
}

function SuccesDuJoueur() {
  const { succes } = donnees();
  const { etat } = useSucces();
  const { stats } = useStatistiquesSucces();
  const [tous, setTous] = useState(false);
  return (
    <>
      <Surtitre>
        Succès ({etat.debloques.filter((d) => succes.some((s) => s.id === d.id)).length}/{succes.length})
      </Surtitre>
      <ListeSucces etat={etat} stats={stats} limite={tous ? undefined : 4} />
      <Bouton titre={tous ? 'Voir moins' : 'Voir tous les succès'} variante="discret" onPress={() => setTous(!tous)} />
    </>
  );
}

function Tuile({ valeur, libelle }: { valeur: string; libelle: string }) {
  return (
    <Panneau style={styles.tuile}>
      <Text style={styles.tuileValeur}>{valeur}</Text>
      <Texte doux style={styles.tuileLibelle}>
        {libelle}
      </Texte>
    </Panneau>
  );
}

const styles = StyleSheet.create({
  enLigne: {
    gap: 12,
  },
  petitTexte: {
    fontSize: 13,
  },
  profil: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  pseudo: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  trait: {
    height: 1,
  },
  connecte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  voyant: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: couleurs.vert,
    boxShadow: '0px 0px 8px rgba(77,179,122,0.8)',
  },
  flexible: {
    flex: 1,
  },
  boutonsAdmin: {
    gap: 10,
  },
  boutonsAdminLigne: {
    flexDirection: 'row',
  },
  raretes: {
    gap: 0,
  },
  rarete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
  },
  separation: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  rareteNom: {
    flex: 1,
    color: couleurs.texte,
    fontSize: 14,
    fontWeight: '700',
  },
  rareteNombre: {
    color: couleurs.texte,
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  or: {
    color: couleurs.orClair,
  },
  aucunCombat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatars: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choixAvatar: {
    padding: 3,
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  code: {
    color: couleurs.orClair,
    fontWeight: '900',
    letterSpacing: 2,
  },
  ajout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  champCode: {
    fontSize: 18,
    letterSpacing: 1,
  },
  ami: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  champ: {
    flex: 1,
    minWidth: 0,
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 26,
    paddingVertical: 2,
  },
  champPetit: {
    fontSize: 22,
  },
  tuiles: {
    flexDirection: 'row',
    gap: 10,
  },
  tuile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
  },
  tuileValeur: {
    color: couleurs.orClair,
    fontSize: 22,
    fontWeight: '900',
  },
  tuileLibelle: {
    fontSize: 12,
    textAlign: 'center',
  },
  ligne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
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
    backgroundColor: couleurs.panneau,
  },
  choixActif: {
    borderWidth: 1.5,
    borderColor: couleurs.or,
  },
  etoile: {
    color: couleurs.texteDoux,
    fontSize: 20,
  },
  nom: {
    flex: 1,
    color: couleurs.texte,
    fontWeight: '700',
  },
});
