// Ce qu'une action change à l'écran, en logique pure : la carte qui attaque, les vies et
// moyennes qui bougent et les cartes qui partent au licenciement. L'écran Combat s'en sert
// pour les animations (élan, chiffres qui s'envolent, moyenne qui tremble) et les sons.

import { Action, CarteEnJeu, cartesDuPlateau, Partie } from '../../combat/partie';
import type { NomSon, Vibration } from '../../sons/retours';

// Carte qui quitte le plateau, avec la place qu'elle occupait.
export type Mort = {
  carte: CarteEnJeu;
  joueur: 0 | 1;
  zone: 'classe' | 'profs';
  place: number;
};

// Carte qui part de la main à la défausse (un sort joué), avec sa place dans la main d'avant.
export type Jetee = {
  carte: CarteEnJeu;
  joueur: 0 | 1;
  index: number;
  nombre: number;
};

export type Scene = {
  attaquant: { uid: string; joueur: 0 | 1 } | null;
  // Changements de vie (clé : uid de la carte) ou de moyenne (clé : cleMoyenneDe(joueur)).
  variations: { cle: string; joueur: 0 | 1; valeur: number }[];
  morts: Mort[];
  // Cartes arrivées de la pioche dans la main, et cartes de la main parties à la défausse.
  piochees: { uid: string; joueur: 0 | 1 }[];
  jetees: Jetee[];
};

export function cleMoyenneDe(joueur: 0 | 1): string {
  return `moyenne-${joueur}`;
}

export function variationDe(scene: Scene | null, cle: string): number {
  return scene?.variations.find((v) => v.cle === cle)?.valeur ?? 0;
}

export function evenementsVisuels(avant: Partie, apres: Partie, action: Action): Scene {
  const variations: Scene['variations'] = [];
  const morts: Mort[] = [];
  const piochees: Scene['piochees'] = [];
  const jetees: Jetee[] = [];
  for (const joueur of [0, 1] as const) {
    const ancien = avant.joueurs[joueur];
    const nouveau = apres.joueurs[joueur];
    for (const carte of nouveau.main) {
      if (ancien.pioche.some((c) => c.uid === carte.uid)) piochees.push({ uid: carte.uid, joueur });
    }
    ancien.main.forEach((carte, index) => {
      const jetee = nouveau.licenciement.find((c) => c.uid === carte.uid);
      if (jetee) jetees.push({ carte: jetee, joueur, index, nombre: ancien.main.length });
    });
    for (const carte of cartesDuPlateau(ancien)) {
      if (carte.genre !== 'personnage') continue;
      const toujours = cartesDuPlateau(nouveau).find((c) => c.uid === carte.uid);
      const licenciee = toujours ? undefined : nouveau.licenciement.find((c) => c.uid === carte.uid);
      const vie = (toujours ?? licenciee)?.vie;
      if (vie !== undefined && vie !== carte.vie) variations.push({ cle: carte.uid, joueur, valeur: vie - carte.vie });
      if (licenciee) {
        const place = ancien.salleDeClasse.findIndex((c) => c?.uid === carte.uid);
        morts.push({
          carte: { ...licenciee, vie: Math.max(0, licenciee.vie) },
          joueur,
          zone: place >= 0 ? 'classe' : 'profs',
          place: place >= 0 ? place : ancien.salleDesProfs.findIndex((c) => c.uid === carte.uid),
        });
      }
    }
    if (nouveau.moyenne !== ancien.moyenne) {
      variations.push({ cle: cleMoyenneDe(joueur), joueur, valeur: nouveau.moyenne - ancien.moyenne });
    }
  }
  const attaquant = action.type === 'attaquer' && !avant.reaction ? { uid: action.carte, joueur: avant.actif } : null;
  return { attaquant, variations, morts, piochees, jetees };
}

// Son et vibration d'une action. `joueurVu` tient l'appareil (null à deux sur le même appareil) :
// la vibration est plus forte quand c'est lui qui prend les coups.
export function retourDAction(
  action: Action,
  scene: Scene,
  joueurVu: 0 | 1 | null,
): { son: NomSon | null; vibration: Vibration | null } {
  const touches = scene.variations.filter((v) => v.valeur < 0).map((v) => v.joueur);
  if (touches.length > 0 || scene.morts.length > 0) {
    const vise = joueurVu !== null && (touches.includes(joueurVu) || scene.morts.some((m) => m.joueur === joueurVu));
    return { son: 'coup', vibration: joueurVu === null ? 'moyenne' : vise ? 'forte' : 'legere' };
  }
  switch (action.type) {
    case 'poser':
    case 'avancer':
      return { son: 'pose', vibration: 'selection' };
    case 'effet':
    case 'sort':
    case 'reagir':
      return { son: 'retourne', vibration: 'legere' };
    case 'piocher':
      return { son: 'retourne', vibration: null };
    default:
      return { son: null, vibration: null };
  }
}
