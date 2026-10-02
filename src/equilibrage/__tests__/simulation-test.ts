import { aleatoireAvecGraine } from '../../boosters/tirage';
import type { Personnage, Regles, Sort } from '../../donnees';
import { creerPartie } from '../../combat/partie';
import { evaluer, choisirActionReflechie } from '../joueur';
import { avis, rapport } from '../rapport';
import { fusionner, jouerPartie, simuler, tauxDeck } from '../simulation';

const regles: Regles = {
  moyenne_depart: 10,
  places_salle_de_classe: 3,
  places_salle_des_profs: 5,
  actions_par_tour: 3,
  main_depart: 5,
  pioche_debut_tour: 1,
  taille_deck: 10,
  exemplaires_max_par_carte: 2,
  premier_joueur: 'hasard',
  partie_essai: { vie: 3, attaque: 2 },
};

function personnage(id: string, vie: number | null, attaque: number | null, effet: Personnage['effet'] = null): Personnage {
  return { id, nom: id, vie, attaque, effet, raretes: ['Commune'], description: null };
}

const sortMoyenne: Sort = {
  id: 'bonus',
  nom: 'bonus',
  regle: { type: 'moyenne', valeur: 2, joueur: 'soi' },
} as Sort;

const catalogue = {
  personnages: [
    personnage('geant', 9, 4),
    personnage('moyen', 3, 2),
    personnage('petit', 1, 1),
    personnage('essai', null, null),
    personnage('tueur', 2, 1, { nom: 'Tuer', texte: 'Tue une carte', regle: { type: 'tuer', cible: 'carte_adverse' } }),
  ],
  sorts: [sortMoyenne],
};

describe('outil d’équilibrage', () => {
  it('joue des parties complètes sans action refusée', () => {
    const bilan = simuler({ catalogue, regles, parties: 60, graine: 3 });
    expect(bilan.parties).toBe(60);
    expect(bilan.nulles).toBe(0);
    expect(bilan.toursMoyens).toBeGreaterThan(1);
    // Chaque partie terminée compte une victoire et une défaite pour les cartes des decks.
    const essai = bilan.cartes.find((c) => c.id === 'essai')!;
    expect(essai.vie).toBe(3);
    expect(essai.attaque).toBe(2);
  });

  it('voit qu’une carte bien plus forte fait gagner', () => {
    // Assez de cartes pour que chaque deck n'en contienne qu'une partie.
    const remplissage = Array.from({ length: 20 }, (_, i) => personnage(`moyen-${i}`, 3, 2));
    const grand = { ...catalogue, personnages: [...catalogue.personnages, ...remplissage] };
    const bilan = simuler({ catalogue: grand, regles, parties: 400, graine: 7 });
    const geant = bilan.cartes.find((c) => c.id === 'geant')!;
    const petit = bilan.cartes.find((c) => c.id === 'petit')!;
    expect(tauxDeck(geant)).toBeGreaterThan(tauxDeck(petit));
    expect(avis(geant)).toBe('trop forte');
    expect(rapport(bilan, { graine: 7, secondes: 0 })).toContain('| geant | 9 / 4 |');
  });

  it('est reproductible avec la même graine', () => {
    const decks: [string[], string[]] = [
      ['geant', 'moyen', 'petit', 'tueur', 'bonus', 'geant', 'moyen', 'petit', 'tueur', 'bonus'],
      ['moyen', 'moyen', 'petit', 'petit', 'essai', 'essai', 'tueur', 'tueur', 'bonus', 'bonus'],
    ];
    const cat = { ...catalogue, personnages: catalogue.personnages.map((p) => ({ ...p, vie: p.vie ?? 3, attaque: p.attaque ?? 2 })) };
    const a = jouerPartie({ decks, catalogue: cat, regles, aleatoire: aleatoireAvecGraine(5) });
    const b = jouerPartie({ decks, catalogue: cat, regles, aleatoire: aleatoireAvecGraine(5) });
    expect(a).toEqual(b);
  });

  it('additionne les bilans', () => {
    const a = simuler({ catalogue, regles, parties: 10, graine: 1 });
    const b = simuler({ catalogue, regles, parties: 20, graine: 2 });
    const total = fusionner([a, b]);
    expect(total.parties).toBe(30);
    const id = 'moyen';
    expect(total.cartes.find((c) => c.id === id)!.decks).toBe(
      a.cartes.find((c) => c.id === id)!.decks + b.cartes.find((c) => c.id === id)!.decks,
    );
  });

  it('ne joue un effet que s’il rapporte plus qu’une action', () => {
    const grosBonus = { ...sortMoyenne, id: 'gros-bonus', nom: 'gros-bonus', regle: { type: 'moyenne', valeur: 5, joueur: 'soi' } } as Sort;
    const cat = {
      personnages: catalogue.personnages.map((p) => ({ ...p, vie: p.vie ?? 3, attaque: p.attaque ?? 2 })),
      sorts: [sortMoyenne, grosBonus],
    };
    const partie = creerPartie({
      decks: [[...Array(5).fill('bonus'), ...Array(5).fill('gros-bonus')], Array(10).fill('moyen')],
      catalogue: cat,
      regles,
      aleatoire: aleatoireAvecGraine(1),
    });
    partie.actif = 0;
    partie.joueurs[0].main = [...partie.joueurs[0].main.filter((c) => c.idCarte === 'bonus'), ...partie.joueurs[0].pioche.filter((c) => c.idCarte === 'gros-bonus').slice(0, 1)];
    // +5 de moyenne vaut plus qu'une action, +2 non : seul le gros bonus est joué.
    const choix = choisirActionReflechie(partie);
    expect(choix?.type).toBe('sort');
    expect(choix && 'carte' in choix && partie.joueurs[0].main.find((c) => c.uid === choix.carte)?.idCarte).toBe('gros-bonus');
    expect(evaluer(partie, 0)).toBeCloseTo(-evaluer(partie, 1));
  });
});
