// Remplace la bibliothèque re2js (140 Ko) dans le jeu, voir metro.config.js. Firestore ne s'en
// sert que pour les expressions régulières de ses « pipelines » (like, regex_contains,
// regex_match), que le jeu n'utilise pas. Si un jour il s'en sert, Firestore attrape l'erreur
// ci-dessous et l'écrit dans la console.
export const RE2JS = {
  compile() {
    throw new Error('re2js retiré du jeu (metro.config.js) : expressions régulières Firestore indisponibles.');
  },
};
