import { Synchro } from '../synchro';

describe('Synchro', () => {
  it('première connexion du compte : la sauvegarde de l’appareil part en ligne', () => {
    const synchro = new Synchro('local');
    expect(synchro.recu(null)).toEqual({ ecrire: 'local' });
  });

  it('compte déjà sauvegardé : la copie en ligne remplace celle de l’appareil', () => {
    const synchro = new Synchro('local');
    expect(synchro.recu('en ligne')).toEqual({ remplacer: 'en ligne' });
    // Le remplacement revient comme un changement local : rien à renvoyer.
    expect(synchro.change('en ligne')).toEqual({});
  });

  it('rien ne part en ligne avant la première lecture', () => {
    const synchro = new Synchro('local');
    expect(synchro.change('local 2')).toEqual({});
    expect(synchro.recu(null)).toEqual({ ecrire: 'local 2' });
  });

  it('un changement sur l’appareil part en ligne, son écho est ignoré', () => {
    const synchro = new Synchro('a');
    synchro.recu('a');
    expect(synchro.change('b')).toEqual({ ecrire: 'b' });
    expect(synchro.recu('b')).toEqual({});
  });

  it('un changement venu d’un autre appareil remplace celui-ci', () => {
    const synchro = new Synchro('a');
    synchro.recu('a');
    expect(synchro.recu('c')).toEqual({ remplacer: 'c' });
    expect(synchro.change('c')).toEqual({});
  });

  it('une copie en ligne supprimée n’efface rien sur l’appareil', () => {
    const synchro = new Synchro('a');
    synchro.recu('a');
    expect(synchro.recu(null)).toEqual({});
  });
});
