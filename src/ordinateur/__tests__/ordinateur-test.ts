import { aleatoireAvecGraine } from "../../boosters/tirage";
import { creerPartie, jouer, Partie } from "../../combat/partie";
import type { Personnage, Regles } from "../../donnees";
import { choisirAction, jouerTourOrdinateur } from "../ordinateur";

const regles: Regles = {
  moyenne_depart: 20,
  places_salle_de_classe: 3,
  places_salle_des_profs: 5,
  actions_par_tour: 3,
  main_depart: 5,
  pioche_debut_tour: 1,
  taille_deck: 20,
  exemplaires_max_par_carte: 2,
  premier_joueur: "hasard",
  partie_essai: { vie: 3, attaque: 2 },
};

function personnage(id: string, vie: number, attaque: number): Personnage {
  return {
    id,
    nom: id,
    vie,
    attaque,
    effet: null,
    raretes: ['Commune'],
    description: null,
  };
}

const catalogue = {
  personnages: [
    personnage("fort", 4, 3),
    personnage("faible", 2, 1),
    personnage("tank", 6, 1),
    personnage("pacifiste", 3, 0),
  ],
  sorts: [],
};
const ids = catalogue.personnages.map((p) => p.id);

function deckAuHasard(aleatoire: () => number): string[] {
  return Array.from(
    { length: regles.taille_deck },
    () => ids[Math.floor(aleatoire() * ids.length)],
  );
}

function partieAuHasard(graine: number): Partie {
  const aleatoire = aleatoireAvecGraine(graine);
  return creerPartie({
    decks: [deckAuHasard(aleatoire), deckAuHasard(aleatoire)],
    catalogue,
    regles,
    aleatoire,
  });
}

// Joue la partie entière, l'ordinateur tenant les deux camps.
function simuler(partie: Partie, toursMax = 500): Partie {
  let actuelle = partie;
  while (actuelle.vainqueur === null && actuelle.tour <= toursMax) {
    actuelle = jouerTourOrdinateur(actuelle).partie;
  }
  return actuelle;
}

describe("adversaire ordinateur", () => {
  it("termine 100 parties ordinateur contre ordinateur, sans action refusée", () => {
    for (let graine = 1; graine <= 100; graine++) {
      const fin = simuler(partieAuHasard(graine));
      expect(fin.vainqueur).not.toBeNull();
    }
  });

  it("finit toujours son tour, et laisse la main à l’adversaire", () => {
    const partie = partieAuHasard(7);
    const { partie: apres, actions } = jouerTourOrdinateur(partie);
    expect(actions[actions.length - 1]).toEqual({ type: "finir_tour" });
    expect(apres.actif).not.toBe(partie.actif);
  });

  it("pose une carte au premier tour, la plus forte de sa main", () => {
    const partie = partieAuHasard(3);
    const action = choisirAction(partie);
    expect(action?.type).toBe("poser");
    const main = partie.joueurs[partie.actif].main;
    const choisie = main.find(
      (c) => action?.type === "poser" && c.uid === action.carte,
    )!;
    const meilleure = Math.max(...main.map((c) => c.attaque * 2 + c.vie));
    expect(choisie.attaque * 2 + choisie.vie).toBe(meilleure);
  });

  it("attaque la moyenne quand la salle de classe adverse est vide", () => {
    let partie = partieAuHasard(5);
    // Deux tours de l'ordinateur pour avoir une carte en salle de classe, l'adversaire passe.
    partie = jouerTourOrdinateur(partie).partie;
    const passer = jouer(partie, { type: "finir_tour" });
    if (!passer.ok) throw new Error(passer.erreur);
    const action = choisirAction(passer.partie);
    expect(action).toMatchObject({ type: "attaquer", cible: "moyenne" });
  });

  it("ne renvoie rien quand la partie est finie", () => {
    const fin = simuler(partieAuHasard(11));
    expect(choisirAction(fin)).toBeNull();
    expect(jouerTourOrdinateur(fin).actions).toEqual([]);
  });
});
