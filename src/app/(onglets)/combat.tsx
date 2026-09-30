import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { aleatoireAvecGraine } from '../../boosters/tirage';
import { useCollection } from '../../collection/CollectionProvider';
import { carteDeLAction, libelleAction } from '../../combat/libelles';
import { Action, actionsPossibles, CarteEnJeu, creerPartie, jouer, Joueur, joueurQuiJoue, Partie } from '../../combat/partie';
import { cartesDuDeck, catalogueDePartie, deckAuHasard, personnagesEnEssai } from '../../combat/preparation';
import { CarteJeu, PlaceVide } from '../../components/combat/CarteJeu';
import { erreursDeck } from '../../decks/decks';
import { useDecks } from '../../decks/DecksProvider';
import { donnees } from '../../donnees';
import { jouerTourOrdinateur } from '../../ordinateur/ordinateur';
import { useQuetes } from '../../quetes/QuetesProvider';

type Mode = 'ordinateur' | 'deux';

// Délai avant que l'ordinateur joue, pour laisser voir le plateau.
const DELAI_ORDINATEUR = 700;

export default function Combat() {
  const { personnages, sorts, regles } = donnees();
  const { collection } = useCollection();
  const { decks, choisi } = useDecks();
  const { signaler } = useQuetes();

  const catalogue = useMemo(() => catalogueDePartie({ personnages, sorts }, regles), [personnages, sorts, regles]);
  const enEssai = useMemo(() => new Set(personnagesEnEssai({ personnages, sorts }).map((p) => p.id)), [personnages, sorts]);
  const textes = useMemo(
    () =>
      new Map<string, string | null>([
        ...personnages.map((p): [string, string | null] => [p.id, p.effet?.texte ?? null]),
        ...sorts.map((s): [string, string | null] => [s.id, s.effet]),
      ]),
    [personnages, sorts],
  );

  const [mode, setMode] = useState<Mode>('ordinateur');
  const [partie, setPartie] = useState<Partie | null>(null);
  const [selection, setSelection] = useState<string | null>(null);
  // En partie à deux : joueur qui a pris l'appareil (l'écran se cache au changement de joueur).
  const [devant, setDevant] = useState<0 | 1>(0);
  const signalee = useRef(false);

  // Deck du joueur 1 : le deck choisi s'il est valide (les cartes sans stats jouent avec les valeurs d'essai).
  const deckChoisi = decks.find((d) => d.id === choisi) ?? null;
  const erreurs = deckChoisi
    ? erreursDeck(deckChoisi, { regles, personnages: catalogue.personnages, sorts, collection })
    : ['Aucun deck choisi.'];

  const commencer = () => {
    const aleatoire = aleatoireAvecGraine(Date.now() % 4294967296);
    const deck1 = deckChoisi && erreurs.length === 0 ? cartesDuDeck(deckChoisi) : deckAuHasard(catalogue, regles, aleatoire);
    const nouvelle = creerPartie({ decks: [deck1, deckAuHasard(catalogue, regles, aleatoire)], catalogue, regles, aleatoire });
    signalee.current = false;
    setSelection(null);
    setDevant(nouvelle.actif);
    setPartie(nouvelle);
  };

  // Tour de l'ordinateur (joueur 2), ou sa réaction à un effet du joueur 1.
  useEffect(() => {
    if (!partie || mode !== 'ordinateur' || joueurQuiJoue(partie) !== 1 || partie.vainqueur !== null) return;
    const minuteur = setTimeout(() => setPartie(jouerTourOrdinateur(partie).partie), DELAI_ORDINATEUR);
    return () => clearTimeout(minuteur);
  }, [partie, mode]);

  // Fin de partie : avancée des quêtes, une seule fois par partie.
  useEffect(() => {
    if (!partie || partie.vainqueur === null || signalee.current) return;
    signalee.current = true;
    signaler({ type: 'jouer_combats' });
    if (mode === 'ordinateur' && partie.vainqueur === 0) signaler({ type: 'gagner_combats' });
  }, [partie, mode, signaler]);

  if (!partie) {
    return (
      <ScrollView style={styles.fond} contentContainerStyle={styles.contenu}>
        <Text style={styles.titre}>Combat</Text>
        <Text>
          Fais tomber la moyenne adverse sous 1. Règles provisoires : {regles.actions_par_tour} actions par tour, main
          de départ de {regles.main_depart} cartes.
        </Text>
        <View style={styles.rangee}>
          <Choix actif={mode === 'ordinateur'} texte="Partir en partiel (contre l'ordinateur)" onPress={() => setMode('ordinateur')} />
          <Choix actif={mode === 'deux'} texte="À deux sur cet appareil" onPress={() => setMode('deux')} />
        </View>
        <Text style={styles.sousTitre}>Deck</Text>
        {deckChoisi && erreurs.length === 0 ? (
          <Text>Joueur 1 : ton deck « {deckChoisi.nom} ».</Text>
        ) : (
          <Text>
            Joueur 1 : deck tiré au hasard ({deckChoisi ? `« ${deckChoisi.nom} » n'est pas valide : ${erreurs[0]}` : erreurs[0]}
            ).
          </Text>
        )}
        <Text>Joueur 2 : deck tiré au hasard.</Text>
        {enEssai.size > 0 ? (
          <Text style={styles.avertissement}>
            {enEssai.size} personnages sur {personnages.length} n’ont pas encore de vie ni d’attaque : ils jouent avec{' '}
            {regles.partie_essai.vie} de vie et {regles.partie_essai.attaque} d’attaque, valeurs d’essai réglées dans
            data/regles.json.
          </Text>
        ) : null}
        <Button title="Lancer la partie" onPress={commencer} />
      </ScrollView>
    );
  }

  // Joueur qui doit jouer : le joueur actif, ou celui qui peut réagir à un effet.
  const qui = joueurQuiJoue(partie);
  // Joueur dont on montre la main : toi contre l'ordinateur, celui qui joue à deux.
  const moi: 0 | 1 = mode === 'ordinateur' ? 0 : qui;
  const autre: 0 | 1 = moi === 0 ? 1 : 0;
  const nomJoueur = (indice: 0 | 1) =>
    mode === 'ordinateur' ? (indice === 0 ? 'Toi' : "L'ordinateur") : `Joueur ${indice + 1}`;

  if (mode === 'deux' && partie.vainqueur === null && devant !== qui) {
    return (
      <View style={[styles.fond, styles.centre]}>
        <Text style={styles.titre}>
          {partie.reaction ? `Le joueur ${qui + 1} peut réagir` : `Au tour du joueur ${qui + 1}`}
        </Text>
        <Text>Passe l’appareil sans regarder sa main.</Text>
        <Button title={`Je suis le joueur ${qui + 1}`} onPress={() => setDevant(qui)} />
      </View>
    );
  }

  const aMoi = qui === moi && partie.vainqueur === null;
  const reaction = partie.reaction;
  const actions = aMoi ? actionsPossibles(partie) : [];
  const actionsCarte = selection ? actions.filter((a) => carteDeLAction(a) === selection) : [];

  const faire = (action: Action) => {
    const resultat = jouer(partie, action);
    if (!resultat.ok) return;
    setSelection(null);
    setPartie(resultat.partie);
  };

  const carte = (c: CarteEnJeu, choisissable: boolean) => (
    <CarteJeu
      key={c.uid}
      partie={partie}
      carte={c}
      texteEffet={textes.get(c.idCarte) ?? null}
      essai={enEssai.has(c.idCarte)}
      selectionnee={selection === c.uid}
      onPress={choisissable ? () => setSelection(selection === c.uid ? null : c.uid) : undefined}
    />
  );

  const zone = (indice: 0 | 1) => {
    const joueur: Joueur = partie.joueurs[indice];
    const miens = indice === moi && aMoi && !reaction;
    return (
      <View style={[styles.zone, partie.actif === indice && styles.zoneActive]}>
        <Text style={styles.sousTitre}>
          {nomJoueur(indice)} · moyenne {joueur.moyenne}
        </Text>
        <Text style={styles.petit}>
          Main {joueur.main.length} · pioche {joueur.pioche.length} · licenciement {joueur.licenciement.length}
        </Text>
        <Text style={styles.petit}>Salle de classe</Text>
        <View style={styles.rangee}>
          {joueur.salleDeClasse.map((c, place) => (c ? carte(c, miens) : <PlaceVide key={place} numero={place + 1} />))}
        </View>
        <Text style={styles.petit}>Salle des profs</Text>
        <View style={styles.rangee}>
          {joueur.salleDesProfs.length > 0 ? (
            joueur.salleDesProfs.map((c) => carte(c, miens))
          ) : (
            <Text style={styles.petit}>(vide)</Text>
          )}
        </View>
      </View>
    );
  };

  const vainqueur = partie.vainqueur;
  const titreFin =
    vainqueur === null
      ? null
      : mode === 'ordinateur'
        ? vainqueur === 0
          ? 'Victoire !'
          : 'Défaite…'
        : `Le joueur ${vainqueur + 1} gagne !`;

  return (
    <ScrollView style={styles.fond} contentContainerStyle={styles.contenu}>
      {titreFin ? (
        <View style={styles.fin}>
          <Text style={styles.titre}>{titreFin}</Text>
          <Text>
            Moyennes : {nomJoueur(0)} {partie.joueurs[0].moyenne}, {nomJoueur(1)} {partie.joueurs[1].moyenne}, en{' '}
            {partie.tour} tours.
          </Text>
          <View style={styles.rangee}>
            <Button title="Rejouer" onPress={commencer} />
            <Button title="Retour" onPress={() => setPartie(null)} />
          </View>
        </View>
      ) : (
        <Text style={styles.entete}>
          Tour {partie.tour} · {partie.actif === moi ? 'à toi' : `à ${nomJoueur(partie.actif).toLowerCase()}`} ·{' '}
          {partie.actionsRestantes} action{partie.actionsRestantes > 1 ? 's' : ''} restante
          {partie.actionsRestantes > 1 ? 's' : ''}
        </Text>
      )}

      {zone(autre)}
      {zone(moi)}

      <View style={styles.zone}>
        <Text style={styles.sousTitre}>Ta main{mode === 'deux' ? ` (joueur ${moi + 1})` : ''}</Text>
        <View style={styles.rangee}>
          {partie.joueurs[moi].main.length > 0 ? (
            partie.joueurs[moi].main.map((c) => carte(c, aMoi && !reaction))
          ) : (
            <Text style={styles.petit}>(vide)</Text>
          )}
        </View>
      </View>

      {aMoi && reaction ? (
        <View style={[styles.zone, styles.reaction]}>
          <Text style={styles.sousTitre}>
            {nomJoueur(partie.actif)} {reaction.genre === 'sort' ? `joue le sort ${reaction.source.nom}` : `utilise l'effet de ${reaction.source.nom}`}
          </Text>
          {textes.get(reaction.source.idCarte) ? <Text style={styles.petit}>{textes.get(reaction.source.idCarte)}</Text> : null}
          <Text style={styles.petit}>Tu peux réagir avant que l’effet s’applique.</Text>
          {actions.map((action, i) => (
            <Button key={i} title={libelleAction(partie, action)} onPress={() => faire(action)} />
          ))}
        </View>
      ) : null}

      {aMoi && !reaction ? (
        <View style={styles.zone}>
          <Text style={styles.sousTitre}>Actions</Text>
          {selection === null ? (
            <Text style={styles.petit}>Touche une de tes cartes pour voir ce qu’elle peut faire.</Text>
          ) : actionsCarte.length === 0 ? (
            <Text style={styles.petit}>Cette carte ne peut rien faire pour l’instant.</Text>
          ) : (
            actionsCarte.map((action, i) => (
              <Button key={i} title={libelleAction(partie, action)} onPress={() => faire(action)} />
            ))
          )}
          <View style={styles.rangee}>
            {actions.some((a) => a.type === 'piocher') ? (
              <Button title="Piocher une carte" onPress={() => faire({ type: 'piocher' })} />
            ) : null}
            <Button title="Finir le tour" onPress={() => faire({ type: 'finir_tour' })} />
          </View>
        </View>
      ) : null}

      <View style={styles.zone}>
        <Text style={styles.sousTitre}>Journal</Text>
        {partie.journal
          .slice(-12)
          .reverse()
          .map((ligne, i) => (
            <Text key={i} style={styles.petit}>
              {ligne}
            </Text>
          ))}
      </View>

      {vainqueur === null ? <Button title="Abandonner la partie" color="#b00020" onPress={() => setPartie(null)} /> : null}
    </ScrollView>
  );
}

function Choix({ actif, texte, onPress }: { actif: boolean; texte: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.choix, actif && styles.choixActif]}>
      <Text style={actif ? styles.choixTexteActif : undefined}>{texte}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fond: {
    flex: 1,
    backgroundColor: '#fff',
  },
  contenu: {
    padding: 16,
    gap: 12,
  },
  centre: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 16,
  },
  titre: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  sousTitre: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  entete: {
    fontWeight: '600',
  },
  petit: {
    fontSize: 12,
    color: '#555',
  },
  avertissement: {
    color: '#a05a00',
  },
  rangee: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  zone: {
    gap: 6,
    padding: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#ccc',
    borderRadius: 8,
  },
  reaction: {
    borderColor: '#a05a00',
    borderWidth: 2,
  },
  zoneActive: {
    borderColor: '#1a5fd0',
    borderWidth: 2,
  },
  fin: {
    gap: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#fff7e0',
  },
  choix: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#1a5fd0',
    borderRadius: 16,
  },
  choixActif: {
    backgroundColor: '#1a5fd0',
  },
  choixTexteActif: {
    color: '#fff',
  },
});
