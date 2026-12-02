// Configuration Metro : celle d'Expo, plus :
// - les polices WOFF2 du site (src/theme/polices.web.ts) ;
// - re2js remplacé par un module vide (outils/vide/re2js.js) : Firestore l'embarque pour ses
//   « pipelines », que le jeu n'utilise pas, et il pesait 140 Ko de JavaScript au lancement.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
if (!config.resolver.assetExts.includes('woff2')) config.resolver.assetExts.push('woff2');

const MODULES_VIDES = { re2js: path.join(__dirname, 'outils', 'vide', 're2js.js') };
const resoudreAvant = config.resolver.resolveRequest;
config.resolver.resolveRequest = (contexte, nom, plateforme) => {
  if (MODULES_VIDES[nom]) return { type: 'sourceFile', filePath: MODULES_VIDES[nom] };
  return (resoudreAvant ?? contexte.resolveRequest)(contexte, nom, plateforme);
};

module.exports = config;
