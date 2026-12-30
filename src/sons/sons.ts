// Sons (expo-audio) et vibrations (expo-haptics) du jeu. Les réglages du joueur
// (src/sons/ReglagesProvider.tsx) coupent l'un ou l'autre.

import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import type { NomSon, Vibration } from './retours';

const FICHIERS: Record<NomSon, number> = {
  dechirure: require('../../assets/sons/dechirure.mp3'),
  retourne: require('../../assets/sons/retourne.mp3'),
  rare: require('../../assets/sons/rare.mp3'),
  'tres-rare': require('../../assets/sons/tres-rare.mp3'),
  secrete: require('../../assets/sons/secrete.mp3'),
  'createur-montee': require('../../assets/sons/createur-montee.mp3'),
  createur: require('../../assets/sons/createur.mp3'),
  pose: require('../../assets/sons/pose.mp3'),
  coup: require('../../assets/sons/coup.mp3'),
  victoire: require('../../assets/sons/victoire.mp3'),
  defaite: require('../../assets/sons/defaite.mp3'),
};

let sonActif = true;
let vibrationsActives = true;
const lecteurs = new Map<NomSon, AudioPlayer>();

export function appliquerReglages(reglages: { son: boolean; vibrations: boolean }) {
  sonActif = reglages.son;
  vibrationsActives = reglages.vibrations;
}

function lecteurDe(nom: NomSon): AudioPlayer {
  let lecteur = lecteurs.get(nom);
  if (!lecteur) {
    lecteur = createAudioPlayer(FICHIERS[nom]);
    lecteurs.set(nom, lecteur);
  }
  return lecteur;
}

// Prépare des sons sans les jouer : le premier son d'une ouverture de booster arrivait en retard
// (fichier chargé au moment de le jouer). À appeler dès que l'écran qui les jouera s'ouvre.
export function prechargerSons(noms: readonly NomSon[]) {
  if (!sonActif) return;
  try {
    for (const nom of noms) lecteurDe(nom);
  } catch {
    // Sans son préparé, il sera chargé au moment de le jouer, comme avant.
  }
}

export function jouerSon(nom: NomSon) {
  if (!sonActif) return;
  try {
    const lecteur = lecteurDe(nom);
    lecteur.seekTo(0).catch(() => {});
    lecteur.play();
  } catch {
    // Un son qui ne se joue pas ne doit jamais gêner la partie.
  }
}

export function vibrer(force: Vibration) {
  // Pas de vibrations dans un navigateur.
  if (!vibrationsActives || Platform.OS === 'web') return;
  const envoi =
    force === 'selection'
      ? Haptics.selectionAsync()
      : force === 'succes'
        ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        : Haptics.impactAsync(
            force === 'legere'
              ? Haptics.ImpactFeedbackStyle.Light
              : force === 'moyenne'
                ? Haptics.ImpactFeedbackStyle.Medium
                : Haptics.ImpactFeedbackStyle.Heavy,
          );
  envoi.catch(() => {});
}
