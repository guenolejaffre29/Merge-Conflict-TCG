// Fabrique le logo provisoire et les icônes de l'appli (assets/*.png) en dessinant du SVG
// dans Chromium : médaillon doré avec l'emblème « merge » et le nom du jeu.
//
// Lancer : PLAYWRIGHT=/chemin/vers/playwright/index.mjs node outils/generer-logo.mjs
// (Playwright n'est pas une dépendance du projet.) Pour un vrai logo, remplacer les fichiers
// .png (mêmes noms, mêmes tailles) et ne plus lancer ce script.

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright');
const ASSETS = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');

const NUIT = '#160920';
const NUIT_CLAIRE = '#241030';

// Emblème : deux branches qui fusionnent (même dessin que IconeMerge dans src/components/carte/dessins.tsx).
const embleme = (couleur, epaisseur = 1.8) => `
  <g stroke="${couleur}" stroke-width="${epaisseur}" stroke-linecap="round" fill="none">
    <path d="M7 7.5v9" /><path d="M7 9c0 4 4 5 8.5 5" />
    <circle cx="7" cy="5" r="2.4" /><circle cx="7" cy="19" r="2.4" /><circle cx="18" cy="14" r="2.4" />
  </g>`;

// Médaillon doré de `taille` pixels, centré en (cx, cy).
const medaillon = (cx, cy, taille) => {
  const e = taille / 100;
  return `
  <defs>
    <linearGradient id="or" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F5D98A" /><stop offset="0.55" stop-color="#D8A93B" /><stop offset="1" stop-color="#8E6618" />
    </linearGradient>
  </defs>
  <g transform="translate(${cx - 50 * e} ${cy - 50 * e}) scale(${e})">
    <circle cx="50" cy="50" r="46" fill="url(#or)" stroke="#FBE7A1" stroke-width="4" />
    <g transform="translate(21 18.8) scale(2.6)">${embleme('#1E1024')}</g>
  </g>`;
};

const rayons = (cx, cy, rayon, nombre, couleur, opacite) => {
  const angle = Math.PI / nombre;
  const chemins = Array.from({ length: nombre }, (_, i) => {
    const a = (i * 2 * Math.PI) / nombre;
    const p = (b) => `${(cx + rayon * Math.cos(b)).toFixed(1)} ${(cy + rayon * Math.sin(b)).toFixed(1)}`;
    return `M${cx} ${cy} L${p(a - angle / 2)} L${p(a + angle / 2)} Z`;
  });
  return `<path d="${chemins.join(' ')}" fill="${couleur}" opacity="${opacite}" />`;
};

const fond = (taille) => `
  <defs>
    <radialGradient id="fond" cx="0.5" cy="0.45" r="0.7">
      <stop offset="0" stop-color="#3A1B4D" /><stop offset="0.6" stop-color="${NUIT_CLAIRE}" /><stop offset="1" stop-color="${NUIT}" />
    </radialGradient>
  </defs>
  <rect width="${taille}" height="${taille}" fill="url(#fond)" />
  ${rayons(taille / 2, taille / 2, taille * 0.75, 18, '#F5D98A', 0.1)}`;

const texte = (x, y, taille, contenu, couleur, espacement) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900"
    font-size="${taille}" letter-spacing="${espacement}" fill="${couleur}"
    style="paint-order: stroke" stroke="rgba(0,0,0,0.55)" stroke-width="${taille / 14}">${contenu}</text>`;

const IMAGES = {
  // Écran d'accueil : logo complet sur fond transparent (le fond vient de app.json).
  'splash-icon.png': {
    taille: 1024,
    svg: `${medaillon(512, 300, 300)}
      ${texte(512, 610, 150, 'MERGE', '#F5D98A', 10)}
      ${texte(512, 760, 150, 'CONFLICT', '#F5D98A', 10)}
      ${texte(512, 850, 46, 'TRADING CARD GAME', '#E6DCEE', 14)}`,
  },
  'icon.png': { taille: 1024, fond: true, svg: `${fond(1024)}${medaillon(512, 512, 700)}` },
  'favicon.png': { taille: 48, svg: medaillon(24, 24, 48) },
  // Android : le premier plan doit tenir dans le cercle central (66 % de l'image).
  'android-icon-foreground.png': { taille: 512, svg: medaillon(256, 256, 300) },
  'android-icon-background.png': { taille: 512, fond: true, svg: fond(512) },
  'android-icon-monochrome.png': {
    taille: 432,
    svg: `<g transform="translate(${216 - 12 * 7.5} ${216 - 12 * 7.5}) scale(7.5)">${embleme('#FFFFFF', 2.2)}</g>`,
  },
};

const navigateur = await chromium.launch();
const page = await navigateur.newPage();
for (const [nom, { taille, svg, fond: opaque }] of Object.entries(IMAGES)) {
  await page.setViewportSize({ width: taille, height: taille });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">
      <svg xmlns="http://www.w3.org/2000/svg" width="${taille}" height="${taille}" viewBox="0 0 ${taille} ${taille}">${svg}</svg>
    </body></html>`,
  );
  await page.screenshot({ path: join(ASSETS, nom), omitBackground: !opaque });
  console.log(`assets/${nom} (${taille} × ${taille})`);
}
await navigateur.close();
