import { donnees } from "../../donnees";
import { AUCUN_BOOSTER_OUVERT, lireBoostersDuJour } from "../boostersDuJour";
import {
  boostersRecents,
  contientAlternativeOuPlus,
  noterPourGodPack,
  prochainEstGodPack,
  tirerGodPack,
} from "../godPack";
import { aleatoireAvecGraine, CarteTirable, tirerBooster } from "../tirage";

const { boosters, personnages, sorts } = donnees();
const godPack = boosters.god_pack!;
const HEURE = 60 * 60 * 1000;
const DEBUT = Date.UTC(2026, 10, 27, 12);

const sansAlt = [
  { rarete: "Commune" },
  { rarete: "Holographique" },
  { rarete: "Full Art" },
];

const cartes: CarteTirable[] = [...personnages, ...sorts].map((c) => ({
  id: c.id,
  nom: c.nom,
  raretes:
    "raretes" in c && c.raretes ? c.raretes : boosters.raretes_des_sorts!,
}));

describe("god packs", () => {
  it("sont réglés dans data/boosters.json : 20 boosters sur 24 h, 90 % AFA ou Secrète, 10 % Légendaire", () => {
    expect(godPack.boosters_sans_rare).toBe(20);
    expect(godPack.heures).toBe(24);
    expect(godPack.rarete_min).toBe("Alternative");
    const chance = (nom: string) =>
      godPack.raretes.find((r) => r.nom === nom)?.chance ?? 0;
    expect(chance("Alternative Full Art") + chance("Secrète")).toBe(90);
    expect(chance("Légendaire")).toBe(10);
  });

  it("reconnaissent les cartes Alternative ou plus", () => {
    expect(contientAlternativeOuPlus(sansAlt, boosters)).toBe(false);
    for (const rarete of [
      "Alternative",
      "Alternative Full Art",
      "Secrète",
      "Légendaire",
    ]) {
      expect(
        contientAlternativeOuPlus([...sansAlt, { rarete }], boosters),
      ).toBe(true);
    }
  });

  it("arrivent après 20 boosters d’affilée sans Alternative ou plus", () => {
    let etat = { sansAlternative: [] as number[], godPackDemande: false };
    for (let i = 0; i < 20; i++) {
      const t = DEBUT + i * HEURE;
      expect(prochainEstGodPack(etat, t, boosters)).toBe(false);
      etat = {
        ...etat,
        sansAlternative: noterPourGodPack(
          etat.sansAlternative,
          sansAlt,
          t,
          boosters,
        ),
      };
    }
    expect(prochainEstGodPack(etat, DEBUT + 20 * HEURE, boosters)).toBe(true);
    // Le god pack ouvert (que des raretés hautes) remet la série à zéro.
    const pack = tirerGodPack(cartes, boosters, aleatoireAvecGraine(1));
    etat = {
      ...etat,
      sansAlternative: noterPourGodPack(
        etat.sansAlternative,
        pack,
        DEBUT + 20 * HEURE,
        boosters,
      ),
    };
    expect(etat.sansAlternative).toEqual([]);
    expect(prochainEstGodPack(etat, DEBUT + 21 * HEURE, boosters)).toBe(false);
  });

  it("repartent de zéro après une Alternative", () => {
    let serie: number[] = [];
    for (let i = 0; i < 19; i++)
      serie = noterPourGodPack(serie, sansAlt, DEBUT + i, boosters);
    serie = noterPourGodPack(
      serie,
      [...sansAlt, { rarete: "Alternative" }],
      DEBUT + 19,
      boosters,
    );
    expect(serie).toEqual([]);
    expect(
      prochainEstGodPack(
        { sansAlternative: serie, godPackDemande: false },
        DEBUT + 20,
        boosters,
      ),
    ).toBe(false);
  });

  it("ne comptent que les boosters des dernières 24 heures", () => {
    // 20 boosters étalés sur 22 h 48 : un jour après le premier, il ne compte plus.
    const serie = Array.from({ length: 20 }, (_, i) => DEBUT + i * 1.2 * HEURE);
    const apres = DEBUT + 24 * HEURE + 1;
    expect(boostersRecents(serie, apres, godPack)).toHaveLength(19);
    expect(
      prochainEstGodPack(
        { sansAlternative: serie, godPackDemande: false },
        apres,
        boosters,
      ),
    ).toBe(false);
    expect(
      prochainEstGodPack(
        { sansAlternative: serie, godPackDemande: false },
        DEBUT + 24 * HEURE - 1,
        boosters,
      ),
    ).toBe(true);
  });

  it("arrivent tout de suite quand un admin en demande un", () => {
    expect(
      prochainEstGodPack(
        { sansAlternative: [], godPackDemande: true },
        DEBUT,
        boosters,
      ),
    ).toBe(true);
  });

  it("ne tirent que des Alternative Full Art, Secrètes et Légendaires, avec les bonnes chances", () => {
    const aleatoire = aleatoireAvecGraine(42);
    const compte = new Map<string, number>();
    const N = 20000;
    for (let i = 0; i < N; i++) {
      for (const { carte, rarete } of tirerGodPack(
        cartes,
        boosters,
        aleatoire,
      )) {
        expect(carte.raretes).toContain(rarete);
        compte.set(rarete, (compte.get(rarete) ?? 0) + 1);
      }
    }
    const total = N * boosters.cartes_par_booster;
    expect([...compte.keys()].sort()).toEqual([
      "Alternative Full Art",
      "Légendaire",
      "Secrète",
    ]);
    const part = (nom: string) => (compte.get(nom) ?? 0) / total;
    expect(part("Alternative Full Art") + part("Secrète")).toBeCloseTo(0.9, 2);
    expect(part("Légendaire")).toBeCloseTo(0.1, 2);
  });

  it("simulation : en ouvrant des boosters à la suite, un god pack sort dès 20 boosters sans Alternative", () => {
    const aleatoire = aleatoireAvecGraine(7);
    let etat = { sansAlternative: [] as number[], godPackDemande: false };
    let serie = 0;
    let godPacks = 0;
    for (let i = 0; i < 60000; i++) {
      const t = DEBUT + i * 60 * 1000;
      const estGodPack = prochainEstGodPack(etat, t, boosters);
      expect(estGodPack).toBe(serie >= 20);
      const pack = estGodPack
        ? tirerGodPack(cartes, boosters, aleatoire)
        : tirerBooster(cartes, boosters, aleatoire);
      if (estGodPack) godPacks++;
      serie = contientAlternativeOuPlus(pack, boosters) ? 0 : serie + 1;
      etat = {
        ...etat,
        sansAlternative: noterPourGodPack(
          etat.sansAlternative,
          pack,
          t,
          boosters,
        ),
      };
    }
    expect(godPacks).toBeGreaterThan(0);
  });

  it("relit les anciennes sauvegardes sans série ni demande", () => {
    expect(
      lireBoostersDuJour({ jour: "2026-11-27", ouverts: 1, bonus: 0 }),
    ).toEqual({
      ...AUCUN_BOOSTER_OUVERT,
      jour: "2026-11-27",
      ouverts: 1,
    });
  });
});
