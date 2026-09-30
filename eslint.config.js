// https://docs.expo.dev/guides/using-eslint/
const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  globalIgnores(['dist/*']),
  expoConfig,
  {
    // Les fichiers de data/ ne se lisent qu'à travers src/donnees, qui les valide.
    ignores: ['src/donnees/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/data/**'],
              message: 'Lire les données avec donnees() de src/donnees, qui valide les fichiers de data/.',
            },
          ],
        },
      ],
    },
  },
]);
