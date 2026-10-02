import { adversairesPossibles, Attente, defisValables, lireAttente, SECONDES_DE_PRESENCE } from '../attente';

const attente = (uid: string, x: Partial<Attente> = {}): Attente => ({
  uid,
  pseudo: uid,
  deck: [],
  version: 'v1',
  points: 0,
  depuis: 1000,
  vu: 1000,
  partie: null,
  ami: null,
  ...x,
});

describe('recherche d’adversaire', () => {
  it('prend le plus ancien des joueurs arrivés avant soi', () => {
    const moi = attente('moi', { depuis: 5000, vu: 5000 });
    const liste = [
      attente('b', { depuis: 3000 }),
      attente('a', { depuis: 2000 }),
      attente('apres', { depuis: 6000 }),
      moi,
    ];
    expect(adversairesPossibles(liste, moi).map((a) => a.uid)).toEqual(['a', 'b']);
    // Le plus ancien n'agit pas : c'est l'autre qui le prendra.
    expect(adversairesPossibles(liste, liste[1])).toEqual([]);
  });

  it('départage deux joueurs arrivés en même temps', () => {
    const a = attente('a');
    const b = attente('b');
    expect(adversairesPossibles([a, b], a)).toEqual([]);
    expect(adversairesPossibles([a, b], b)).toEqual([a]);
  });

  it('ignore les joueurs partis, déjà pris, d’une autre version ou qui défient un ami', () => {
    const moi = attente('moi', { depuis: 200000, vu: 200000 });
    const liste = [
      attente('parti', { vu: 200000 - SECONDES_DE_PRESENCE * 1000 - 1 }),
      attente('pris', { vu: 199000, partie: 'p1' }),
      attente('ancien', { vu: 199000, version: 'v0' }),
      attente('defi', { vu: 199000, ami: 'quelqu-un' }),
      attente('present', { vu: 200000 - SECONDES_DE_PRESENCE * 1000 }),
    ];
    expect(adversairesPossibles(liste, moi).map((a) => a.uid)).toEqual(['present']);
  });
});

describe('défis entre amis', () => {
  it('garde les défis qui me sont adressés, encore valables', () => {
    const defis = [
      attente('vieux', { ami: 'moi', depuis: 1000, vu: 100000 }),
      attente('recent', { ami: 'moi', depuis: 90000, vu: 100000 }),
      attente('pris', { ami: 'moi', partie: 'p1', vu: 100000 }),
      attente('autre', { ami: 'toi', vu: 100000 }),
      attente('parti', { ami: 'moi', vu: 1000 }),
    ];
    expect(defisValables(defis, 'moi', 100000).map((d) => d.uid)).toEqual(['recent', 'vieux']);
  });
});

describe('lecture', () => {
  it('relit une attente, avec l’heure locale tant que le serveur ne l’a pas donnée', () => {
    const brut = { pseudo: 'Léa', deck: ['kamp'], version: 'v1', points: 30, depuis: { toMillis: () => 10 }, vu: null, partie: null, ami: 'max' };
    expect(lireAttente('lea', brut, 99)).toEqual({
      uid: 'lea',
      pseudo: 'Léa',
      deck: ['kamp'],
      version: 'v1',
      points: 30,
      depuis: 10,
      vu: 99,
      partie: null,
      ami: 'max',
    });
    expect(lireAttente('lea', { ...brut, deck: [1] }, 99)).toBeNull();
  });
});
