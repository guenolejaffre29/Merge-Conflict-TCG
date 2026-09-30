// Échanges de cartes entre amis : aperçu d'un échange et liste des échanges en cours
// (onglet Compte et page d'un ami).

import { ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { nomJoueur } from '../amis/amis';
import { useAmis } from '../amis/AmisProvider';
import type { CarteEchangee, Echange } from '../echanges/echanges';
import { useEchanges } from '../echanges/EchangesProvider';
import { couleurs, estRareteOr } from '../theme/theme';
import { CarteVisuelle } from './carte/CarteVisuelle';
import { infosCarte } from './carte/infosCarte';
import { Bouton, Panneau, Texte } from './ui';

// Nom d'une carte et sa rareté, pour les messages.
export function nomCarteEchangee(carte: CarteEchangee): string {
  return `${infosCarte(carte.idCarte)?.nom ?? carte.idCarte} (${carte.rarete})`;
}

function CarteLegendee({ carte, legende }: { carte: CarteEchangee; legende: string }) {
  const infos = infosCarte(carte.idCarte);
  return (
    <View style={styles.carte}>
      <Text style={styles.legende}>{legende}</Text>
      {infos ? <CarteVisuelle carte={infos} rarete={carte.rarete} largeur={96} miniature /> : null}
      <Text style={[styles.rarete, estRareteOr(carte.rarete) && styles.rareteOr]} numberOfLines={1}>
        {carte.rarete}
      </Text>
    </View>
  );
}

// Les deux cartes d'un échange, vues par le joueur : ce qu'il donne et ce qu'il reçoit.
export function ApercuEchange({ donne, recoit }: { donne: CarteEchangee; recoit: CarteEchangee }) {
  return (
    <View style={styles.apercu}>
      <CarteLegendee carte={donne} legende="Tu donnes" />
      <Text style={styles.fleche}>⇄</Text>
      <CarteLegendee carte={recoit} legende="Tu reçois" />
    </View>
  );
}

function LigneEchange({ titre, echange, moi, children }: { titre: string; echange: Echange; moi: 'de' | 'a'; children: ReactNode }) {
  return (
    <Panneau style={styles.ligne}>
      <Texte style={styles.titre}>{titre}</Texte>
      <ApercuEchange
        donne={moi === 'de' ? echange.donne : echange.demande}
        recoit={moi === 'de' ? echange.demande : echange.donne}
      />
      <View style={styles.boutons}>{children}</View>
    </Panneau>
  );
}

// Échanges en cours du joueur connecté ; avec `ami`, seulement ceux avec cet ami.
export function EchangesEnCours({ ami }: { ami?: string }) {
  const { recus, envoyes, termines, oublierTermine, accepter, refuser, annuler } = useEchanges();
  const { amis } = useAmis();
  const [message, setMessage] = useState<string | null>(null);
  const [occupe, setOccupe] = useState(false);
  const nom = (uid: string) => nomJoueur(amis.find((a) => a.uid === uid)?.profil ?? null);
  const avecAmi = (e: Echange) => ami === undefined || e.de === ami || e.a === ami;

  const agir = (action: Promise<string | null>) => {
    setOccupe(true);
    setMessage(null);
    action.then((reponse) => {
      setMessage(reponse);
      setOccupe(false);
    });
  };

  const liste = [
    ...termines.filter(avecAmi).map((e) => (
      <Panneau key={e.id} or style={styles.ligne}>
        <Texte>
          {e.statut === 'acceptee'
            ? `${nom(e.a)} a accepté ton échange : tu reçois ${nomCarteEchangee(e.demande)}.`
            : `${nom(e.a)} a refusé ton échange : ta carte ${nomCarteEchangee(e.donne)} te revient.`}
        </Texte>
        <Bouton titre="OK" variante="discret" onPress={() => oublierTermine(e.id)} style={styles.ok} />
      </Panneau>
    )),
    ...recus.filter(avecAmi).map((e) => (
      <LigneEchange key={e.id} titre={`${nom(e.de)} te propose un échange`} echange={e} moi="a">
        <Bouton titre="Accepter" onPress={() => agir(accepter(e))} desactive={occupe} />
        <Bouton titre="Refuser" variante="discret" onPress={() => agir(refuser(e))} desactive={occupe} />
      </LigneEchange>
    )),
    ...envoyes.filter(avecAmi).map((e) => (
      <LigneEchange key={e.id} titre={`En attente de ${nom(e.a)}`} echange={e} moi="de">
        <Texte doux style={styles.attente}>Ta carte est mise de côté en attendant sa réponse.</Texte>
        <Bouton titre="Annuler" variante="discret" onPress={() => agir(annuler(e))} desactive={occupe} />
      </LigneEchange>
    )),
  ];

  if (liste.length === 0 && !message) return null;
  return (
    <View style={styles.liste}>
      {message ? <Texte style={{ color: couleurs.rouge }}>{message}</Texte> : null}
      {liste}
    </View>
  );
}

const styles = StyleSheet.create({
  liste: {
    gap: 10,
  },
  ligne: {
    gap: 10,
  },
  titre: {
    fontWeight: '800',
  },
  apercu: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  carte: {
    alignItems: 'center',
    gap: 4,
    width: 104,
  },
  legende: {
    color: couleurs.texteDoux,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  rarete: {
    color: couleurs.texte,
    fontSize: 12,
    fontWeight: '700',
  },
  rareteOr: {
    color: couleurs.orClair,
  },
  fleche: {
    color: couleurs.orClair,
    fontSize: 30,
    fontWeight: '900',
  },
  boutons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  attente: {
    flex: 1,
    minWidth: 160,
  },
  ok: {
    alignSelf: 'flex-end',
  },
});
