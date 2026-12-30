// Page HTML de chaque onglet du site (pré-rendu, web.output: static). Celle d'Expo, avec la langue
// du jeu (le navigateur proposait de traduire « depuis l'anglais » et les lecteurs d'écran lisaient
// le français avec une voix anglaise), une description et la couleur de la barre du navigateur. Le titre de l'onglet est posé par
// `Head` dans `_layout.tsx` (une balise ici passerait après celle, vide, d'expo-router).
// Ne s'exécute que pendant l'export, dans Node : pas d'accès au DOM ici.

import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { ReactNode } from 'react';

export default function Root({ children }: { children: ReactNode }) {
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  return (
    <html {...htmlAttributes} lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        {/* Barre du navigateur sur téléphone dans la couleur du fond du jeu (couleurs.nuit), au lieu du blanc. */}
        <meta name="theme-color" content="#160920" />
        <meta name="description" content="Merge Conflict, le jeu de cartes à collectionner de l’IUT info." />
        {/* Pas de défilement de la page : les écrans défilent eux-mêmes, comme sur téléphone. */}
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
