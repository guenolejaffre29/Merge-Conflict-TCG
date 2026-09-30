import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { aleatoireAvecGraine } from '../../boosters/tirage';
import { useCollection } from '../../collection/CollectionProvider';
import { carteDeLAction, carteParUid, libelleAction } from '../../combat/libelles';
import {
  Action,
  actionsPossibles,
  CarteEnJeu,
  cartesDuPlateau,
  creerPartie,
  jouer,
  joueurQuiJoue,
  Partie,
} from '../../combat/partie';
import { cartesDuDeck, catalogueDePartie, deckAuHasard, personnagesEnEssai } from '../../combat/preparation';
import {
  BarreAnimee,
  CarteAnimee,
  ChiffreFlottant,
  Disparition,
  DUREE_SCENE,
  SceneJouee,
  Secousse,
} from '../../components/combat/Animations';
import { CarteJeu, etatsDeCarte, PlaceVide, Surbrillance } from '../../components/combat/CarteJeu';
import { CLE_MOYENNE, clePlace, rangerActions } from '../../components/combat/cibles';
import { cleMoyenneDe, evenementsVisuels, Mort, retourDAction, variationDe } from '../../components/combat/scene';
import { Bouton, EcranDefilant, Panneau, Pastille, SousTitre, Texte, Titre } from '../../components/ui';
import { erreursDeck } from '../../decks/decks';
import { partieDuDefi } from '../../defi/defi';
import { useDefi } from '../../defi/DefiProvider';
import { useDecks } from '../../decks/DecksProvider';
import { donnees } from '../../donnees';
import { useHistorique } from '../../historique/HistoriqueProvider';
import { jouerTourOrdinateur } from '../../ordinateur/ordinateur';
import { useQuetes } from '../../quetes/QuetesProvider';
import { jouerSon, vibrer } from '../../sons/sons';
import { couleurs, degrades } from '../../theme/theme';

type Mode = 'ordinateur' | 'deux';

// Délai avant que l'ordinateur joue, pour laisser voir le plateau.
const DELAI_ORDINATEUR = 700;
// L'ordinateur joue ses actions une à une : un peu plus d'attente après un coup, pour le voir.
const DELAI_ACTION = 450;
const DELAI_APRES_COUP = 850;

