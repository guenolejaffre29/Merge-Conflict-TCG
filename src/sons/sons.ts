// Sons (expo-audio) et vibrations (expo-haptics) du jeu. Les réglages du joueur
// (src/sons/ReglagesProvider.tsx) coupent l'un ou l'autre.

import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import type { NomSon, Vibration } from './retours';

const FICHIERS: Record<NomSon, number> = {
  dechirure: require('../../assets/sons/dechirure.wav'),
  retourne: require('../../assets/sons/retourne.wav'),
  rare: require('../../assets/sons/rare.wav'),
  'tres-rare': require('../../assets/sons/tres-rare.wav'),
  secrete: require('../../assets/sons/secrete.wav'),
  pose: require('../../assets/sons/pose.wav'),
  coup: require('../../assets/sons/coup.wav'),
  victoire: require('../../assets/sons/victoire.wav'),
  defaite: require('../../assets/sons/defaite.wav'),
};

let sonActif = true;
let vibrationsActives = true;
const lecteurs = new Map<NomSon, AudioPlayer>();

export function appliquerReglages(reglages: { son: boolean; vibrations: boolean }) {
  sonActif = reglages.son;
  vibrationsActives = reglages.vibrations;
}

export function jouerSon(nom: NomSon) {
  if (!sonActif) return;
  try {
    let lecteur = lecteurs.get(nom);
    if (!lecteur) {
      lecteur = createAudioPlayer(FICHIERS[nom]);
      lecteurs.set(nom, lecteur);
    }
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
