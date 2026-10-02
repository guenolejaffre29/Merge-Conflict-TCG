import { donneesDuJeu, validerRegle } from '../../donnees';
import {
  avecOption,
  brouillonDePersonnage,
  brouillonDeSort,
  carteDuBrouillon,
  changerType,
  idDepuisNom,
  messageErreur,
  nombreSaisi,
  nouveauPersonnage,
  TYPES_EFFET,
} from '../edition';

const jeu = donneesDuJeu();
const ordre = jeu.boosters.raretes.map((r) => r.nom);

describe('éditeur de cartes', () => {
  it('rend chaque carte du jeu telle quelle quand on ne change rien', () => {
    for (const p of jeu.personnages) {
      expect(carteDuBrouillon(brouillonDePersonnage(p), ordre)).toEqual(p);
    }
    for (const s of jeu.sorts) {
      expect(carteDuBrouillon(brouillonDeSort(s), ordre)).toEqual(s);
    }
  });

  it('garde les clés dans l’ordre des fichiers de data/', () => {
    const kamp = jeu.personnages[0];
    expect(Object.keys(carteDuBrouillon(brouillonDePersonnage(kamp), ordre))).toEqual(Object.keys(kamp));
  });

  it('lit les nombres tapés', () => {
    expect(nombreSaisi('')).toBeNull();
    expect(nombreSaisi(' 12 ')).toBe(12);
    expect(nombreSaisi('-3')).toBe(-3);
    expect(nombreSaisi('-')).toBe('-');
    expect(nombreSaisi('3,5')).toBe('3,5');
  });

  it('nettoie un nouveau personnage et range ses raretés', () => {
    const b = {
      ...nouveauPersonnage('nouveau', ['Full Art', 'Commune']),
      nom: '  Nouveau  ',
      vie: '4',
      aEffet: true,
      nomEffet: 'Coucou',
    };
    expect(carteDuBrouillon(b, ordre)).toEqual({
      id: 'nouveau',
      nom: 'Nouveau',
      vie: 4,
      attaque: null,
      effet: { nom: 'Coucou', texte: null },
      raretes: ['Commune', 'Full Art'],
      description: null,
    });
  });

  it('tire un identifiant libre du nom', () => {
    expect(idDepuisNom('Général Kamp', new Set())).toBe('general-kamp');
    expect(idDepuisNom('  Sudo rm -rf / !', new Set())).toBe('sudo-rm-rf');
    expect(idDepuisNom('Kamp', new Set(['kamp', 'kamp-2']))).toBe('kamp-3');
    expect(idDepuisNom('???', new Set())).toBe('carte');
  });

  it('donne un effet valide pour chaque type simple', () => {
    for (const type of TYPES_EFFET.filter((t) => !['hasard', 'plusieurs', 'choix'].includes(t))) {
      const erreurs: string[] = [];
      validerRegle(changerType(null, type), type, erreurs);
      expect(erreurs).toEqual([]);
    }
  });

  it('garde les options et les champs compatibles en changeant de type', () => {
    const avant = avecOption(changerType(null, 'degats'), 'puis_meurt', true);
    avant.cible = 'voisines';
    const apres = changerType(avant, 'tuer');
    expect(apres).toEqual({ type: 'tuer', puis_meurt: true, cible: 'voisines' });
    expect(avecOption(apres, 'puis_meurt', false)).toEqual({ type: 'tuer', cible: 'voisines' });
  });

  it('retire le nom du fichier des erreurs', () => {
    expect(messageErreur('data/cartes/personnages.json, carte "Kamp" : "vie" doit…')).toBe(
      'carte "Kamp" : "vie" doit…',
    );
  });
});