export default function Combat() {
  const { personnages, sorts, regles } = donnees();
  const { collection } = useCollection();
  const { decks, choisi } = useDecks();
  const { signaler } = useQuetes();
  const { defi, gagneAujourdhui, serie, recompense, victoire } = useDefi();
  const { enregistrer } = useHistorique();
  const { width } = useWindowDimensions();

  const catalogue = useMemo(() => catalogueDePartie({ personnages, sorts }, regles), [personnages, sorts, regles]);
  const enEssai = useMemo(
    () => new Set(personnagesEnEssai({ personnages, sorts }).map((p) => p.id)),
    [personnages, sorts],
  );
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
  // Cible touchée quand plusieurs actions la visent (ex. attaquer ou utiliser l'effet) : on demande laquelle.
  const [choixCible, setChoixCible] = useState<string | null>(null);
  // En partie à deux : joueur qui a pris l'appareil (l'écran se cache au changement de joueur).
  const [devant, setDevant] = useState<0 | 1>(0);
  // Défi du jour en cours (null : partie ordinaire), et s'il était déjà gagné au lancement.
  const [defiEnCours, setDefiEnCours] = useState<{ jour: string; dejaGagne: boolean } | null>(null);
  // Dernière action jouée, pour ses animations.
  const [scene, setScene] = useState<SceneJouee | null>(null);
  // Actions du tour de l'ordinateur qui restent à montrer.
  const [fileOrdinateur, setFileOrdinateur] = useState<Action[]>([]);
  const numeroScene = useRef(0);
  const signalee = useRef(false);

  // Deck du joueur 1 : le deck choisi s'il est valide (les cartes sans stats jouent avec les valeurs d'essai).
  const deckChoisi = decks.find((d) => d.id === choisi) ?? null;
  const erreurs = deckChoisi
    ? erreursDeck(deckChoisi, { regles, personnages: catalogue.personnages, sorts, collection })
    : ['Aucun deck choisi.'];

  const lancer = (nouvelle: Partie) => {
    signalee.current = false;
    setSelection(null);
    setChoixCible(null);
    setScene(null);
    setFileOrdinateur([]);
    setDevant(nouvelle.actif);
    setPartie(nouvelle);
  };

  const quitter = () => {
    setFileOrdinateur([]);
    setPartie(null);
  };

  // Joue une action (du joueur ou de l'ordinateur) avec ses animations, son son et sa vibration.
  const appliquer = useCallback(
    (avant: Partie, action: Action): boolean => {
      const resultat = jouer(avant, action);
      if (!resultat.ok) return false;
      const evenements = evenementsVisuels(avant, resultat.partie, action);
      const { son, vibration } = retourDAction(action, evenements, mode === 'ordinateur' ? 0 : null);
      if (son) jouerSon(son);
      if (vibration) vibrer(vibration);
      numeroScene.current += 1;
      setScene({ ...evenements, id: numeroScene.current });
      setPartie(resultat.partie);
      return true;
    },
    [mode],
  );

  // Le défi du jour se joue contre l'ordinateur, avec les decks du jour.
  const commencerDefi = () => {
    setMode('ordinateur');
    setDefiEnCours({ jour: defi.jour, dejaGagne: gagneAujourdhui });
    lancer(partieDuDefi(defi, catalogue, regles));
  };

  const commencer = () => {
    setDefiEnCours(null);
    const aleatoire = aleatoireAvecGraine(Date.now() % 4294967296);
    const deck1 =
      deckChoisi && erreurs.length === 0 ? cartesDuDeck(deckChoisi) : deckAuHasard(catalogue, regles, aleatoire);
    lancer(
      creerPartie({
        decks: [deck1, deckAuHasard(catalogue, regles, aleatoire)],
        catalogue,
        regles,
        aleatoire,
      }),
    );
  };

  // Tour de l'ordinateur (joueur 2), ou sa réaction à un effet du joueur 1 : il choisit tout son tour,
  // puis ses actions sont jouées une à une pour qu'on voie chaque coup.
  const coupVisible = scene !== null && (scene.attaquant !== null || scene.variations.length > 0);
  useEffect(() => {
    if (!partie || mode !== 'ordinateur' || partie.vainqueur !== null) return;
    if (fileOrdinateur.length > 0) {
      const minuteur = setTimeout(
        () => {
          const [action, ...reste] = fileOrdinateur;
          setFileOrdinateur(reste);
          appliquer(partie, action);
        },
        coupVisible ? DELAI_APRES_COUP : DELAI_ACTION,
      );
      return () => clearTimeout(minuteur);
    }
    if (joueurQuiJoue(partie) !== 1) return;
    const minuteur = setTimeout(() => {
      const [action, ...reste] = jouerTourOrdinateur(partie).actions;
      if (!action) return;
      setFileOrdinateur(reste);
      appliquer(partie, action);
    }, DELAI_ORDINATEUR);
    return () => clearTimeout(minuteur);
  }, [partie, mode, fileOrdinateur, appliquer, coupVisible]);

  // Les cartes licenciées restent affichées le temps de leur animation.
  useEffect(() => {
    if (!scene) return;
    const minuteur = setTimeout(() => setScene(null), DUREE_SCENE);
    return () => clearTimeout(minuteur);
  }, [scene]);

  // Fin de partie, une seule fois par partie : quêtes, défi du jour et historique.
  useEffect(() => {
    if (!partie || partie.vainqueur === null || signalee.current) return;
    signalee.current = true;
    signaler({ type: 'jouer_combats' });
    if (mode === 'ordinateur' && partie.vainqueur === 0) signaler({ type: 'gagner_combats' });
    if (defiEnCours && partie.vainqueur === 0) victoire(defiEnCours.jour);
    enregistrer(partie, defiEnCours ? 'defi' : mode);
    // À deux, il y a toujours un gagnant devant l'écran.
    const gagne = mode === 'deux' || partie.vainqueur === 0;
    setTimeout(() => {
      jouerSon(gagne ? 'victoire' : 'defaite');
      vibrer(gagne ? 'succes' : 'forte');
    }, 450);
  }, [partie, mode, signaler, defiEnCours, victoire, enregistrer]);

  if (!partie) {
    return (
      <EcranDefilant>
        <Titre>Combat</Titre>
        <Panneau or style={styles.defi}>
          <View style={styles.defiEnTete}>
            <Pastille or>Défi du jour</Pastille>
            {serie > 0 ? (
              <Text style={styles.serie}>
                🔥 {serie} jour{serie > 1 ? 's' : ''} d’affilée
              </Text>
            ) : null}
          </View>
          <Text style={styles.defiNom}>{defi.variante.nom}</Text>
          <Texte>{defi.variante.texte}</Texte>
          <Texte doux style={styles.petit}>
            Decks imposés contre l’ordinateur, les mêmes pour tous les joueurs aujourd’hui.{' '}
            {gagneAujourdhui
              ? 'Réussi aujourd’hui ✓ : reviens demain pour un nouveau défi.'
              : recompense > 0
                ? `Première victoire du jour : ${recompense} booster${recompense > 1 ? 's' : ''} bonus.`
                : ''}
          </Texte>
          <Bouton
            titre={gagneAujourdhui ? 'Rejouer le défi' : 'Relever le défi'}
            variante={gagneAujourdhui ? 'violet' : 'or'}
            onPress={commencerDefi}
          />
        </Panneau>
        <SousTitre>Partie libre</SousTitre>
        <Panneau>
          <Texte>Fais tomber la moyenne adverse sous 1.</Texte>
          <Texte doux>
            Règles provisoires : {regles.actions_par_tour} actions par tour, main de départ de {regles.main_depart}{' '}
            cartes.
          </Texte>
        </Panneau>
        <SousTitre>Adversaire</SousTitre>
        <View style={styles.choixRangee}>
          <Choix
            actif={mode === 'ordinateur'}
            titre="Partir en partiel"
            detail="Contre l'ordinateur"
            onPress={() => setMode('ordinateur')}
          />
          <Choix actif={mode === 'deux'} titre="À deux" detail="Sur cet appareil" onPress={() => setMode('deux')} />
        </View>
        <SousTitre>Deck</SousTitre>
        <Panneau>
          {deckChoisi && erreurs.length === 0 ? (
            <Texte>Joueur 1 : ton deck « {deckChoisi.nom} ».</Texte>
          ) : (
            <Texte>
              Joueur 1 : deck tiré au hasard (
              {deckChoisi ? `« ${deckChoisi.nom} » n'est pas valide : ${erreurs[0]}` : erreurs[0]}).
            </Texte>
          )}
          <Texte>Joueur 2 : deck tiré au hasard.</Texte>
          {enEssai.size > 0 ? (
            <Texte doux style={styles.petit}>
              {enEssai.size} personnages sur {personnages.length} n’ont pas encore de vie ni d’attaque : ils jouent avec{' '}
              {regles.partie_essai.vie} de vie et {regles.partie_essai.attaque} d’attaque (« essai » sur la carte),
              valeurs réglées dans data/regles.json.
            </Texte>
          ) : null}
        </Panneau>
        <Bouton titre="Lancer la partie" onPress={commencer} />
      </EcranDefilant>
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
      <EcranDefilant>
        <View style={styles.passage}>
          <Titre style={styles.centreTexte}>
            {partie.reaction ? `Le joueur ${qui + 1} peut réagir` : `Au tour du joueur ${qui + 1}`}
          </Titre>
          <Texte doux style={styles.centreTexte}>
            Passe l’appareil sans regarder sa main.
          </Texte>
          <Bouton titre={`Je suis le joueur ${qui + 1}`} onPress={() => setDevant(qui)} />
        </View>
      </EcranDefilant>
    );
  }

  const aMoi = qui === moi && partie.vainqueur === null;
  const reaction = partie.reaction;
  // Pendant une réaction, on répond avec les boutons : les cartes ne se choisissent pas.
  const peutChoisir = aMoi && !reaction;
  const actions = aMoi ? actionsPossibles(partie) : [];
  const actionsCarte = selection && peutChoisir ? actions.filter((a) => carteDeLAction(a) === selection) : [];

  // Ce qu'on peut toucher pour jouer la carte choisie.
  const visibles = new Set([
    ...cartesDuPlateau(partie.joueurs[0]).map((c) => c.uid),
    ...cartesDuPlateau(partie.joueurs[1]).map((c) => c.uid),
    ...partie.joueurs[moi].main.map((c) => c.uid),
  ]);
  const { parCible, enBoutons } = rangerActions(actionsCarte, visibles);
  const carteChoisie = selection ? (carteParUid(partie, selection) ?? null) : null;

  const faire = (action: Action) => {
    if (!appliquer(partie, action)) return;
    setSelection(null);
    setChoixCible(null);
  };

  // Toucher une cible : on joue l'action, ou on demande laquelle si plusieurs la visent.
  const viser = (cle: string) => {
    const possibles = parCible.get(cle) ?? [];
    if (possibles.length === 1) faire(possibles[0]);
    else setChoixCible(cle);
  };

  const choisir = (uid: string | null) => {
    setChoixCible(null);
    setSelection(uid);
  };

  // Largeur des cartes : trois places de salle de classe côte à côte.
  const largeurUtile = Math.min(width, 900) - 32 - 24;
  const largeurCarte = Math.min(118, Math.floor((largeurUtile - 2 * 10) / 3));
  const largeurMain = Math.min(104, largeurCarte);

  const carte = (c: CarteEnJeu, indice: 0 | 1, choisissable: boolean, largeur = largeurCarte) => {
    const cible = parCible.has(c.uid);
    const surbrillance: Surbrillance = cible ? 'cible' : selection === c.uid ? 'selection' : null;
    const onPress = cible
      ? () => viser(c.uid)
      : choisissable
        ? () => choisir(selection === c.uid ? null : c.uid)
        : undefined;
    return (
      <CarteAnimee key={c.uid} scene={scene} uid={c.uid} versLeHaut={indice === moi} largeur={largeur}>
        <CarteJeu
          partie={partie}
          carte={c}
          essai={enEssai.has(c.idCarte)}
          largeur={largeur}
          surbrillance={surbrillance}
          attenuee={selection !== null && !cible && selection !== c.uid && parCible.size > 0}
          onPress={onPress}
        />
      </CarteAnimee>
    );
  };

  // Carte licenciée par la dernière action, qui s'efface à sa place.
  const fantome = (mort: Mort, largeur: number, style?: object) => (
    <Disparition key={`fantome-${mort.carte.uid}`} style={style}>
      <CarteAnimee scene={scene} uid={mort.carte.uid} versLeHaut={mort.joueur === moi} largeur={largeur}>
        <CarteJeu partie={partie} carte={mort.carte} essai={enEssai.has(mort.carte.idCarte)} largeur={largeur} />
      </CarteAnimee>
    </Disparition>
  );
  const mortsDe = (indice: 0 | 1, zone: Mort['zone']) =>
    (scene?.morts ?? []).filter((m) => m.joueur === indice && m.zone === zone);

  const salleDeClasse = (indice: 0 | 1) => {
    const miens = indice === moi && peutChoisir;
    const morts = mortsDe(indice, 'classe');
    return (
      <View style={[styles.rangee, scene?.attaquant?.joueur === indice && styles.rangeeDevant]}>
        {partie.joueurs[indice].salleDeClasse.map((c, place) => {
          const cible = !c && miens && parCible.has(clePlace(place));
          const mort = morts.find((m) => m.place === place);
          return (
            <View key={`place-${place}`}>
              {c ? (
                carte(c, indice, miens)
              ) : (
                <PlaceVide
                  numero={place + 1}
                  largeur={largeurCarte}
                  cible={cible}
                  onPress={cible ? () => viser(clePlace(place)) : undefined}
                />
              )}
              {mort ? fantome(mort, largeurCarte, styles.fantome) : null}
            </View>
          );
        })}
      </View>
    );
  };

  const salleDesProfs = (indice: 0 | 1) => {
    const cartes = partie.joueurs[indice].salleDesProfs.map((c) =>
      carte(c, indice, indice === moi && peutChoisir, largeurMain),
    );
    // Les cartes licenciées s'effacent à la place qu'elles avaient.
    for (const mort of [...mortsDe(indice, 'profs')].sort((a, b) => a.place - b.place)) {
      cartes.splice(mort.place, 0, fantome(mort, largeurMain));
    }
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.defile}>
        {cartes.length > 0 ? cartes : <Text style={styles.vide}>Salle des profs vide</Text>}
      </ScrollView>
    );
  };

  const enTete = (indice: 0 | 1) => {
    const joueur = partie.joueurs[indice];
    const visee = indice === autre && parCible.has(CLE_MOYENNE);
    const variation = variationDe(scene, cleMoyenneDe(indice));
    return (
      <Secousse jeton={variation < 0 && scene ? scene.id : null} amplitude={8} style={styles.devantSiBouge}>
        <Pressable
          onPress={visee ? () => viser(CLE_MOYENNE) : undefined}
          disabled={!visee}
          accessibilityLabel={visee ? 'Attaquer la moyenne adverse' : undefined}
          style={[styles.enTete, partie.actif === indice && styles.enTeteActif, visee && styles.enTeteVise]}
        >
          <View style={styles.enTeteLigne}>
            <Text style={styles.joueurNom}>{nomJoueur(indice)}</Text>
            {partie.actif === indice && partie.vainqueur === null ? <Pastille or>À son tour</Pastille> : null}
            <View style={styles.moyenne}>
              {visee ? <Text style={styles.viseur}>🎯</Text> : null}
              <Text style={[styles.moyenneValeur, joueur.moyenne < 8 && styles.moyenneBasse]}>{joueur.moyenne}</Text>
              <Text style={styles.moyenneSur}>/{regles.moyenne_depart}</Text>
              {variation !== 0 && scene ? (
                <ChiffreFlottant key={scene.id} valeur={variation} style={styles.chiffreMoyenne} />
              ) : null}
            </View>
          </View>
          <View style={styles.barre}>
            <BarreAnimee
              part={Math.max(0, Math.min(1, joueur.moyenne / regles.moyenne_depart))}
              colors={joueur.moyenne < 8 ? ['#F07A8C', couleurs.rouge] : degrades.or}
            />
          </View>
          <Text style={styles.compteurs}>
            {visee
              ? 'Touche ici pour attaquer la moyenne'
              : `Main ${joueur.main.length} · Pioche ${joueur.pioche.length} · Licenciés ${joueur.licenciement.length}`}
          </Text>
        </Pressable>
      </Secousse>
    );
  };

  const vainqueur = partie.vainqueur;
  const titreFin =
    vainqueur === null
      ? null
      : mode === 'ordinateur'
        ? vainqueur === 0
          ? defiEnCours
            ? 'Défi réussi !'
            : 'Victoire !'
          : 'Défaite…'
        : `Le joueur ${vainqueur + 1} gagne !`;
  const messageDefi =
    !defiEnCours || vainqueur === null
      ? null
      : vainqueur !== 0
        ? 'Même défi, mêmes cartes : retente ta chance.'
        : defiEnCours.dejaGagne || recompense === 0
          ? 'Tu avais déjà gagné le défi aujourd’hui.'
          : `+${recompense} booster${recompense > 1 ? 's' : ''} bonus, à ouvrir dans l’onglet Boosters.`;

  const possiblesChoix = choixCible ? (parCible.get(choixCible) ?? []) : [];
  const texteEffet = carteChoisie ? (textes.get(carteChoisie.idCarte) ?? null) : null;
  const etatsChoisie = carteChoisie ? etatsDeCarte(partie, carteChoisie) : [];

  return (
    <EcranDefilant gap={12}>
      {titreFin ? (
        <Panneau or style={styles.fin}>
          <Titre style={styles.centreTexte}>{titreFin}</Titre>
          <Texte doux style={styles.centreTexte}>
            Moyennes : {nomJoueur(0)} {partie.joueurs[0].moyenne}, {nomJoueur(1)} {partie.joueurs[1].moyenne}, en{' '}
            {partie.tour} tours.
          </Texte>
          {messageDefi ? <Texte style={[styles.centreTexte, styles.messageDefi]}>{messageDefi}</Texte> : null}
          <View style={styles.choixRangee}>
            <Bouton titre="Rejouer" onPress={defiEnCours ? commencerDefi : commencer} style={styles.flex} />
            <Bouton titre="Retour" variante="violet" onPress={quitter} style={styles.flex} />
          </View>
        </Panneau>
      ) : (
        <View style={styles.bandeau}>
          <Text style={styles.tour}>
            {defiEnCours ? 'Défi · ' : ''}Tour {partie.tour}
          </Text>
          <Text style={styles.bandeauTexte}>
            {reaction
              ? aMoi
                ? 'À toi de réagir'
                : `${nomJoueur(qui)} réfléchit…`
              : aMoi
                ? 'À toi de jouer'
                : `${nomJoueur(partie.actif)} joue…`}
          </Text>
          <View style={styles.pointsAction}>
            {Array.from({ length: Math.max(partie.actionsRestantes, 0) }, (_, i) => (
              <View key={i} style={styles.pointAction} />
            ))}
            <Text style={styles.pointsTexte}>
              {partie.actionsRestantes} action{partie.actionsRestantes > 1 ? 's' : ''}
            </Text>
          </View>
        </View>
      )}

      {/* Plateau : l'adversaire en haut, en miroir, et soi en bas. */}
      <LinearGradient colors={['#2A1238', '#1B0B26', '#2A1238']} style={styles.plateau}>
        {enTete(autre)}
        <Text style={styles.zoneTitre}>Salle des profs</Text>
        {salleDesProfs(autre)}
        <Text style={styles.zoneTitre}>Salle de classe</Text>
        {salleDeClasse(autre)}
        <View style={styles.ligneMilieu}>
          <View style={styles.trait} />
          <Text style={styles.vs}>VS</Text>
          <View style={styles.trait} />
        </View>
        {salleDeClasse(moi)}
        <Text style={styles.zoneTitre}>Salle des profs</Text>
        {salleDesProfs(moi)}
        {enTete(moi)}
      </LinearGradient>

      <View style={styles.mainEnTete}>
        <SousTitre>Ta main{mode === 'deux' ? ` (joueur ${moi + 1})` : ''}</SousTitre>
        <Texte doux style={styles.petit}>
          {partie.joueurs[moi].main.length} carte{partie.joueurs[moi].main.length > 1 ? 's' : ''}
        </Texte>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.defile}>
        {partie.joueurs[moi].main.length > 0 ? (
          partie.joueurs[moi].main.map((c) => carte(c, moi, peutChoisir, largeurMain))
        ) : (
          <Text style={styles.vide}>Main vide</Text>
        )}
      </ScrollView>

      {aMoi && reaction ? (
        <Panneau or style={styles.reaction}>
          <SousTitre>
            {nomJoueur(partie.actif)}{' '}
            {reaction.genre === 'sort'
              ? `joue le sort ${reaction.source.nom}`
              : `utilise l'effet de ${reaction.source.nom}`}
          </SousTitre>
          {textes.get(reaction.source.idCarte) ? <Texte>{textes.get(reaction.source.idCarte)}</Texte> : null}
          <Texte doux>Tu peux réagir avant que l’effet s’applique.</Texte>
          {actions.map((action, i) => (
            <Bouton
              key={i}
              titre={libelleAction(partie, action)}
              variante={action.type === 'laisser_passer' ? 'violet' : 'or'}
              onPress={() => faire(action)}
            />
          ))}
        </Panneau>
      ) : null}

      {peutChoisir ? (
        <Panneau or={carteChoisie !== null}>
          {carteChoisie === null ? (
            <Texte doux>Touche une de tes cartes pour voir ce qu’elle peut faire.</Texte>
          ) : (
            <>
              <View style={styles.choisieEnTete}>
                <Text style={styles.choisieNom}>{carteChoisie.nom}</Text>
                <Bouton titre="Annuler" variante="discret" onPress={() => choisir(null)} />
              </View>
              {carteChoisie.nomEffet || texteEffet ? (
                <Text style={styles.choisieEffet}>
                  {carteChoisie.genre === 'sort' ? 'Sort' : `Effet « ${carteChoisie.nomEffet} »`}
                  {texteEffet ? ` : ${texteEffet}` : ''}
                  {!carteChoisie.regle ? ' (pas encore programmé)' : ''}
                </Text>
              ) : null}
              {etatsChoisie.length > 0 ? (
                <Texte doux style={styles.petit}>
                  {etatsChoisie.join(' · ')}
                </Texte>
              ) : null}
              {choixCible ? (
                <>
                  <Texte>Que faire sur cette cible ?</Texte>
                  {possiblesChoix.map((action, i) => (
                    <Bouton key={i} titre={libelleAction(partie, action)} onPress={() => faire(action)} />
                  ))}
                </>
              ) : (
                <>
                  {parCible.size > 0 ? (
                    <Texte style={styles.consigne}>
                      🎯 Touche une cible en surbrillance{parCible.has(CLE_MOYENNE) ? ' (ou la moyenne adverse)' : ''}.
                    </Texte>
                  ) : null}
                  {enBoutons.map((action, i) => (
                    <Bouton
                      key={i}
                      titre={libelleAction(partie, action)}
                      variante="violet"
                      onPress={() => faire(action)}
                    />
                  ))}
                  {parCible.size === 0 && enBoutons.length === 0 ? (
                    <Texte doux>Cette carte ne peut rien faire pour l’instant.</Texte>
                  ) : null}
                </>
              )}
            </>
          )}
          <View style={styles.choixRangee}>
            {actions.some((a) => a.type === 'piocher') ? (
              <Bouton
                titre="Piocher"
                variante="violet"
                onPress={() => faire({ type: 'piocher' })}
                style={styles.flex}
              />
            ) : null}
            <Bouton titre="Finir le tour" onPress={() => faire({ type: 'finir_tour' })} style={styles.flex} />
          </View>
        </Panneau>
      ) : null}

      <Panneau>
        <SousTitre>Journal</SousTitre>
        {partie.journal
          .slice(-8)
          .reverse()
          .map((ligne, i) => (
            <Text key={i} style={[styles.journal, i === 0 && styles.journalRecent]}>
              {ligne}
            </Text>
          ))}
      </Panneau>

      {vainqueur === null ? <Bouton titre="Abandonner la partie" variante="danger" onPress={quitter} /> : null}
    </EcranDefilant>
  );
}

