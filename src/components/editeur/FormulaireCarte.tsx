// Formulaire de l'éditeur de cartes : les champs d'une carte, son aperçu dans chaque rareté et
// l'enregistrement en ligne. La carte est validée comme les fichiers de data/ avant de partir.

import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import {
  Brouillon,
  carteAffichable,
  carteDuBrouillon,
  idDepuisNom,
  LIBELLES_TYPES_SORT,
  messageErreur,
} from '../../cartesEnLigne/edition';
import {
  enregistrerIllustration,
  enregistrerModifEnLigne,
  supprimerIllustration,
  supprimerModifEnLigne,
} from '../../cartesEnLigne/enLigne';
import { CADRAGE_PAR_DEFAUT, IMAGE_DU_JEU, IllustrationEnLigne } from '../../cartesEnLigne/illustrations';
import { ApercuIllustration, useIllustrationEnLigne } from '../../cartesEnLigne/IllustrationsProvider';
import { avecModifs, CATEGORIES_SORT, Donnees, ModifCarte, raretesDeCarte, TYPES_SORT } from '../../donnees';
import { CARTES_RETIREES } from '../../donnees/cartesRetirees';
import type { Personnage, Sort } from '../../donnees/types';
import { couleurs, STYLES_RARETE } from '../../theme/theme';
import { CarteVisuelle } from '../carte/CarteVisuelle';
import { illustrationDe } from '../carte/illustrations';
import { infosCarte, LIBELLES_CATEGORIE } from '../carte/infosCarte';
import { Bouton, Panneau, SousTitre, Texte } from '../ui';
import { ChampTexte, Interrupteur, Puces } from './champs';
import { ChoixIllustration } from './ChoixIllustration';
import { EditeurRegle } from './EditeurRegle';

type Envoi =
  | { genre: 'aucun' }
  | { genre: 'envoi' }
  // carte : la carte a changé (le jeu la prendra au prochain lancement), pas seulement l'image.
  | { genre: 'enregistre'; carte: boolean; admins: boolean }
  | { genre: 'erreur'; message: string };

// Illustration choisie dans le formulaire, par rapport à celle en ligne.
type ChoixImage =
  | { genre: 'inchangee' }
  | { genre: 'nouvelle'; illustration: IllustrationEnLigne }
  | { genre: 'retiree' };

