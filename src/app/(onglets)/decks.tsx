import { router } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";

import {
  nombreExemplaires,
  plusHauteRarete,
} from "../../collection/collection";
import { useCollection } from "../../collection/CollectionProvider";
import { catalogueDePartie } from "../../combat/preparation";
import {
  CarteVisuelle,
  DosDeCarte,
} from "../../components/carte/CarteVisuelle";
import { ParPaquets } from "../../components/affichageProgressif";
import { infosCarte } from "../../components/carte/infosCarte";
import {
  BarreProgression,
  Bouton,
  EcranDefilant,
  Panneau,
  Pastille,
  SousTitre,
  Texte,
  Titre,
} from "../../components/ui";
import {
  ajouterCarte,
  chercherCartes,
  Deck,
  erreursDeck,
  exemplairesPermis,
  garderLesCartesPossedees,
  retirerCarte,
  tailleDeck,
} from "../../decks/decks";
import { useDecks } from "../../decks/DecksProvider";
import { donnees, estJouable } from "../../donnees";
import { couleurs, polices } from "../../theme/theme";
import { grilleDeCartes, useLargeurDeGrille } from "../../components/grilleCartes";

export default function Decks() {
  const { regles, personnages, sorts, boosters } = donnees();
  const { width } = useWindowDimensions();
  const ordreRaretes = boosters.raretes.map((r) => r.nom);
  const { collection } = useCollection();
  const { decks, choisi, charge, enregistrer, supprimer, choisir } = useDecks();
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");

  // Les personnages sans vie ni attaque jouent avec les valeurs d'essai de data/regles.json.
  const contexte = {
    regles,
    personnages: catalogueDePartie({ personnages, sorts }, regles).personnages,
    sorts,
    collection,
  };
  const deck = decks.find((d) => d.id === ouvert) ?? null;

  const nouveau = () => {
    const cree: Deck = {
      id: `deck-${Date.now()}`,
      nom: `Deck ${decks.length + 1}`,
      cartes: {},
    };
    enregistrer(cree);
    setRecherche("");
    setOuvert(cree.id);
  };

  // Grille de l'éditeur : toujours 3 cartes par ligne sur téléphone, d'après sa largeur mesurée.
  const { largeur: largeurGrille, onLayout: mesurerGrille } = useLargeurDeGrille(Math.min(width, 900) - 32);

  if (!charge) {
    return (
      <EcranDefilant>
        <Texte doux>Chargement des decks…</Texte>
      </EcranDefilant>
    );
  }

  if (deck === null) {
    return (
      <EcranDefilant>
        <Bouton
          titre="‹ Collection"
          variante="discret"
          onPress={() => router.push("/collection")}
          style={styles.retour}
        />
        <View style={styles.enteteListe}>
          <Titre>Mes decks</Titre>
          <Pressable
            onPress={nouveau}
            accessibilityRole="button"
            accessibilityLabel="Créer un deck"
            style={({ pressed }) => [styles.plus, pressed && styles.plusAppuye]}
          >
            <Text style={styles.plusTexte}>+</Text>
          </Pressable>
        </View>
        <Texte doux>
          Un deck contient {regles.taille_deck} cartes de ta collection : autant
          d’exemplaires d’une carte que tu en possèdes,{" "}
          {regles.exemplaires_max_par_carte} au maximum.
        </Texte>
        {decks.length === 0 ? (
          <View style={styles.vide}>
            <View style={styles.eventail}>
              {[-12, 0, 12].map((angle, i) => (
                <View
                  key={angle}
                  style={[
                    styles.eventailCarte,
                    {
                      transform: [
                        { rotate: `${angle}deg` },
                        { translateX: (i - 1) * 26 },
                      ],
                    },
                  ]}
                >
                  <DosDeCarte largeur={84} />
                </View>
              ))}
            </View>
            <Texte doux style={styles.centreTexte}>
              Aucun deck pour l’instant : touche + pour créer ton premier deck
              et partir en partiel.
            </Texte>
          </View>
        ) : null}
        {decks.map((item) => {
          const valide = erreursDeck(item, contexte).length === 0;
          // Les trois premières cartes du deck, en éventail.
          const apercu = Object.keys(item.cartes)
            .filter((id) => (item.cartes[id] ?? 0) > 0)
            .slice(0, 3);
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                setRecherche("");
                setOuvert(item.id);
              }}
            >
              <Panneau or={choisi === item.id} style={styles.deck}>
                <View style={styles.apercu}>
                  {apercu.length === 0 ? (
                    <DosDeCarte largeur={48} />
                  ) : (
                    apercu.map((id, i) => {
                      const infos = infosCarte(id);
                      return infos ? (
                        <View
                          key={id}
                          style={[
                            styles.apercuCarte,
                            {
                              transform: [
                                {
                                  rotate: `${(i - (apercu.length - 1) / 2) * 10}deg`,
                                },
                                { translateX: i * 10 },
                              ],
                            },
                          ]}
                        >
                          <CarteVisuelle
                            carte={infos}
                            rarete={
                              plusHauteRarete(collection, id, ordreRaretes) ??
                              "Commune"
                            }
                            largeur={48}
                            miniature
                          />
                        </View>
                      ) : null;
                    })
                  )}
                </View>
                <View style={styles.texte}>
                  <View style={styles.ligne}>
                    <Text style={styles.nom}>{item.nom}</Text>
                    {choisi === item.id ? (
                      <Pastille or>Pour combattre</Pastille>
                    ) : null}
                  </View>
                  <BarreProgression
                    valeur={tailleDeck(item)}
                    max={regles.taille_deck}
                  />
                  <Text style={[styles.etat, valide && styles.ok]}>
                    {tailleDeck(item)}/{regles.taille_deck} cartes ·{" "}
                    {valide ? "prêt" : "incomplet"}
                  </Text>
                </View>
              </Panneau>
            </Pressable>
          );
        })}
      </EcranDefilant>
    );
  }

  const erreurs = erreursDeck(deck, contexte);
  // Seules les cartes possédées peuvent entrer dans le deck ; celles qu'il contient sans qu'on les
  // possède encore (remise à zéro, échange) restent affichées pour pouvoir les retirer.
  const possedees = [...personnages, ...sorts].filter(
    (c) =>
      nombreExemplaires(collection, c.id) > 0 || (deck.cartes[c.id] ?? 0) > 0,
  );
  const enTrop = garderLesCartesPossedees(deck, collection, regles);
  const aDesCartesManquantes = tailleDeck(enTrop) < tailleDeck(deck);
  const trouvees = chercherCartes(possedees, recherche);
  const { largeurCarte: largeurTuile } = grilleDeCartes(largeurGrille, {
    quatreDes: 480,
    ecartLarge: 10,
    ecartEtroit: 10,
  });

  return (
    <EcranDefilant>
      <Bouton
        titre="← Mes decks"
        variante="discret"
        onPress={() => setOuvert(null)}
        style={styles.retour}
      />
      <TextInput
        style={styles.champ}
        value={deck.nom}
        onChangeText={(nom) => enregistrer({ ...deck, nom })}
        accessibilityLabel="Nom du deck"
        placeholderTextColor={couleurs.texteDoux}
      />
      <Panneau or={erreurs.length === 0}>
        <BarreProgression valeur={tailleDeck(deck)} max={regles.taille_deck} />
        <Texte>
          {tailleDeck(deck)}/{regles.taille_deck} cartes
        </Texte>
        {erreurs.length === 0 ? (
          <Texte style={styles.ok}>Deck prêt à jouer.</Texte>
        ) : (
          erreurs.map((erreur) => (
            <Texte key={erreur} style={styles.erreur}>
              {erreur}
            </Texte>
          ))
        )}
        {aDesCartesManquantes ? (
          <Bouton
            titre="Retirer les cartes que tu n’as plus"
            variante="violet"
            petit
            onPress={() => enregistrer(enTrop)}
            style={styles.retour}
          />
        ) : null}
      </Panneau>
      <View style={styles.actions}>
        <Bouton
          titre={
            choisi === deck.id
              ? "Choisi pour combattre"
              : "Choisir pour combattre"
          }
          onPress={() => choisir(deck.id)}
          desactive={erreurs.length > 0 || choisi === deck.id}
          style={styles.action}
        />
        <Bouton
          titre="Supprimer"
          variante="danger"
          onPress={() => {
            supprimer(deck.id);
            setOuvert(null);
          }}
        />
      </View>
      <SousTitre>Cartes de ta collection</SousTitre>
      <TextInput
        style={styles.recherche}
        value={recherche}
        onChangeText={setRecherche}
        placeholder="Chercher une carte par son nom"
        placeholderTextColor={couleurs.texteDoux}
        accessibilityLabel="Chercher une carte"
        autoCorrect={false}
      />
      <Texte doux style={styles.aide}>
        Touche une carte pour l’ajouter ; les cartes grisées ne sont pas dans le
        deck.
      </Texte>
      {possedees.length === 0 ? (
        <Texte doux>Ouvre des boosters pour avoir des cartes !</Texte>
      ) : null}
      {possedees.length > 0 && trouvees.length === 0 ? (
        <Texte doux>Aucune carte de ta collection ne s’appelle comme ça.</Texte>
      ) : null}
      <View style={styles.grille} onLayout={mesurerGrille}>
        <ParPaquets
          elements={trouvees}
          cle={recherche}
          rendu={(carte) => {
            const dansLeDeck = deck.cartes[carte.id] ?? 0;
            const sansStats = "vie" in carte && !estJouable(carte);
            const infos = infosCarte(carte.id);
            const permis = exemplairesPermis(collection, regles, carte.id);
            const ajouter = () =>
              enregistrer(ajouterCarte(deck, carte.id, permis));
            return (
              <View
                key={carte.id}
                style={[styles.tuile, { width: largeurTuile }]}
              >
                <Pressable
                  onPress={ajouter}
                  accessibilityLabel={`Ajouter ${carte.nom}`}
                  style={dansLeDeck === 0 && styles.horsDeck}
                >
                  {infos ? (
                    <CarteVisuelle
                      carte={infos}
                      rarete={
                        plusHauteRarete(collection, carte.id, ordreRaretes) ??
                        "Commune"
                      }
                      largeur={largeurTuile}
                    />
                  ) : null}
                  {dansLeDeck > 0 ? (
                    <View style={styles.dansLeDeck}>
                      <Text style={styles.dansLeDeckTexte}>×{dansLeDeck}</Text>
                    </View>
                  ) : null}
                  {sansStats ? (
                    <View style={styles.essai}>
                      <Text style={styles.essaiTexte}>
                        essai {regles.partie_essai.attaque}/
                        {regles.partie_essai.vie}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
                <View style={styles.reglage}>
                  <Bouton
                    titre="−"
                    variante="violet"
                    onPress={() => enregistrer(retirerCarte(deck, carte.id))}
                    desactive={dansLeDeck === 0}
                    style={styles.petit}
                  />
                  <Text style={styles.possede}>
                    {dansLeDeck}/{permis}
                  </Text>
                  <Bouton
                    titre="+"
                    variante="violet"
                    onPress={ajouter}
                    desactive={dansLeDeck >= permis}
                    style={styles.petit}
                  />
                </View>
              </View>
            );
          }}
        />
      </View>
    </EcranDefilant>
  );
}

const styles = StyleSheet.create({
  ligne: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  nom: {
    flexShrink: 1,
    color: couleurs.texte,
    fontSize: 16,
    fontWeight: "800",
  },
  retour: {
    alignSelf: "flex-start",
    paddingHorizontal: 0,
  },
  enteteListe: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  plus: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: couleurs.or,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0px 4px 14px rgba(216,169,59,0.35)",
  },
  plusAppuye: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },
  plusTexte: {
    color: couleurs.encre,
    fontSize: 30,
    lineHeight: 32,
    fontWeight: "700",
  },
  recherche: {
    color: couleurs.texte,
    fontSize: 15,
    borderWidth: 1,
    borderColor: couleurs.bord,
    backgroundColor: couleurs.nuitClaire,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  champ: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 26,
    fontWeight: "700",
    borderBottomWidth: 1,
    borderBottomColor: couleurs.bord,
    paddingVertical: 4,
  },
  ok: {
    color: couleurs.vert,
    fontWeight: "700",
  },
  erreur: {
    color: "#FF9DAE",
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  action: {
    flexGrow: 1,
  },
  texte: {
    flex: 1,
    gap: 6,
  },
  etat: {
    color: couleurs.texteDoux,
    fontSize: 13,
    fontWeight: "700",
  },
  deck: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  apercu: {
    width: 76,
    height: 70,
    alignItems: "center",
    justifyContent: "center",
  },
  apercuCarte: {
    position: "absolute",
    left: 4,
  },
  vide: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
  },
  eventail: {
    height: 130,
    width: 200,
    alignItems: "center",
    justifyContent: "center",
  },
  eventailCarte: {
    position: "absolute",
  },
  centreTexte: {
    textAlign: "center",
  },
  aide: {
    fontSize: 13,
  },
  grille: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  tuile: {
    gap: 6,
  },
  horsDeck: {
    opacity: 0.45,
  },
  dansLeDeck: {
    position: "absolute",
    right: -4,
    top: -4,
    backgroundColor: couleurs.or,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 2,
    borderColor: couleurs.nuit,
  },
  dansLeDeckTexte: {
    color: couleurs.encre,
    fontWeight: "900",
    fontSize: 12,
  },
  essai: {
    position: "absolute",
    left: 4,
    bottom: 4,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  essaiTexte: {
    color: couleurs.orClair,
    fontSize: 10,
    fontWeight: "800",
  },
  reglage: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  possede: {
    color: couleurs.texteDoux,
    fontSize: 11,
    fontWeight: "700",
  },
  petit: {
    minHeight: 30,
    width: 30,
    paddingHorizontal: 0,
    borderRadius: 8,
  },
});