function Choix({
  actif,
  titre,
  detail,
  onPress,
}: {
  actif: boolean;
  titre: string;
  detail: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.choix, actif && styles.choixActif]}
      accessibilityState={{ selected: actif }}
    >
      <Text style={[styles.choixTitre, actif && styles.choixTitreActif]}>{titre}</Text>
      <Text style={styles.choixDetail}>{detail}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  defi: {
    gap: 8,
  },
  defiEnTete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  defiNom: {
    color: couleurs.orClair,
    fontSize: 22,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  serie: {
    color: couleurs.orClair,
    fontWeight: '800',
  },
  messageDefi: {
    color: couleurs.orClair,
    fontWeight: '800',
  },
  centreTexte: {
    textAlign: 'center',
  },
  petit: {
    fontSize: 13,
  },
  passage: {
    gap: 16,
    paddingTop: 80,
  },
  choixRangee: {
    flexDirection: 'row',
    gap: 10,
  },
  choix: {
    flex: 1,
    padding: 14,
    gap: 4,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: couleurs.violet,
    backgroundColor: couleurs.panneau,
  },
  choixActif: {
    borderColor: couleurs.or,
    backgroundColor: couleurs.panneauClair,
    boxShadow: `0px 0px 12px rgba(216,169,59,0.45)`,
  },
  choixTitre: {
    color: couleurs.texte,
    fontSize: 15,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  choixTitreActif: {
    color: couleurs.orClair,
  },
  choixDetail: {
    color: couleurs.texteDoux,
    fontSize: 13,
  },
  fin: {
    alignItems: 'stretch',
    gap: 12,
  },
  bandeau: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tour: {
    color: couleurs.orClair,
    fontSize: 20,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  bandeauTexte: {
    flex: 1,
    color: couleurs.texte,
    fontSize: 14,
    fontWeight: '700',
  },
  pointsAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pointAction: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: couleurs.orClair,
    boxShadow: `0px 0px 6px ${couleurs.or}`,
  },
  pointsTexte: {
    color: couleurs.texteDoux,
    fontSize: 12,
    marginLeft: 4,
  },
  plateau: {
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: couleurs.violet,
    padding: 12,
    gap: 10,
  },
  enTete: {
    gap: 6,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(58,27,77,0.6)',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  enTeteActif: {
    borderColor: couleurs.or,
  },
  enTeteVise: {
    borderColor: couleurs.rouge,
    boxShadow: `0px 0px 16px ${couleurs.rouge}`,
  },
  enTeteLigne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  joueurNom: {
    color: couleurs.texte,
    fontSize: 15,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  moyenne: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  viseur: {
    fontSize: 16,
    marginRight: 4,
  },
  moyenneValeur: {
    color: couleurs.orClair,
    fontSize: 24,
    fontWeight: '900',
  },
  moyenneBasse: {
    color: '#F07A8C',
  },
  moyenneSur: {
    color: couleurs.texteDoux,
    fontSize: 13,
    fontWeight: '700',
  },
  barre: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: couleurs.violetFonce,
  },
  compteurs: {
    color: couleurs.texteDoux,
    fontSize: 12,
  },
  zoneTitre: {
    color: couleurs.texteDoux,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  rangee: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingTop: 6,
  },
  // La rangée de la carte qui attaque passe au-dessus du reste du plateau pendant son élan.
  rangeeDevant: {
    zIndex: 2,
  },
  fantome: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  devantSiBouge: {
    zIndex: 1,
  },
  chiffreMoyenne: {
    right: 0,
    top: -10,
  },
  defile: {
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 2,
    minHeight: 40,
    alignItems: 'center',
  },
  vide: {
    color: couleurs.texteDoux,
    fontSize: 12,
    fontStyle: 'italic',
  },
  ligneMilieu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  trait: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(216,169,59,0.45)',
  },
  vs: {
    color: couleurs.or,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 2,
  },
  mainEnTete: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  choisieEnTete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  choisieNom: {
    color: couleurs.orClair,
    fontSize: 17,
    fontWeight: '900',
    textTransform: 'uppercase',
    flexShrink: 1,
  },
  choisieEffet: {
    color: couleurs.texte,
    fontSize: 14,
  },
  consigne: {
    color: '#F7A8B6',
    fontWeight: '700',
  },
  reaction: {
    boxShadow: `0px 0px 18px rgba(216,169,59,0.45)`,
  },
  journal: {
    color: couleurs.texteDoux,
    fontSize: 12,
  },
  journalRecent: {
    color: couleurs.texte,
    fontWeight: '700',
  },
});
