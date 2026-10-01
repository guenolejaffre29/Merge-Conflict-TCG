import { donnees } from '../../../donnees';
import { GABARIT, tailleNom } from '../gabarit';

describe('tailleNom', () => {
  it('garde les noms courts sur une ligne, en grand', () => {
    expect(tailleNom('Kamp')).toEqual({ taille: GABARIT.entete.nom, lignes: 1 });
  });

  it('passe les noms longs sur deux lignes sans dépasser la taille prévue', () => {
    const { taille, lignes } = tailleNom('Plus de café en salle des profs');
    expect(lignes).toBe(2);
    expect(taille).toBeLessThanOrEqual(GABARIT.entete.nomDeuxLignes);
    expect(taille).toBeGreaterThan(8);
  });

  it('donne une taille lisible à toutes les cartes', () => {
    const { personnages, sorts } = donnees();
    for (const { nom } of [...personnages, ...sorts]) expect(tailleNom(nom).taille).toBeGreaterThanOrEqual(9);
  });

  it('écrit le nom en entier, plus petit, sur une petite carte', () => {
    const { personnages, sorts } = donnees();
    const echelle = 0.33;
    const place = 150 * echelle;
    for (const { nom } of [...personnages, ...sorts]) {
      const { taille, lignes } = tailleNom(nom, place, echelle);
      expect(taille).toBeLessThanOrEqual(GABARIT.entete.nom * echelle);
      expect(taille * nom.length * 0.78).toBeLessThanOrEqual(place * (lignes === 1 ? 1 : 1.8) + 1e-9);
    }
  });
});
