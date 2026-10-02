import { carteParUid } from '../../combat/libelles';
import { catalogueDePartie } from '../../combat/preparation';
import { donnees, type Tutoriel } from '../../donnees';
import { actionAttendue, actionsDeLEtape, correspond, erreurDuTutoriel, partieDuTutoriel } from '../tutoriel';

const { personnages, sorts, regles, tutoriel } = donnees();
const catalogue = catalogueDePartie({ personnages, sorts }, regles);

describe('partie guidée de data/tutoriel.json', () => {
  it('se joue jusqu’à la victoire du joueur, étape par étape', () => {
    expect(erreurDuTutoriel(tutoriel, catalogue, regles)).toBeNull();
  });

  it('ne dépend pas de la vie et de l’attaque réglées dans les cartes', () => {
    const equilibre = {
      ...catalogue,
      personnages: catalogue.personnages.map((p) => ({ ...p, vie: 9, attaque: 0 })),
    };
    expect(erreurDuTutoriel(tutoriel, equilibre, regles)).toBeNull();
  });
});

describe('partieDuTutoriel', () => {
  const tuto: Tutoriel = {
    moyenne_ordinateur: 4,
    stats: { kamp: { vie: 7, attaque: 1 } },
    deck_joueur: ['kamp', 'staddon', 'alternance', 'tonin', 'lolive', 'naert', 'godin'],
    deck_ordinateur: ['lalande', 'naert', 'tonin', 'lolive', 'godin', 'stage'],
    etapes: [],
    fin: 'Bravo !',
  };

  it('fait commencer le joueur, avec ses cartes dans l’ordre du fichier', () => {
    const partie = partieDuTutoriel(tuto, catalogue, regles);
    expect(partie.actif).toBe(0);
    expect(partie.joueurs[0].main.map((c) => c.idCarte)).toEqual(tuto.deck_joueur.slice(0, regles.main_depart));
    expect(partie.joueurs[0].pioche.map((c) => c.idCarte)).toEqual(tuto.deck_joueur.slice(regles.main_depart));
    expect(partie.joueurs[1].main.map((c) => c.idCarte)).toEqual(tuto.deck_ordinateur.slice(0, regles.main_depart));
    expect([partie.joueurs[0].moyenne, partie.joueurs[1].moyenne]).toEqual([regles.moyenne_depart, 4]);
    expect(partie.joueurs[0].main[0]).toMatchObject({ vie: 7, attaque: 1 });
  });

  it('ne garde que les actions de l’étape', () => {
    const partie = partieDuTutoriel(tuto, catalogue, regles);
    const poserKamp = actionsDeLEtape(partie, { type: 'poser', carte: 'kamp' });
    expect(poserKamp).toHaveLength(1);
    expect(carteParUid(partie, (poserKamp[0] as { carte: string }).carte)?.idCarte).toBe('kamp');
    expect(actionsDeLEtape(partie, { type: 'poser' })).toHaveLength(regles.main_depart - 1);
    expect(actionAttendue(partie, { type: 'avancer', carte: 'kamp' })).toBeNull();
    expect(correspond(partie, { type: 'finir_tour' }, { type: 'finir_tour' })).toBe(true);
    expect(correspond(partie, { type: 'piocher' }, { type: 'finir_tour' })).toBe(false);
  });

  it('compare la cible par son identifiant, ou « moyenne »', () => {
    const partie = partieDuTutoriel(tuto, catalogue, regles);
    const kamp = partie.joueurs[0].main[0].uid;
    const lalande = partie.joueurs[1].main[0].uid;
    const attaque = { type: 'attaquer' as const, carte: kamp, cible: lalande };
    expect(correspond(partie, attaque, { type: 'attaquer', carte: 'kamp', cible: 'lalande' })).toBe(true);
    expect(correspond(partie, attaque, { type: 'attaquer', cible: 'moyenne' })).toBe(false);
    expect(correspond(partie, { ...attaque, cible: 'moyenne' }, { type: 'attaquer', cible: 'moyenne' })).toBe(true);
  });
});

describe('erreurDuTutoriel', () => {
  it('dit quelle étape coince', () => {
    const etapes = [...tutoriel.etapes];
    // Avancer Kamp avant de l'avoir posé.
    const avancer = etapes.findIndex((e) => e.genre === 'joueur' && e.action.type === 'avancer');
    const poser = etapes.findIndex((e) => e.genre === 'joueur' && e.action.type === 'poser' && e.action.carte === 'kamp');
    [etapes[poser], etapes[avancer]] = [etapes[avancer], etapes[poser]];
    expect(erreurDuTutoriel({ ...tutoriel, etapes }, catalogue, regles)).toBe(
      `Étape n°${poser + 1} (avancer kamp) : cette action n'est pas permise à ce moment.`,
    );
  });

  it('refuse une partie guidée qui ne finit pas par la victoire du joueur', () => {
    const etapes = tutoriel.etapes.slice(0, -1);
    expect(erreurDuTutoriel({ ...tutoriel, etapes }, catalogue, regles)).toBe(
      'La partie guidée ne finit pas par ta victoire.',
    );
  });
});
