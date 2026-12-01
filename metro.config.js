// Configuration Metro : celle d'Expo, plus les polices WOFF2 du site (src/theme/polices.web.ts).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
if (!config.resolver.assetExts.includes('woff2')) config.resolver.assetExts.push('woff2');

module.exports = config;
