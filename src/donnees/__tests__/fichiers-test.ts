// Vérifie les vrais fichiers de data/ : c'est ce test que lance `npm run verifier-cartes`.
import { chargement } from '..';

describe('fichiers de data/', () => {
  it('sont valides', () => {
    if (!chargement.ok) {
      throw new Error(`\n\n${chargement.erreurs.join('\n')}\n`);
    }
  });
});
