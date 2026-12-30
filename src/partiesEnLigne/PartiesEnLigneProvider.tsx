import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { aleatoireAvecGraine } from '../boosters/tirage';
import { useCollection } from '../collection/CollectionProvider';
import { joueurQuiJoue } from '../combat/partie';
import { useCombatEnRodage } from '../combat/rodage';
import { cartesDuDeck, catalogueDePartie, deckAuHasard } from '../combat/preparation';
import { erreursDeck } from '../decks/decks';
import { useDecks } from '../decks/DecksProvider';
import { donnees } from '../donnees';
import { useCompte } from '../enLigne/CompteProvider';
import { useProfil } from '../profil/ProfilProvider';
import { adversairesPossibles, Attente, defisValables, SECONDES_ENTRE_SIGNES } from './attente';
import {
  Classement,
  compter,
  ecouterAttentes,
  ecouterClassement,
  ecouterMesParties,
  ecouterMonAttente,
  ecouterMonClassement,
  entrerEnAttente,
  MonAttente,
  preparerClassement,
  prendre,
  quitterAttente,
  signalerPresence,
} from './enLigne';
import { erreurDeckRecu, partieDeDepart, versionDuJeu } from './partieEnLigne';

export type AmiDefie = { uid: string; pseudo: string };

type ContexteEnLigne = {
  // Faux sans compte : on ne joue en ligne qu'une fois connecté.
  connecte: boolean;
  monClassement: Classement | null;
  // Recherche en cours : n'importe quel adversaire (ami null) ou un ami défié.
  recherche: { ami: AmiDefie | null } | null;
  // Défis reçus d'amis, encore valables.
  defis: Attente[];
  // Partie en ligne pas encore finie du joueur, à rejoindre.
  partieEnCours: string | null;
  // Dernier problème à afficher (recherche impossible, défi plus valable…).
  message: string | null;
  chercher: (ami?: AmiDefie) => void;
  arreterRecherche: () => void;
  accepterDefi: (defi: Attente) => void;
  refuserDefi: (defi: Attente) => void;
};

const Contexte = createContext<ContexteEnLigne | null>(null);

const TAILLE_CLASSEMENT = 50;

