// Boucles décoratives sans fin (sachet qui flotte ou se balance, reflet qui balaie l'aluminium).
//
// Sur le web, react-native-web redessine chaque vue animée par React à chaque changement de valeur :
// les trois boucles de l'accueil prenaient à elles seules un quart du processeur d'un PC, et
// davantage sur téléphone. Sur le web, ces boucles lentes avancent donc à 30 images par seconde
// au lieu de 60 (le mouvement reste doux : un balancement dure plusieurs secondes), avec la même
// courbe que les animations d'origine. Sur téléphone, rien ne change (Animated.loop).

import { Animated, Easing, Platform } from 'react-native';

export type Boucle = { start: () => void; stop: () => void };

const IMAGE_WEB = 1000 / 30;

// Valeur à l'instant `t` (ms) d'un aller-retour 0 → 1 → 0, chaque trajet en `demiPeriode` ms,
// avec la courbe Easing.inOut(Easing.sin).
export function vaEtVient(t: number, demiPeriode: number): number {
  return (1 - Math.cos((Math.PI * t) / demiPeriode)) / 2;
}

// Valeur à l'instant `t` (ms) d'un balayage 0 → 1 en `duree` ms (Easing.inOut(Easing.quad)),
// suivi d'une pause de `pause` ms à 1, puis retour immédiat à 0.
export function balayage(t: number, duree: number, pause: number): number {
  const p = t % (duree + pause);
  if (p >= duree) return 1;
  const x = p / duree;
  return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x);
}

function boucleWeb(valeur: Animated.Value, position: (t: number) => number): Boucle {
  let minuteur: ReturnType<typeof setInterval> | null = null;
  let precedente = NaN;
  return {
    start() {
      if (minuteur) return;
      const debut = new Date().getTime();
      minuteur = setInterval(() => {
        const v = position(new Date().getTime() - debut);
        // Pendant une pause, la valeur ne change pas : rien à redessiner.
        if (v === precedente) return;
        precedente = v;
        valeur.setValue(v);
      }, IMAGE_WEB);
    },
    stop() {
      if (minuteur) clearInterval(minuteur);
      minuteur = null;
    },
  };
}

// Aller-retour 0 → 1 → 0 sans fin (flottement, balancement).
export function boucleVaEtVient(valeur: Animated.Value, demiPeriode: number): Boucle {
  if (Platform.OS === 'web') return boucleWeb(valeur, (t) => vaEtVient(t, demiPeriode));
  const trajet = (vers: number) =>
    Animated.timing(valeur, { toValue: vers, duration: demiPeriode, easing: Easing.inOut(Easing.sin), useNativeDriver: false });
  return Animated.loop(Animated.sequence([trajet(1), trajet(0)]));
}

// Balayage 0 → 1, pause, retour à 0, sans fin (reflet).
export function boucleBalayage(valeur: Animated.Value, duree: number, pause: number): Boucle {
  if (Platform.OS === 'web') return boucleWeb(valeur, (t) => balayage(t, duree, pause));
  return Animated.loop(
    Animated.sequence([
      Animated.timing(valeur, { toValue: 1, duration: duree, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      Animated.delay(pause),
      Animated.timing(valeur, { toValue: 0, duration: 0, useNativeDriver: false }),
    ]),
  );
}
