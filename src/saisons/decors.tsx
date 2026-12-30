// Décors des thèmes de saison (Noël en décembre, Saint-Valentin en février), chargés seulement
// quand leur thème s'affiche : le reste de l'année, leur code (une quarantaine de Ko avant
// compression) n'est pas téléchargé. Pendant le chargement, rien ne s'affiche à leur place.

import { ComponentType, lazy, Suspense } from 'react';

import { NOEL } from '../noel/saison';
import { VALENTIN } from '../valentin/saison';

function decor<P extends object>(actif: boolean, charger: () => Promise<ComponentType<P>>): ComponentType<P> {
  if (!actif) return () => null;
  const Charge = lazy(() => charger().then((composant) => ({ default: composant })));
  function Decor(props: P) {
    return (
      <Suspense fallback={null}>
        <Charge {...props} />
      </Suspense>
    );
  }
  return Decor;
}

const noel = NOEL !== null;
export const Neige = decor(noel, () => import('../noel/noel').then((m) => m.Neige));
export const VoileNoel = decor(noel, () => import('../noel/noel').then((m) => m.VoileNoel));
export const Guirlande = decor(noel, () => import('../noel/noel').then((m) => m.Guirlande));
export const DecorLogo = decor(noel, () => import('../noel/noel').then((m) => m.DecorLogo));
export const DecorBarre = decor(noel, () => import('../noel/noel').then((m) => m.DecorBarre));
export const DecorSachetNoel = decor(noel, () => import('../noel/SachetNoel').then((m) => m.DecorSachetNoel));

export const GuirlandeValentin = decor(VALENTIN, () => import('../valentin/valentin').then((m) => m.GuirlandeValentin));
export const DecorLogoValentin = decor(VALENTIN, () => import('../valentin/valentin').then((m) => m.DecorLogoValentin));
export const VoileValentin = decor(VALENTIN, () => import('../valentin/valentin').then((m) => m.VoileValentin));
export const DecorBarreValentin = decor(VALENTIN, () => import('../valentin/valentin').then((m) => m.DecorBarreValentin));
export const DecorSachetValentin = decor(VALENTIN, () =>
  import('../valentin/SachetValentin').then((m) => m.DecorSachetValentin),
);