// Recherche d'adversaire, défis entre amis, parties en cours et classement du joueur connecté.
// À placer sous <CompteProvider>, <CollectionProvider>, <DecksProvider> et <ProfilProvider>.
export function PartiesEnLigneProvider({ children }: { children: ReactNode }) {
  const { personnages, sorts, regles } = donnees();
  const { utilisateur } = useCompte();
  const { profil } = useProfil();
  const { decks, choisi } = useDecks();
  const { collection } = useCollection();
  const uid = utilisateur?.uid ?? null;
  const pseudo = (profil.pseudo.trim() || utilisateur?.nom || 'Joueur').slice(0, 40);

  const catalogue = useMemo(() => catalogueDePartie({ personnages, sorts }, regles), [personnages, sorts, regles]);
  const version = useMemo(() => versionDuJeu(catalogue, regles), [catalogue, regles]);

  const [monClassement, setMonClassement] = useState<Classement | null>(null);
  const [recherche, setRecherche] = useState<{ ami: AmiDefie | null } | null>(null);
  const [monAttente, setMonAttente] = useState<Attente | null>(null);
  const [attentes, setAttentes] = useState<Attente[]>([]);
  const [defisRecus, setDefisRecus] = useState<Attente[]>([]);
  const [enCours, setEnCours] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  // Vrai pendant qu'on essaie de prendre un adversaire (une seule tentative à la fois).
  const occupe = useRef(false);

  // Deck pour jouer en ligne : le deck choisi s'il est valide, sinon un deck tiré au hasard
  // (comme contre l'ordinateur).
  const deckChoisi = decks.find((d) => d.id === choisi) ?? null;
  const deckValide =
    deckChoisi !== null &&
    erreursDeck(deckChoisi, { regles, personnages: catalogue.personnages, sorts, collection }).length === 0;
  const deckPourJouer = useCallback(
    () =>
      deckValide && deckChoisi
        ? cartesDuDeck(deckChoisi)
        : deckAuHasard(catalogue, regles, aleatoireAvecGraine(Math.floor(Math.random() * 4294967296))),
    [deckValide, deckChoisi, catalogue, regles],
  );

  // Tant que le combat est en rodage pour ce joueur (onglet fermé), rien n'est suivi en ligne :
  // une cinquantaine de lectures Firestore de moins à chaque lancement. Une recherche lancée
  // quand même (défi depuis la page d'un ami) rallume le suivi.
  const enRodage = useCombatEnRodage();
  const suivi = uid !== null && (!enRodage || recherche !== null);

  // Classement du joueur (créé à zéro au besoin). Les meilleurs : useClassement(), plus bas.
  useEffect(() => {
    if (!uid || !suivi) return;
    preparerClassement(uid, pseudo).catch(() => undefined);
  }, [uid, pseudo, suivi]);
  useEffect(() => {
    if (!uid || !suivi) return;
    const arreter = ecouterMonClassement(uid, setMonClassement);
    return () => {
      arreter();
      setMonClassement(null);
    };
  }, [uid, suivi]);

  // Défis reçus, parties en cours, et parties finies à compter au classement.
  useEffect(() => {
    if (!uid || !suivi) return;
    const arrets = [
      ecouterAttentes(uid, setDefisRecus),
      ecouterMesParties(uid, 'enCours', (parties) => {
        const ids = parties.filter((p) => p.statut === 'en_cours').map((p) => p.id);
        setEnCours(ids);
        // Une partie a commencé (prise par un autre, ou par soi) : la recherche s'arrête.
        if (ids.length > 0) setRecherche(null);
      }),
      ecouterMesParties(uid, 'aCompter', (parties) => {
        for (const p of parties) compter(p.id).catch(() => undefined);
      }),
    ];
    return () => {
      arrets.forEach((arreter) => arreter());
      setDefisRecus([]);
      setEnCours([]);
    };
  }, [uid, suivi]);

  // L'heure avance, pour oublier les défis dont l'auteur est parti.
  useEffect(() => {
    const minuteur = setInterval(() => setMaintenant(Date.now()), 15000);
    return () => clearInterval(minuteur);
  }, []);

  const partieEnCours = enCours[0] ?? null;

  // Ce que l'attente annonce (lu au début de la recherche seulement).
  const annonce = useRef<() => MonAttente>(() => ({ pseudo, deck: [], version, points: 0, ami: null }));
  useEffect(() => {
    annonce.current = () => ({ pseudo, deck: deckPourJouer(), version, points: monClassement?.points ?? 0, ami: null });
  });

  // Recherche : son attente, signée régulièrement, et (sans ami) les autres joueurs qui attendent.
  const ami = recherche?.ami?.uid ?? null;
  const cherche = recherche !== null;
  useEffect(() => {
    if (!uid || !cherche) return;
    let actif = true;
    const arrets: (() => void)[] = [];
    entrerEnAttente(uid, { ...annonce.current(), ami })
      .then(() => {
        if (!actif) return;
        arrets.push(ecouterMonAttente(uid, setMonAttente));
        if (ami === null) arrets.push(ecouterAttentes(null, setAttentes));
      })
      .catch(() => {
        if (!actif) return;
        setMessage('Impossible de chercher un adversaire pour l’instant.');
        setRecherche(null);
      });
    const signe = setInterval(() => signalerPresence(uid).catch(() => undefined), SECONDES_ENTRE_SIGNES * 1000);
    return () => {
      actif = false;
      clearInterval(signe);
      arrets.forEach((arreter) => arreter());
      setMonAttente(null);
      setAttentes([]);
      quitterAttente(uid).catch(() => undefined);
    };
  }, [uid, cherche, ami]);

  // Graine et premier joueur d'une nouvelle partie contre ce deck ; null si le deck est refusé.
  const preparer = useCallback(
    (deckMoi: string[]) => (deckAdverse: string[]) => {
      if (erreurDeckRecu(deckAdverse, catalogue, regles)) return null;
      const graine = Math.floor(Math.random() * 4294967296);
      const depart = partieDeDepart({ decks: [deckMoi, deckAdverse], graine }, catalogue, regles);
      return { graine, aQui: joueurQuiJoue(depart) };
    },
    [catalogue, regles],
  );

  // Le plus récent prend le plus ancien (voir attente.ts).
  useEffect(() => {
    if (!uid || !monAttente || monAttente.partie !== null || occupe.current) return;
    const adversaire = adversairesPossibles(attentes, monAttente)[0];
    if (!adversaire) return;
    occupe.current = true;
    prendre({ uid, pseudo, deck: monAttente.deck, version }, adversaire.uid, preparer(monAttente.deck))
      .catch(() => null)
      .finally(() => {
        occupe.current = false;
      });
  }, [uid, monAttente, attentes, pseudo, version, preparer]);

  const chercher = useCallback(
    (amiDefie?: AmiDefie) => {
      setMessage(null);
      if (!uid) {
        setMessage('Connecte-toi dans le Compte pour jouer en ligne.');
        return;
      }
      setRecherche({ ami: amiDefie ?? null });
    },
    [uid],
  );

  const arreterRecherche = useCallback(() => setRecherche(null), []);

  const accepterDefi = useCallback(
    (defi: Attente) => {
      setMessage(null);
      if (!uid) return;
      if (defi.version !== version) {
        setMessage(`${defi.pseudo} n’a pas la même version du jeu : relancez le jeu tous les deux.`);
        return;
      }
      setRecherche(null);
      const deck = deckPourJouer();
      prendre({ uid, pseudo, deck, version }, defi.uid, preparer(deck))
        .then((id) => {
          if (!id) setMessage('Ce défi n’est plus valable.');
        })
        .catch(() => setMessage('Impossible d’accepter ce défi pour l’instant.'));
    },
    [uid, pseudo, version, deckPourJouer, preparer],
  );

  const refuserDefi = useCallback((defi: Attente) => {
    quitterAttente(defi.uid).catch(() => undefined);
  }, []);

  const defis = uid ? defisValables(defisRecus, uid, maintenant) : [];
  const valeur: ContexteEnLigne = {
    connecte: uid !== null,
    monClassement: uid ? monClassement : null,
    recherche,
    defis,
    partieEnCours: uid ? partieEnCours : null,
    message,
    chercher,
    arreterRecherche,
    accepterDefi,
    refuserDefi,
  };
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

// Les meilleurs joueurs (au moins une partie jouée), suivis seulement pendant qu'un écran les
// montre : avant, les 50 documents du classement étaient relus à chaque lancement du jeu.
export function useClassement(): Classement[] {
  const [classement, setClassement] = useState<Classement[]>([]);
  useEffect(() => ecouterClassement(TAILLE_CLASSEMENT, setClassement), []);
  return useMemo(() => classement.filter((c) => c.victoires + c.defaites > 0), [classement]);
}

export function usePartiesEnLigne(): ContexteEnLigne {
  const contexte = useContext(Contexte);
  if (contexte === null) {
    throw new Error('usePartiesEnLigne doit être utilisé sous <PartiesEnLigneProvider>.');
  }
  return contexte;
}