export function FormulaireCarte({
  depart,
  base,
  jeu,
  modifs,
  uid,
  onFermer,
}: {
  depart: Brouillon;
  // Cartes du jeu avec les modifications en ligne (base), et sans (jeu).
  base: Donnees;
  jeu: Donnees;
  modifs: ModifCarte[];
  uid: string;
  onFermer: () => void;
}) {
  const [b, setB] = useState<Brouillon>(depart);
  const [rareteApercu, setRareteApercu] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState<Envoi>({ genre: 'aucun' });
  const [confirmer, setConfirmer] = useState(false);
  const [choixImage, setChoixImage] = useState<ChoixImage>({ genre: 'inchangee' });
  const { width } = useWindowDimensions();
  const large = width >= 760;

  const ordre = base.boosters.raretes.map((r) => r.nom);
  // Les identifiants des cartes retirées du jeu restent pris.
  const ids = new Set([...base.personnages, ...base.sorts].map((c) => c.id).concat([...CARTES_RETIREES]));
  const modifEnLigne = modifs.find((m) => m.id === b.id);
  const enLigne = modifEnLigne !== undefined;
  // Réservée aux admins : les autres joueurs ne la voient pas (ou gardent la version de data/).
  const [adminsSeulement, setAdminsSeulement] = useState(modifEnLigne?.adminsSeulement === true);
  const dansLeJeu = [...jeu.personnages, ...jeu.sorts].some((c) => c.id === b.id);
  // Une carte pas encore enregistrée prend son identifiant de son nom.
  const nouvelle = !ids.has(b.id) && !enLigne;

  const carte = carteDuBrouillon(b, ordre);
  const actuelle = [...base.personnages, ...base.sorts].find((c) => c.id === b.id);
  const change =
    !actuelle ||
    JSON.stringify(actuelle) !== JSON.stringify(carte) ||
    adminsSeulement !== (modifEnLigne?.adminsSeulement === true);
  const bilan = avecModifs([...modifs.filter((m) => m.id !== b.id), { id: b.id, genre: b.genre, carte }]);
  const erreurs = bilan?.rejetees.find((r) => r.id === b.id)?.erreurs ?? [];

  const imageEnLigne = useIllustrationEnLigne(b.id);
  const image =
    choixImage.genre === 'inchangee' ? imageEnLigne : choixImage.genre === 'nouvelle' ? choixImage.illustration : null;
  const imageChangee = choixImage.genre !== 'inchangee';
  const changerImage = (choix: ChoixImage) => {
    setEnvoi({ genre: 'aucun' });
    setChoixImage(choix);
  };

  // Aperçu : les données du jeu avec la carte telle qu'elle est dans le formulaire.
  const affichable = carteAffichable(b, ordre);
  const apercu: Donnees =
    b.genre === 'personnage'
      ? { ...base, personnages: remplacer(base.personnages, affichable as Personnage) }
      : { ...base, sorts: remplacer(base.sorts, affichable as Sort) };
  const infos = infosCarte(b.id, apercu);
  const raretes = raretesDeCarte(b.id, apercu);
  const rarete = rareteApercu && raretes.includes(rareteApercu) ? rareteApercu : (raretes[0] ?? ordre[0]);
  // Image du jeu à recadrer : celle d'une carte normale (Commune…), sinon celle de toute la carte.
  const rareteCadree = raretes.find((r) => !STYLES_RARETE[r]?.pleineIllustration) ?? raretes[0];
  const imageDuJeu = rareteCadree ? illustrationDe(b.id, rareteCadree) : null;

  const modifier = (changement: Partial<Brouillon>) => {
    setEnvoi({ genre: 'aucun' });
    setB((avant) => {
      const apres = { ...avant, ...changement } as Brouillon;
      if (nouvelle && changement.nom !== undefined) apres.id = idDepuisNom(changement.nom, ids);
      return apres;
    });
  };

  const enregistrer = () => {
    setEnvoi({ genre: 'envoi' });
    const envois: Promise<void>[] = [];
    if (change) envois.push(enregistrerModifEnLigne({ id: b.id, genre: b.genre, carte, adminsSeulement }, uid));
    if (choixImage.genre === 'nouvelle') envois.push(enregistrerIllustration(b.id, choixImage.illustration, uid));
    if (choixImage.genre === 'retiree') envois.push(supprimerIllustration(b.id));
    Promise.all(envois).then(
      () => {
        setEnvoi({ genre: 'enregistre', carte: change, admins: adminsSeulement });
        setChoixImage({ genre: 'inchangee' });
      },
      (e: { code?: string }) =>
        setEnvoi({ genre: 'erreur', message: `Enregistrement impossible (${e.code ?? 'erreur inconnue'}).` }),
    );
  };

  const supprimer = () => {
    setConfirmer(false);
    // Une carte ajoutée part avec son illustration ; une carte du jeu garde la sienne.
    const suppression = dansLeJeu
      ? supprimerModifEnLigne(b.id)
      : Promise.all([supprimerModifEnLigne(b.id), supprimerIllustration(b.id)]);
    suppression.then(onFermer, (e: { code?: string }) =>
      setEnvoi({ genre: 'erreur', message: `Suppression impossible (${e.code ?? 'erreur inconnue'}).` }),
    );
  };

  const largeurCarte = large ? 240 : Math.min(220, width - 64);

  return (
    <View style={[styles.disposition, large && styles.dispositionLarge]}>
      <View style={[styles.apercu, large && { width: largeurCarte }]}>
        {infos ? (
          <ApercuIllustration idCarte={b.id} illustration={image}>
            <CarteVisuelle carte={infos} rarete={rarete} largeur={largeurCarte} />
          </ApercuIllustration>
        ) : null}
        {raretes.length > 1 ? (
          <Puces options={raretes.map((r) => [r, r] as const)} choisies={[rarete]} onChoisir={setRareteApercu} />
        ) : null}
        <ChoixIllustration
          image={image}
          changee={imageChangee}
          onChoisir={(nouvelle) =>
            changerImage({
              genre: 'nouvelle',
              illustration: { ...CADRAGE_PAR_DEFAUT, image: nouvelle },
            })
          }
          imageDuJeu={imageDuJeu}
          onCadrage={(cadrage) =>
            changerImage({ genre: 'nouvelle', illustration: { image: image?.image ?? IMAGE_DU_JEU, ...cadrage } })
          }
          onRetirer={() => changerImage({ genre: 'retiree' })}
          apercus={
            infos
              ? raretes.slice(0, 3).map((r) => (
                  <ApercuIllustration key={r} idCarte={b.id} illustration={image}>
                    <CarteVisuelle carte={infos} rarete={r} largeur={large ? 74 : Math.min(100, (width - 80) / 3)} />
                  </ApercuIllustration>
                ))
              : null
          }
        />
      </View>

      <View style={styles.formulaire}>
        <SousTitre>
          {nouvelle ? (b.genre === 'personnage' ? 'Nouveau personnage' : 'Nouveau sort') : b.nom || b.id}
        </SousTitre>
        <Texte doux style={styles.petit}>
          Identifiant : {b.id}
          {nouvelle ? ' (tiré du nom, fixé à l’enregistrement)' : ''}
          {enLigne ? (dansLeJeu ? ' · modifiée en ligne' : ' · ajoutée en ligne') : ''}
        </Texte>

        <ChampTexte titre="Nom" valeur={b.nom} onChange={(nom) => modifier({ nom })} />

        {b.genre === 'personnage' ? (
          <>
            <ChampTexte
              titre="Description"
              valeur={b.description}
              onChange={(description) => modifier({ description })}
              multiligne
              placeholder="Pas encore écrite"
            />
            <View style={styles.ligne}>
              <ChampTexte
                titre="Vie"
                aide="Vide : pas décidée"
                valeur={b.vie}
                onChange={(vie) => modifier({ vie })}
                clavier="number-pad"
                largeur={140}
              />
              <ChampTexte
                titre="Attaque"
                aide="Vide : pas décidée"
                valeur={b.attaque}
                onChange={(attaque) => modifier({ attaque })}
                clavier="number-pad"
                largeur={140}
              />
            </View>
            <Puces
              titre="Raretés"
              aide="Celles dans lesquelles la carte sort des boosters."
              options={ordre.map((r) => [r, r] as const)}
              choisies={b.raretes}
              onChoisir={(r) =>
                modifier({ raretes: b.raretes.includes(r) ? b.raretes.filter((x) => x !== r) : [...b.raretes, r] })
              }
            />
            {base.regles.matieres ? (
              <Puces
                titre="Matière"
                aide="Deux profs de la même matière côte à côte en salle de classe frappent plus fort."
                options={[['', 'Aucune'] as const, ...base.regles.matieres.liste.map((m) => [m, m] as const)]}
                choisies={[b.matiere]}
                onChoisir={(matiere) => modifier({ matiere })}
              />
            ) : null}
            <Interrupteur titre="La carte a un effet" valeur={b.aEffet} onChange={(aEffet) => modifier({ aEffet })} />
            {b.aEffet ? (
              <>
                <ChampTexte
                  titre="Nom de l’effet"
                  valeur={b.nomEffet}
                  onChange={(nomEffet) => modifier({ nomEffet })}
                />
                <ChampTexte
                  titre="Texte de l’effet"
                  aide="Ce qu’on lit sur la carte."
                  valeur={b.texteEffet}
                  onChange={(texteEffet) => modifier({ texteEffet })}
                  multiligne
                  placeholder="Pas encore écrit"
                />
                <EditeurRegle regle={b.regle} onChange={(regle) => modifier({ regle })} personnage />
              </>
            ) : null}
          </>
        ) : (
          <>
            <Puces
              titre="Catégorie"
              options={CATEGORIES_SORT.map((c) => [c, LIBELLES_CATEGORIE[c]] as const)}
              choisies={[b.categorie]}
              onChoisir={(categorie) => modifier({ categorie })}
            />
            <Puces
              titre="Type"
              options={[...TYPES_SORT.map((t) => [t, LIBELLES_TYPES_SORT[t]] as const), [null, 'Pas décidé'] as const]}
              choisies={[b.type]}
              onChoisir={(type) => modifier({ type })}
            />
            <ChampTexte
              titre="Texte de l’effet"
              aide="Ce qu’on lit sur la carte."
              valeur={b.effet}
              onChange={(effet) => modifier({ effet })}
              multiligne
              placeholder="Pas encore écrit"
            />
            <EditeurRegle regle={b.regle} onChange={(regle) => modifier({ regle })} personnage={false} />
          </>
        )}

        <View style={styles.reserve}>
          <Interrupteur
            titre="Visible par les admins seulement"
            valeur={adminsSeulement}
            onChange={(valeur) => {
              setEnvoi({ genre: 'aucun' });
              setAdminsSeulement(valeur);
            }}
          />
          <Texte doux style={styles.petit}>
            {dansLeJeu
              ? 'Allumé : seuls les admins voient cette version, les autres joueurs gardent celle du jeu.'
              : 'Allumé : seuls les admins voient la carte (collection, boosters, decks, compteurs). Les autres joueurs ne la voient nulle part ; ceux qui l’ont déjà gardent leurs exemplaires, cachés.'}
          </Texte>
        </View>

        {erreurs.length > 0 ? (
          <Panneau style={styles.erreurs}>
            <Text style={styles.erreurTitre}>À corriger avant d’enregistrer</Text>
            {erreurs.map((e) => (
              <Text key={e} style={styles.erreur}>
                • {messageErreur(e)}
              </Text>
            ))}
          </Panneau>
        ) : null}
        {envoi.genre === 'erreur' ? <Text style={styles.erreur}>{envoi.message}</Text> : null}
        {envoi.genre === 'enregistre' ? (
          <Text style={styles.succes}>
            {envoi.carte
              ? envoi.admins
                ? 'Enregistrée pour les admins seulement. Le jeu prendra la carte à son prochain lancement.'
                : 'Enregistrée pour tous les joueurs. Le jeu prendra la carte à son prochain lancement.'
              : 'Image enregistrée : elle apparaît tout de suite chez les joueurs.'}
          </Text>
        ) : null}

        <View style={styles.boutons}>
          <Bouton titre="Retour à la liste" variante="discret" onPress={onFermer} style={styles.flex} />
          <Bouton
            titre={
              envoi.genre === 'envoi' ? 'Enregistrement…' : adminsSeulement ? 'Enregistrer pour les admins' : 'Enregistrer pour tous'
            }
            onPress={enregistrer}
            desactive={erreurs.length > 0 || (!change && !imageChangee) || envoi.genre === 'envoi'}
            style={styles.flex}
          />
        </View>

        {enLigne ? (
          confirmer ? (
            <Panneau style={styles.erreurs}>
              <Texte>
                {dansLeJeu
                  ? 'La carte reprendra sa version du jeu (fichiers de data/) au prochain lancement.'
                  : 'La carte disparaîtra du jeu au prochain lancement. Les joueurs qui l’ont gardent leurs exemplaires, mais ne la voient plus.'}
              </Texte>
              <View style={styles.boutons}>
                <Bouton titre="Garder" variante="discret" petit onPress={() => setConfirmer(false)} />
                <Bouton titre="Confirmer" variante="danger" petit onPress={supprimer} />
              </View>
            </Panneau>
          ) : (
            <Bouton
              titre={dansLeJeu ? 'Revenir à la version du jeu' : 'Retirer cette carte du jeu'}
              variante="discret"
              petit
              onPress={() => setConfirmer(true)}
            />
          )
        ) : null}
      </View>
    </View>
  );
}

function remplacer<T extends { id: string }>(liste: T[], carte: T): T[] {
  return liste.some((c) => c.id === carte.id) ? liste.map((c) => (c.id === carte.id ? carte : c)) : [...liste, carte];
}

const styles = StyleSheet.create({
  disposition: {
    gap: 16,
  },
  dispositionLarge: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  apercu: {
    alignItems: 'center',
    gap: 10,
  },
  formulaire: {
    flex: 1,
    gap: 12,
  },
  ligne: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  petit: {
    fontSize: 12,
  },
  reserve: {
    gap: 2,
  },
  erreurs: {
    gap: 6,
    borderColor: 'rgba(208,68,92,0.6)',
  },
  erreurTitre: {
    color: '#F7A8B6',
    fontWeight: '800',
  },
  erreur: {
    color: '#F7A8B6',
    fontSize: 13,
  },
  succes: {
    color: couleurs.vert,
    fontWeight: '700',
  },
  boutons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
});
