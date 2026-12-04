import AsyncStorage from "@react-native-async-storage/async-storage";

import { ajouterCartes, COLLECTION_VIDE } from "../../collection/collection";
import { Personnage, Regles, Sort } from "../../donnees";
import {
  ajouterCarte,
  chercherCartes,
  Deck,
  exemplairesPermis,
  erreursDeck,
  garderLesCartesPossedees,
  lireDecks,
  retirerCarte,
  tailleDeck,
} from "../decks";
import { chargerDecks, CLE_DECKS, sauvegarderDecks } from "../stockage";

jest.mock("@react-native-async-storage/async-storage", () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- mock fourni par la bibliothèque
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

const regles: Regles = {
  moyenne_depart: 20,
  places_salle_de_classe: 3,
  places_salle_des_profs: 5,
  actions_par_tour: 3,
  main_depart: 5,
  pioche_debut_tour: 1,
  taille_deck: 4,
  exemplaires_max_par_carte: 2,
  premier_joueur: "hasard",
  partie_essai: { vie: 3, attaque: 2 },
};
const personnage = (
  id: string,
  nom: string,
  vie: number | null,
): Personnage => ({
  id,
  nom,
  vie,
  attaque: vie === null ? null : 1,
  effet: null,
  raretes: ["Commune"],
  description: null,
});
const personnages = [
  personnage("kamp", "Kamp", 3),
  personnage("staddon", "Staddon", null),
];
const sorts: Sort[] = [
  {
    id: "ru",
    nom: "RU",
    categorie: "ses_bancs",
    effet: "+1 PV",
    type: "bonus",
  },
];
const collection = ajouterCartes(COLLECTION_VIDE, [
  { carte: { id: "kamp" }, rarete: "Commune" },
  { carte: { id: "kamp" }, rarete: "Holographique" },
  { carte: { id: "kamp" }, rarete: "Commune" },
  { carte: { id: "staddon" }, rarete: "Commune" },
  { carte: { id: "ru" }, rarete: "Commune" },
  { carte: { id: "ru" }, rarete: "Commune" },
]);
const contexte = { regles, personnages, sorts, collection };
const vide: Deck = { id: "d1", nom: "Test", cartes: {} };

describe("composition", () => {
  it("ajoute et retire des exemplaires", () => {
    let deck = ajouterCarte(ajouterCarte(vide, "kamp"), "kamp");
    expect(deck.cartes).toEqual({ kamp: 2 });
    expect(tailleDeck(deck)).toBe(2);
    deck = retirerCarte(retirerCarte(deck, "kamp"), "kamp");
    expect(deck.cartes).toEqual({});
    expect(vide.cartes).toEqual({});
  });
});

describe("limites", () => {
  it("permet autant d’exemplaires que possédés, dans la limite des règles", () => {
    expect(exemplairesPermis(collection, regles, "kamp")).toBe(2);
    expect(exemplairesPermis(collection, regles, "staddon")).toBe(1);
    expect(exemplairesPermis(collection, regles, "inconnue")).toBe(0);
  });

  it("retire du deck les cartes qu’on ne possède plus", () => {
    const deck: Deck = {
      id: "d",
      nom: "D",
      cartes: { kamp: 2, staddon: 2, inconnue: 1 },
    };
    expect(garderLesCartesPossedees(deck, collection, regles).cartes).toEqual({
      kamp: 2,
      staddon: 1,
    });
  });

  it("n’ajoute pas au-delà du maximum", () => {
    const un = ajouterCarte(vide, "staddon", 1);
    expect(ajouterCarte(un, "staddon", 1)).toBe(un);
    expect(ajouterCarte(vide, "inconnue", 0)).toBe(vide);
  });
});

describe("chercherCartes", () => {
  it("cherche dans les noms sans tenir compte des accents ni des majuscules", () => {
    const cartes = [{ nom: "Général Kamp" }, { nom: "Staddon" }];
    expect(chercherCartes(cartes, "general")).toEqual([
      { nom: "Général Kamp" },
    ]);
    expect(chercherCartes(cartes, " KAMP ")).toEqual([{ nom: "Général Kamp" }]);
    expect(chercherCartes(cartes, "")).toEqual(cartes);
  });
});

describe("erreursDeck", () => {
  it("accepte un deck complet de cartes possédées et jouables", () => {
    const deck: Deck = { ...vide, cartes: { kamp: 2, ru: 2 } };
    expect(erreursDeck(deck, contexte)).toEqual([]);
  });

  it("refuse un deck de la mauvaise taille", () => {
    expect(erreursDeck({ ...vide, cartes: { kamp: 1 } }, contexte)).toEqual([
      "Le deck doit contenir 4 cartes (il en a 1).",
    ]);
  });

  it("refuse trop d’exemplaires, des cartes non possédées ou sans stats", () => {
    expect(
      erreursDeck({ ...vide, cartes: { kamp: 3, staddon: 1 } }, contexte),
    ).toEqual([
      "Kamp : 3 exemplaires, 2 au maximum.",
      "Staddon n’a pas encore de vie et d’attaque : elle ne peut pas entrer dans un deck.".replace(
        /’/g,
        "'",
      ),
    ]);
    expect(
      erreursDeck(
        { ...vide, cartes: { ru: 2, kamp: 1, fantome: 1 } },
        contexte,
      ),
    ).toEqual(["La carte « fantome » n'existe plus : retire-la du deck."]);
    const pasAssez = erreursDeck(
      { ...vide, cartes: { ru: 2, kamp: 2 } },
      { ...contexte, collection: COLLECTION_VIDE },
    );
    expect(pasAssez).toEqual([
      "RU : le deck en demande 2, tu en possèdes 0.",
      "Kamp : le deck en demande 2, tu en possèdes 0.",
    ]);
  });
});

describe("sauvegarde", () => {
  beforeEach(() => AsyncStorage.clear());

  it("retrouve les decks et le deck choisi", async () => {
    const sauvegarde = {
      decks: [{ ...vide, cartes: { kamp: 2 } }],
      choisi: "d1",
    };
    await sauvegarderDecks(sauvegarde);
    expect(await chargerDecks()).toEqual(sauvegarde);
  });

  it("oublie un deck choisi qui n’existe plus et ignore une sauvegarde abîmée", async () => {
    await sauvegarderDecks({ decks: [], choisi: "d1" });
    expect(await chargerDecks()).toEqual({ decks: [], choisi: null });
    await AsyncStorage.setItem(CLE_DECKS, "abîmé");
    expect(await chargerDecks()).toEqual({ decks: [], choisi: null });
    expect(
      lireDecks([{ id: "x", nom: "X", cartes: { kamp: -1, ru: 1 } }, 3]),
    ).toEqual([{ id: "x", nom: "X", cartes: { ru: 1 } }]);
  });
});

describe("cartes retirées du jeu", () => {
  it("sont enlevées des decks sauvegardés", () => {
    expect(lireDecks([{ id: "d", nom: "Deck", cartes: { kamp: 2, "le-sommier": 1 } }])).toEqual([
      { id: "d", nom: "Deck", cartes: { kamp: 2 } },
    ]);
  });
});
