import { documentDeModif, lireModif } from '../../cartesEnLigne/modifs';
import { donnees, donneesDuJeu, estReserveeAuxAdmins, idsDesCartesComptees, ModifCarte, utiliserModifs } from '..';

const jeu = donneesDuJeu();
const kamp = jeu.personnages.find((p) => p.id === 'kamp')!;
const leSommer = jeu.personnages.find((p) => p.id === 'le-sommer')!;
const secrete: ModifCarte = {
  id: 'carte-de-test',
  genre: 'personnage',
  carte: { id: 'carte-de-test', nom: 'Carte de test', vie: 4, attaque: 2, effet: null, raretes: ['Secrète'], description: null },
  adminsSeulement: true,
};

describe('cartes réservées aux admins', () => {
  afterEach(() => {
    utiliserModifs([]);
  });

  it("n'existent pas pour un joueur qui n'est pas admin", () => {
    utiliserModifs([secrete], false);
    expect(donnees().personnages.some((p) => p.id === 'carte-de-test')).toBe(false);
    expect(estReserveeAuxAdmins('carte-de-test')).toBe(false);
  });

  it('existent pour un admin, avec leur repère', () => {
    utiliserModifs([secrete], true);
    expect(donnees().personnages.at(-1)?.id).toBe('carte-de-test');
    expect(estReserveeAuxAdmins('carte-de-test')).toBe(true);
    expect(estReserveeAuxAdmins('kamp')).toBe(false);
  });

  it("retirent aussi une carte de data/ aux autres joueurs, partout, totaux compris", () => {
    const modif: ModifCarte = {
      id: 'le-sommer',
      genre: 'personnage',
      carte: { ...leSommer, vie: 9 },
      adminsSeulement: true,
    };
    const avant = idsDesCartesComptees().length;
    utiliserModifs([modif], false);
    expect(donnees().personnages.some((p) => p.id === 'le-sommer')).toBe(false);
    expect(idsDesCartesComptees()).toHaveLength(avant - 1);
    expect(estReserveeAuxAdmins('le-sommer')).toBe(false);
    expect(donnees().tutoriel).toEqual(jeu.tutoriel);
    utiliserModifs([modif], true);
    expect(donnees().personnages.find((p) => p.id === 'le-sommer')?.vie).toBe(9);
    expect(estReserveeAuxAdmins('le-sommer')).toBe(true);
  });

  it('retirent même une carte de la partie guidée, qui disparaît alors pour ce joueur', () => {
    const modif: ModifCarte = { id: 'kamp', genre: 'personnage', carte: kamp, adminsSeulement: true };
    utiliserModifs([modif], false);
    expect(donnees().personnages.some((p) => p.id === 'kamp')).toBe(false);
    expect(donnees().tutoriel).not.toEqual(jeu.tutoriel);
  });

  it('gardent leur marque dans le document Firestore, sans champ en plus pour la validation', () => {
    const document = documentDeModif(secrete);
    expect(Object.keys(document).sort()).toEqual(['contenu', 'genre', 'nom']);
    expect(JSON.parse(document.contenu).admins_seulement).toBe(true);
    expect(lireModif('carte-de-test', document)).toEqual(secrete);
    const publique = lireModif('carte-de-test', documentDeModif({ ...secrete, adminsSeulement: false }));
    expect(publique?.adminsSeulement).toBeUndefined();
    expect(publique?.carte).toEqual(secrete.carte);
  });
});

describe('totaux sans les cartes réservées aux admins', () => {
  afterEach(() => {
    utiliserModifs([]);
  });

  it('ne comptent pas la carte, même pour un admin', () => {
    const avant = idsDesCartesComptees().length;
    utiliserModifs([secrete], true);
    expect(donnees().personnages.some((p) => p.id === 'carte-de-test')).toBe(true);
    expect(idsDesCartesComptees()).not.toContain('carte-de-test');
    expect(idsDesCartesComptees()).toHaveLength(avant);
  });
});
