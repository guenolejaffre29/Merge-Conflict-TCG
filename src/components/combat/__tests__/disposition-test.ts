import { CarteEnJeu } from '../../../combat/partie';
import { disposer, eventail, noterEmplacements, rangerSalleDesProfs, Rect } from '../disposition';

const dedans = (r: Rect, largeur: number, hauteur: number) =>
  r.x >= 0 && r.y >= 0 && r.x + r.largeur <= largeur + 0.5 && r.y + r.hauteur <= hauteur + 0.5;

const chevauche = (a: Rect, b: Rect) =>
  a.x < b.x + b.largeur && b.x < a.x + a.largeur && a.y < b.y + b.hauteur && b.y < a.y + a.hauteur;

describe('disposer', () => {
  for (const [largeur, hauteur] of [
    [390, 690],
    [360, 560],
    [1100, 560],
    [800, 900],
  ]) {
    it(`tient tout le plateau dans ${largeur} × ${hauteur}`, () => {
      const d = disposer(largeur, hauteur, 3, 5);
      const places = [d.soi, d.adverse].flatMap((c) => [...c.classe, ...c.profs, c.pioche, c.defausse]);
      expect(places).toHaveLength(20);
      for (const p of places) {
        expect(dedans(p, largeur, hauteur)).toBe(true);
        expect(p.y).toBeGreaterThanOrEqual(d.plateau.y);
        expect(p.y + p.hauteur).toBeLessThanOrEqual(d.plateau.y + d.plateau.hauteur + 0.5);
        expect(p.largeur).toBeGreaterThan(40);
      }
      places.forEach((a, i) => places.slice(i + 1).forEach((b) => expect(chevauche(a, b)).toBe(false)));
      // Les en-têtes restent sur le plateau, sans couvrir de place.
      const bords = [d.soi, d.adverse].map((c) => c.entete);
      for (const r of bords) {
        expect(r.y).toBeGreaterThanOrEqual(d.plateau.y);
        expect(r.y + r.hauteur).toBeLessThanOrEqual(d.plateau.y + d.plateau.hauteur + 0.5);
        for (const p of places) expect(chevauche(r, p)).toBe(false);
      }
      bords.forEach((a, i) => bords.slice(i + 1).forEach((b) => expect(chevauche(a, b)).toBe(false)));
    });
  }

  it('met la pioche avant la salle de classe et la défausse après, de la taille d’une carte', () => {
    const pc = disposer(1100, 560, 3, 5);
    for (const camp of [pc.soi, pc.adverse]) {
      expect(camp.pioche.y).toBe(camp.classe[0].y);
      expect(camp.defausse.y).toBe(camp.classe[0].y);
      expect(camp.pioche.x + camp.pioche.largeur).toBeLessThan(camp.classe[0].x);
      expect(camp.defausse.x).toBeGreaterThan(camp.classe[2].x + camp.classe[2].largeur);
      expect(camp.pioche.hauteur).toBe(camp.classe[0].hauteur);
    }
    const tel = disposer(390, 690, 3, 5);
    for (const camp of [tel.soi, tel.adverse]) {
      expect(camp.pioche.x).toBe(camp.classe[0].x);
      expect(camp.defausse.x).toBe(camp.classe[0].x);
      expect(camp.pioche.y + camp.pioche.hauteur).toBeLessThan(camp.classe[0].y);
      expect(camp.defausse.y).toBeGreaterThan(camp.classe[2].y + camp.classe[2].hauteur);
      expect(camp.pioche.largeur).toBe(camp.classe[0].largeur);
    }
  });

  it('aligne la salle des profs : en colonne sur téléphone, sur une ligne sur PC', () => {
    const tel = disposer(390, 690, 3, 5);
    const pc = disposer(1100, 560, 3, 5);
    expect(tel.sens).toBe('cote');
    expect(pc.sens).toBe('face');
    for (const camp of [tel.soi, tel.adverse]) expect(new Set(camp.profs.map((p) => p.x)).size).toBe(1);
    for (const camp of [pc.soi, pc.adverse]) expect(new Set(camp.profs.map((p) => p.y)).size).toBe(1);
  });

  it('sur PC, garde à gauche du plateau une zone pour le journal, sans rien couvrir', () => {
    const d = disposer(1280, 620, 3, 5);
    expect(d.journal).not.toBeNull();
    const journal = d.journal!;
    expect(journal.hauteur).toBeGreaterThan(100);
    const autres = [d.soi, d.adverse].flatMap((c) => [...c.classe, ...c.profs, c.pioche, c.defausse, c.entete]);
    for (const r of autres) expect(chevauche(journal, r)).toBe(false);
    expect(disposer(390, 690, 3, 5).journal).toBeNull();
  });

  it('sur PC, met l’adversaire en haut et soi en bas', () => {
    const d = disposer(1100, 560, 3, 5);
    expect(d.adverse.profs[0].y).toBeLessThan(d.adverse.classe[0].y);
    expect(d.adverse.classe[0].y).toBeLessThan(d.soi.classe[0].y);
    expect(d.soi.classe[0].y).toBeLessThan(d.soi.profs[0].y);
  });

  it('met son camp à gauche et les salles de classe face à face au milieu', () => {
    const d = disposer(390, 690, 3, 5);
    expect(d.soi.profs[0].x).toBeLessThan(d.soi.classe[0].x);
    expect(d.soi.classe[0].x).toBeLessThan(d.adverse.classe[0].x);
    expect(d.adverse.classe[0].x).toBeLessThan(d.adverse.profs[0].x);
  });
});

describe('eventail', () => {
  it('centre les cartes et les incline de part et d’autre', () => {
    const zone = { x: 0, y: 500, largeur: 300, hauteur: 100 };
    const places = eventail(5, zone, 70);
    expect(places[2].angle).toBe(0);
    expect(places[0].angle).toBeLessThan(0);
    expect(places[4].angle).toBeGreaterThan(0);
    expect(places[0].x).toBeGreaterThanOrEqual(0);
    expect(places[4].x + 70).toBeLessThanOrEqual(300);
    expect(eventail(0, zone, 70)).toEqual([]);
  });
});

describe('rangerSalleDesProfs', () => {
  const carte = (uid: string) => ({ uid }) as CarteEnJeu;

  it('garde la place choisie et remplit les autres places libres', () => {
    const rangee = rangerSalleDesProfs([carte('a'), carte('b'), carte('c')], { b: 3 }, 5);
    expect(rangee.map((c) => c?.uid ?? null)).toEqual(['a', 'c', null, 'b', null]);
    expect(noterEmplacements([rangee])).toEqual({ a: 0, c: 1, b: 3 });
  });

  it('ignore une place déjà prise ou hors de la salle', () => {
    const rangee = rangerSalleDesProfs([carte('a'), carte('b')], { a: 1, b: 1 }, 2);
    expect(rangee.map((c) => c?.uid)).toEqual(['b', 'a']);
    expect(rangerSalleDesProfs([carte('a')], { a: 9 }, 2).map((c) => c?.uid ?? null)).toEqual(['a', null]);
  });
});
