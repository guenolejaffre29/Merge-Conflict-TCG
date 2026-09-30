import { catalogueDePartie } from '../../combat/preparation';
import { donnees } from '../../donnees';
import type { Defi } from '../../donnees';
import {
  aGagne,
  AUCUN_DEFI,
  defiDuJour,
  graineDuJour,
  lireEtatDefi,
  meilleureSerieDefi,
  noterVictoire,
  partieDuDefi,
  serieDefi,
} from '../defi';

const { personnages, sorts, regles } = donnees();
const catalogue = catalogueDePartie({ personnages, sorts }, regles);

const defi: Defi = {
  recompense_boosters: 1,
  taille_deck: 12,
  variantes: [
    { id: 'normal', nom: 'Normal', texte: 'Rien ne change.' },
    {
      id: 'tout',
      nom: 'Tout change',
      texte: 'Tout change.',
      moyenne_joueur: 12,
      moyenne_ordinateur: 26,
      main_joueur: 7,
      main_ordinateur: 2,
      premier: 'ordinateur',
    },
  ],
};

describe('défi du jour', () => {
  it('est le même pour tout le monde un jour donné, et change le lendemain', () => {
    expect(defiDuJour('2026-09-30', defi, catalogue, regles)).toEqual(defiDuJour('2026-09-30', defi, catalogue, regles));
    expect(partieDuDefi(defiDuJour('2026-09-30', defi, catalogue, regles), catalogue, regles)).toEqual(
      partieDuDefi(defiDuJour('2026-09-30', defi, catalogue, regles), catalogue, regles),
    );
    expect(graineDuJour('2026-09-30')).not.toBe(graineDuJour('2026-10-01'));
    expect(defiDuJour('2026-10-01', defi, catalogue, regles).decks).not.toEqual(
      defiDuJour('2026-09-30', defi, catalogue, regles).decks,
    );
  });

  it('tire des decks de la taille demandée et toutes les variantes au fil des jours', () => {
    const vues = new Set<string>();
    for (let jour = 1; jour <= 28; jour++) {
      const du = defiDuJour(`2026-02-${String(jour).padStart(2, '0')}`, defi, catalogue, regles);
      expect(du.decks[0]).toHaveLength(12);
      expect(du.decks[1]).toHaveLength(12);
      vues.add(du.variante.id);
    }
    expect(vues).toEqual(new Set(['normal', 'tout']));
  });

  it('applique la variante à la partie', () => {
    const variante = defi.variantes[1];
    const partie = partieDuDefi({ jour: '2026-09-30', variante, decks: [Array(12).fill('kamp'), Array(12).fill('staddon')] }, catalogue, regles);
    expect(partie.joueurs[0].moyenne).toBe(12);
    expect(partie.joueurs[1].moyenne).toBe(26);
    expect(partie.joueurs[0].main).toHaveLength(7);
    expect(partie.joueurs[0].pioche).toHaveLength(5);
    expect(partie.joueurs[1].main).toHaveLength(2);
    expect(partie.joueurs[1].pioche).toHaveLength(10);
    expect(partie.actif).toBe(1);
  });

  it('garde les règles habituelles sans variante', () => {
    const variante = defi.variantes[0];
    const partie = partieDuDefi({ jour: '2026-09-30', variante, decks: [Array(12).fill('kamp'), Array(12).fill('staddon')] }, catalogue, regles);
    expect(partie.joueurs.map((j) => j.moyenne)).toEqual([regles.moyenne_depart, regles.moyenne_depart]);
    expect(partie.joueurs.map((j) => j.main.length)).toEqual([regles.main_depart, regles.main_depart]);
  });
});

describe('victoires du défi', () => {
  it('ne note une victoire qu’une fois par jour', () => {
    const une = noterVictoire(AUCUN_DEFI, '2026-09-30');
    expect(aGagne(une, '2026-09-30')).toBe(true);
    expect(noterVictoire(une, '2026-09-30')).toBe(une);
    expect(aGagne(une, '2026-10-01')).toBe(false);
  });

  it('compte la série de jours gagnés, sans la perdre avant la fin du jour', () => {
    const etat = ['2026-09-27', '2026-09-28', '2026-09-29'].reduce(noterVictoire, AUCUN_DEFI);
    expect(serieDefi(etat, '2026-09-30')).toBe(3);
    expect(serieDefi(noterVictoire(etat, '2026-09-30'), '2026-09-30')).toBe(4);
    expect(serieDefi(etat, '2026-10-01')).toBe(0);
    expect(serieDefi(['2026-02-28', '2026-03-01'].reduce(noterVictoire, AUCUN_DEFI), '2026-03-01')).toBe(2);
    expect(meilleureSerieDefi(['2026-09-20', '2026-09-21', '2026-09-22', '2026-09-28', '2026-09-29'].reduce(noterVictoire, AUCUN_DEFI))).toBe(3);
    expect(meilleureSerieDefi(AUCUN_DEFI)).toBe(0);
  });

  it('relit une sauvegarde en ignorant ce qui est abîmé', () => {
    expect(lireEtatDefi({ gagnes: ['2026-09-30', 'hier', 3, '2026-09-29', '2026-09-30'] })).toEqual({
      gagnes: ['2026-09-29', '2026-09-30'],
    });
    expect(lireEtatDefi(null)).toEqual(AUCUN_DEFI);
  });
});
