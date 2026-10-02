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
import { enregistrerModifEnLigne, supprimerModifEnLigne } from '../../cartesEnLigne/enLigne';
import { avecModifs, CATEGORIES_SORT, Donnees, ModifCarte, raretesDeCarte, TYPES_SORT } from '../../donnees';
import type { Personnage, Sort } from '../../donnees/types';
import { couleurs } from '../../theme/theme';
import { CarteVisuelle } from '../carte/CarteVisuelle';
import { infosCarte, LIBELLES_CATEGORIE } from '../carte/infosCarte';
import { Bouton, Panneau, SousTitre, Texte } from '../ui';
import { ChampTexte, Interrupteur, Puces } from './champs';
import { EditeurRegle } from './EditeurRegle';

type Envoi = { genre: 'aucun' } | { genre: 'envoi' } | { genre: 'enregistre' } | { genre: 'erreur'; message: string };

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
  const { width } = useWindowDimensions();
  const large = width >= 760;

  const ordre = base.boosters.raretes.map((r) => r.nom);
  const ids = new Set([...base.personnages, ...base.sorts].map((c) => c.id));
  const enLigne = modifs.some((m) => m.id === b.id);
  const dansLeJeu = [...jeu.personnages, ...jeu.sorts].some((c) => c.id === b.id);
  // Une carte pas encore enregistrée prend son identifiant de son nom.
  const nouvelle = !ids.has(b.id) && !enLigne;

  const carte = carteDuBrouillon(b, ordre);
  const actuelle = [...base.personnages, ...base.sorts].find((c) => c.id === b.id);
  const change = !actuelle || JSON.stringify(actuelle) !== JSON.stringify(carte);
  const bilan = avecModifs([...modifs.filter((m) => m.id !== b.id), { id: b.id, genre: b.genre, carte }]);
  const erreurs = bilan?.rejetees.find((r) => r.id === b.id)?.erreurs ?? [];

  // Aperçu : les données du jeu avec la carte telle qu'elle est dans le formulaire.
  const affichable = carteAffichable(b, ordre);
  const apercu: Donnees =
    b.genre === 'personnage'
      ? { ...base, personnages: remplacer(base.personnages, affichable as Personnage) }
      : { ...base, sorts: remplacer(base.sorts, affichable as Sort) };
  const infos = infosCarte(b.id, apercu);
  const raretes = raretesDeCarte(b.id, apercu);
  const rarete = rareteApercu && raretes.includes(rareteApercu) ? rareteApercu : (raretes[0] ?? ordre[0]);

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
    enregistrerModifEnLigne({ id: b.id, genre: b.genre, carte }, uid).then(
      () => setEnvoi({ genre: 'enregistre' }),
      (e: { code?: string }) =>
        setEnvoi({ genre: 'erreur', message: `Enregistrement impossible (${e.code ?? 'erreur inconnue'}).` }),
    );
  };

  const supprimer = () => {
    setConfirmer(false);
    supprimerModifEnLigne(b.id).then(onFermer, (e: { code?: string }) =>
      setEnvoi({ genre: 'erreur', message: `Suppression impossible (${e.code ?? 'erreur inconnue'}).` }),
    );
  };

  const largeurCarte = large ? 240 : Math.min(220, width - 64);

  return (
    <View style={[styles.disposition, large && styles.dispositionLarge]}>
      <View style={[styles.apercu, large && { width: largeurCarte }]}>
        {infos ? <CarteVisuelle carte={infos} rarete={rarete} largeur={largeurCarte} /> : null}
        {raretes.length > 1 ? (
          <Puces options={raretes.map((r) => [r, r] as const)} choisies={[rarete]} onChoisir={setRareteApercu} />
        ) : null}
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
            Enregistrée pour tous les joueurs. Le jeu la prendra à son prochain lancement.
          </Text>
        ) : null}

        <View style={styles.boutons}>
          <Bouton titre="Retour à la liste" variante="discret" onPress={onFermer} style={styles.flex} />
          <Bouton
            titre={envoi.genre === 'envoi' ? 'Enregistrement…' : 'Enregistrer pour tous'}
            onPress={enregistrer}
            desactive={erreurs.length > 0 || !change || envoi.genre === 'envoi'}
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
