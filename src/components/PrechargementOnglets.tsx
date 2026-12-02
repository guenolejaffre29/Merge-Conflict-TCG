// Prépare les onglets en arrière-plan juste après le lancement. Sans ça, la première ouverture de
// chaque onglet attendait son fichier JavaScript (un par onglet sur le web) puis le dessinait en
// entier : un temps d'attente visible sur téléphone. Ici, une fois l'accueil affiché et calme, les
// onglets sont préchargés un par un (`router.prefetch`), chacun quand le téléphone est libre ;
// ils restent cachés jusqu'à ce qu'on les ouvre, qui est alors immédiat.

import { router } from 'expo-router';
import { useEffect } from 'react';

// Dans l'ordre où on les ouvre le plus souvent.
export const ONGLETS_A_PRECHARGER = ['/collection', '/quetes', '/compte', '/combat'] as const;

// Attente avant de commencer : l'écran d'accueil est parti et l'accueil a fini de s'afficher (le
// préchargement ne doit pas faire saccader le lancement).
const ATTENTE_DEPART = 4000;
// Entre deux onglets : laisser le téléphone respirer.
const ENTRE_DEUX = 400;

type FenetreAvecRepos = { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };

function quandLibre(faire: () => void): () => void {
  const fenetre = (typeof window !== 'undefined' ? window : undefined) as FenetreAvecRepos | undefined;
  if (fenetre?.requestIdleCallback) {
    let annule = false;
    fenetre.requestIdleCallback(() => !annule && faire(), { timeout: 2000 });
    return () => {
      annule = true;
    };
  }
  const minuteur = setTimeout(faire, 0);
  return () => clearTimeout(minuteur);
}

export function PrechargementOnglets() {
  useEffect(() => {
    let annulations: (() => void)[] = [];
    let i = 0;
    const suivant = () => {
      if (i >= ONGLETS_A_PRECHARGER.length) return;
      const onglet = ONGLETS_A_PRECHARGER[i++];
      annulations.push(
        quandLibre(() => {
          try {
            router.prefetch(onglet);
          } catch {
            // Un préchargement raté n'empêche rien : l'onglet se chargera à son ouverture.
          }
          const minuteur = setTimeout(suivant, ENTRE_DEUX);
          annulations.push(() => clearTimeout(minuteur));
        }),
      );
    };
    const depart = setTimeout(suivant, ATTENTE_DEPART);
    return () => {
      clearTimeout(depart);
      annulations.forEach((a) => a());
      annulations = [];
    };
  }, []);
  return null;
}
