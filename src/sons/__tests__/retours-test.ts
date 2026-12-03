import { donnees } from '../../donnees';
import { lireReglages } from '../reglages';
import { retourDeCarte } from '../retours';

const raretes = donnees().boosters.raretes.map((r) => r.nom);

describe('retourDeCarte', () => {
  it('sonne et vibre plus fort pour les cartes plus rares', () => {
    expect(retourDeCarte('Commune', raretes)).toEqual({ son: 'retourne', vibration: 'selection' });
    expect(retourDeCarte('Holographique', raretes)).toEqual({ son: 'rare', vibration: 'moyenne' });
    expect(retourDeCarte('Alternative', raretes)).toEqual({ son: 'rare', vibration: 'moyenne' });
    expect(retourDeCarte('Alternative Full Art', raretes)).toEqual({ son: 'tres-rare', vibration: 'forte' });
    expect(retourDeCarte('Secrète', raretes)).toEqual({ son: 'secrete', vibration: 'succes' });
    expect(retourDeCarte('Créateur', raretes)).toEqual({ son: 'createur', vibration: 'succes' });
  });

  it('traite une rareté inconnue comme une commune', () => {
    expect(retourDeCarte('Inconnue', raretes).son).toBe('retourne');
  });
});

describe('lireReglages', () => {
  it('garde le son et les vibrations sauf s’ils sont coupés', () => {
    expect(lireReglages(null)).toEqual({ son: true, vibrations: true, boostersIllimites: false, cartesEpurees: false });
    expect(lireReglages({ son: false })).toEqual({ son: false, vibrations: true, boostersIllimites: false, cartesEpurees: false });
    expect(lireReglages({ son: 'non', vibrations: false })).toEqual({
      son: true,
      vibrations: false,
      boostersIllimites: false,
      cartesEpurees: false,
    });
  });

  it('n’allume les boosters illimités que s’ils l’ont été explicitement', () => {
    expect(lireReglages({ boostersIllimites: true }).boostersIllimites).toBe(true);
    expect(lireReglages({ boostersIllimites: 'oui' }).boostersIllimites).toBe(false);
  });

  it('n’épure les cartes que si on l’a demandé', () => {
    expect(lireReglages({ cartesEpurees: true }).cartesEpurees).toBe(true);
    expect(lireReglages({ son: false }).cartesEpurees).toBe(false);
  });
});
