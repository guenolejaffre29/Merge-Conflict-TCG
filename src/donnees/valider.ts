// Validation des fichiers de data/ : chaque erreur est décrite en français, avec le fichier,
// la carte et le champ concernés, pour que les données puissent être corrigées sans lire le code.

import { estRetiree } from './cartesRetirees';
import { estPermanent, type RegleEffet, validerRegle } from './effets';
import {
  Boosters,
  CATEGORIES_SORT,
  Personnage,
  PREMIERS_JOUEURS,
  Rarete,
  Regles,
  Resultat,
  Sort,
  TYPES_SORT,
} from './types';

const FORMAT_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

type Objet = Record<string, unknown>;

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function decrire(valeur: unknown): string {
  return valeur === undefined ? 'champ absent' : `reçu : ${JSON.stringify(valeur)}`;
}

function estEntier(valeur: unknown, minimum: number): valeur is number {
  return typeof valeur === 'number' && Number.isInteger(valeur) && valeur >= minimum;
}

function estTexte(valeur: unknown): valeur is string {
  return typeof valeur === 'string' && valeur.trim() !== '';
}

// Accumule les erreurs d'un objet sous un même préfixe (fichier et carte).
class Controle {
  constructor(
    private readonly prefixe: string,
    private readonly objet: Objet,
    private readonly erreurs: string[],
  ) {}

  erreur(champ: string, attendu: string) {
    this.erreurs.push(`${this.prefixe} : "${champ}" ${attendu} (${decrire(this.objet[champ])}).`);
  }

  texte(champ: string, nullAccepte = false) {
    const valeur = this.objet[champ];
    if (nullAccepte && valeur === null) return;
    if (!estTexte(valeur)) {
      this.erreur(champ, `doit être un texte non vide${nullAccepte ? ', ou null tant qu’il n’est pas écrit' : ''}`);
    }
  }

  entier(champ: string, minimum: number, nullAccepte = false) {
    const valeur = this.objet[champ];
    if (nullAccepte && valeur === null) return;
    if (!estEntier(valeur, minimum)) {
      const suite = nullAccepte ? ', ou null tant que la valeur n’est pas décidée' : '';
      this.erreur(champ, `doit être un nombre entier d'au moins ${minimum}${suite}`);
    }
  }

  parmi(champ: string, valeurs: readonly unknown[], nullAccepte = false) {
    const valeur = this.objet[champ];
    if (nullAccepte && valeur === null) return;
    if (!valeurs.includes(valeur)) {
      const liste = valeurs.map((v) => JSON.stringify(v)).join(', ');
      this.erreur(champ, `doit valoir ${liste}${nullAccepte ? ' ou null' : ''}`);
    }
  }

  // Signale les champs mal orthographiés ou en trop.
  champsConnus(attendus: readonly string[]) {
    for (const champ of Object.keys(this.objet)) {
      if (!attendus.includes(champ)) {
        this.erreurs.push(
          `${this.prefixe} : champ "${champ}" inconnu (champs possibles : ${attendus.join(', ')}).`,
        );
      }
    }
  }
}

// Valide une liste de cartes : forme de la liste, identifiants uniques, puis chaque carte.
function validerListe<T>(
  donnees: unknown,
  fichier: string,
  validerCarte: (carte: Objet, controle: Controle, erreurs: string[]) => void,
  champs: readonly string[],
): Resultat<T[]> {
  if (!Array.isArray(donnees)) {
    return { ok: false, erreurs: [`${fichier} : le fichier doit contenir une liste de cartes entre [ et ].`] };
  }
  const erreurs: string[] = [];
  const ids = new Map<string, string>();
  donnees.forEach((carte, index) => {
    if (!estObjet(carte)) {
      erreurs.push(`${fichier}, carte n°${index + 1} : ce n'est pas une carte entre { et } (${decrire(carte)}).`);
      return;
    }
    const nom = estTexte(carte.nom) ? `"${carte.nom}"` : `n°${index + 1}`;
    const controle = new Controle(`${fichier}, carte ${nom}`, carte, erreurs);
    if (typeof carte.id !== 'string' || !FORMAT_ID.test(carte.id)) {
      controle.erreur('id', 'doit être en minuscules, sans accents ni espaces, avec des tirets (par exemple "general-kamp")');
    } else if (estRetiree(carte.id)) {
      controle.erreur('id', `"${carte.id}" est une carte retirée du jeu (src/donnees/cartesRetirees.ts) : choisis un autre identifiant, ou enlève-la de cette liste pour la remettre`);
    } else if (ids.has(carte.id)) {
      erreurs.push(`${fichier}, carte ${nom} : l'identifiant "${carte.id}" est déjà utilisé par la carte ${ids.get(carte.id)}.`);
    } else {
      ids.set(carte.id, nom);
    }
    controle.texte('nom');
    validerCarte(carte, controle, erreurs);
    controle.champsConnus(champs);
  });
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, valeur: donnees as T[] };
}

const CHAMPS_PERSONNAGE = ['id', 'nom', 'vie', 'attaque', 'effet', 'raretes', 'description', 'matiere'] as const;

// Une liste de raretés : non vide, des textes, sans doublon.
function estListeDeRaretes(valeur: unknown): valeur is string[] {
  return Array.isArray(valeur) && valeur.length > 0 && valeur.every(estTexte) && new Set(valeur).size === valeur.length;
}
const CHAMPS_EFFET = ['nom', 'texte', 'regle'] as const;

export function validerPersonnages(
  donnees: unknown,
  fichier = 'data/cartes/personnages.json',
): Resultat<Personnage[]> {
  return validerListe<Personnage>(
    donnees,
    fichier,
    (carte, controle, erreurs) => {
      controle.entier('vie', 1, true);
      controle.entier('attaque', 0, true);
      if (!estListeDeRaretes(carte.raretes)) {
        controle.erreur('raretes', 'doit être une liste non vide de raretés, par exemple ["Commune", "Holographique", "Full Art"]');
      }
      controle.texte('description', true);
      if (carte.matiere !== undefined) controle.texte('matiere');
      const effet = carte.effet;
      if (effet === null) return;
      if (!estObjet(effet)) {
        controle.erreur('effet', 'doit être null ou { "nom": "...", "texte": "..." }');
        return;
      }
      const nom = estTexte(carte.nom) ? `"${carte.nom}"` : 'sans nom';
      const controleEffet = new Controle(`${fichier}, carte ${nom}, effet`, effet, erreurs);
      controleEffet.texte('nom');
      controleEffet.texte('texte', true);
      controleEffet.champsConnus(CHAMPS_EFFET);
      if (effet.regle !== undefined) validerRegle(effet.regle, `${fichier}, carte ${nom}, effet`, erreurs);
    },
    CHAMPS_PERSONNAGE,
  );
}

const CHAMPS_SORT = ['id', 'nom', 'categorie', 'effet', 'type', 'regle'] as const;

export function validerSorts(donnees: unknown, fichier = 'data/cartes/sorts.json'): Resultat<Sort[]> {
  return validerListe<Sort>(
    donnees,
    fichier,
    (carte, controle, erreurs) => {
      controle.parmi('categorie', CATEGORIES_SORT);
      controle.texte('effet', true);
      controle.parmi('type', TYPES_SORT, true);
      if (carte.regle !== undefined) {
        const nom = estTexte(carte.nom) ? `"${carte.nom}"` : 'sans nom';
        const avant = erreurs.length;
        validerRegle(carte.regle, `${fichier}, carte ${nom}`, erreurs);
        if (erreurs.length === avant && estPermanent(carte.regle as RegleEffet)) {
          erreurs.push(`${fichier}, carte ${nom} : un sort ne peut pas avoir d'effet permanent ("${(carte.regle as RegleEffet).type}").`);
        }
      }
    },
    CHAMPS_SORT,
  );
}

const CHAMPS_REGLES = [
  'moyenne_depart',
  'places_salle_de_classe',
  'places_salle_des_profs',
  'actions_par_tour',
  'main_depart',
  'pioche_debut_tour',
  'taille_deck',
  'exemplaires_max_par_carte',
  'premier_joueur',
  'partie_essai',
  'partiels',
  'second_joueur',
  'cout_licenciement',
  'calendrier',
  'cafe',
  'heures_sup',
  'tours_sans_attaque',
  'matieres',
] as const;

const CHAMPS_EVENEMENT = ['id', 'nom', 'texte', 'regle'] as const;
const CHAMPS_REGLE_EVENEMENT = [
  'attaque_bonus',
  'attaques_interdites',
  'soin',
  'actions',
  'sorts_interdits',
  'mains_visibles',
  'pioche_moyenne_basse',
] as const;

// Réglages facultatifs de data/regles.json (partiels, calendrier, café, heures sup, matières).
function validerReglesFacultatives(donnees: Objet, fichier: string, erreurs: string[]) {
  const sousObjet = (champ: string, champs: readonly string[], verifier: (c: Controle, o: Objet) => void) => {
    const valeur = donnees[champ];
    if (valeur === undefined) return;
    if (!estObjet(valeur)) {
      erreurs.push(`${fichier} : "${champ}" doit être un objet entre { et } (${decrire(valeur)}).`);
      return;
    }
    const c = new Controle(`${fichier}, "${champ}"`, valeur, erreurs);
    verifier(c, valeur);
    c.champsConnus(champs);
  };
  sousObjet('partiels', ['semaines', 'mort_subite', 'perte_par_tour'], (c, o) => {
    c.entier('semaines', 1);
    if (o.mort_subite !== undefined && typeof o.mort_subite !== 'boolean') c.erreur('mort_subite', 'doit être true ou false');
    if (o.perte_par_tour !== undefined) {
      c.entier('perte_par_tour', 0);
      if (o.mort_subite !== true) c.erreur('perte_par_tour', 'ne sert qu’avec "mort_subite": true');
    }
  });
  sousObjet('second_joueur', ['actions'], (c) => c.entier('actions', 0));
  sousObjet('cafe', ['max', 'tous_les'], (c) => {
    c.entier('max', 1);
    c.entier('tous_les', 1);
  });
  sousObjet('matieres', ['liste', 'bonus_attaque', 'ue_validee'], (c, o) => {
    c.entier('bonus_attaque', 0);
    c.entier('ue_validee', 0);
    if (!Array.isArray(o.liste) || o.liste.length === 0 || !o.liste.every(estTexte) || new Set(o.liste).size !== o.liste.length) {
      c.erreur('liste', 'doit être une liste de matières sans doublon, par exemple ["Dev", "Réseau"]');
    }
  });
  sousObjet('calendrier', ['tous_les', 'evenements'], (c, o) => {
    c.entier('tous_les', 1);
    if (!Array.isArray(o.evenements) || o.evenements.length === 0) {
      c.erreur('evenements', 'doit être une liste non vide d’événements');
      return;
    }
    const ids = new Set<string>();
    o.evenements.forEach((ev, index) => {
      const prefixe = `${fichier}, événement ${estObjet(ev) && estTexte(ev.nom) ? `"${ev.nom}"` : `n°${index + 1}`}`;
      if (!estObjet(ev)) {
        erreurs.push(`${prefixe} : ce n'est pas un objet entre { et } (${decrire(ev)}).`);
        return;
      }
      const ce = new Controle(prefixe, ev, erreurs);
      if (typeof ev.id !== 'string' || !FORMAT_ID.test(ev.id)) ce.erreur('id', 'doit être en minuscules, avec des tirets');
      else if (ids.has(ev.id)) erreurs.push(`${prefixe} : l'identifiant "${ev.id}" est déjà utilisé.`);
      else ids.add(ev.id);
      ce.texte('nom');
      ce.texte('texte');
      ce.champsConnus(CHAMPS_EVENEMENT);
      if (!estObjet(ev.regle)) {
        ce.erreur('regle', 'doit être un objet entre { et }');
        return;
      }
      const cr = new Controle(`${prefixe}, "regle"`, ev.regle, erreurs);
      for (const champ of ['attaques_interdites', 'sorts_interdits', 'mains_visibles']) {
        if (ev.regle[champ] !== undefined && typeof ev.regle[champ] !== 'boolean') cr.erreur(champ, 'doit être true ou false');
      }
      for (const champ of ['attaque_bonus', 'soin', 'pioche_moyenne_basse']) {
        if (ev.regle[champ] !== undefined) cr.entier(champ, 0);
      }
      if (ev.regle.actions !== undefined && !Number.isInteger(ev.regle.actions)) cr.erreur('actions', 'doit être un nombre entier');
      cr.champsConnus(CHAMPS_REGLE_EVENEMENT);
    });
  });
  if (donnees.cout_licenciement !== undefined && !estEntier(donnees.cout_licenciement, 0)) {
    erreurs.push(
      `${fichier} : "cout_licenciement" doit être un nombre entier positif ou nul (${decrire(donnees.cout_licenciement)}).`,
    );
  }
  if (donnees.heures_sup !== undefined && !estEntier(donnees.heures_sup, 0)) {
    erreurs.push(`${fichier} : "heures_sup" doit être un nombre entier positif ou nul (${decrire(donnees.heures_sup)}).`);
  }
  const sansAttaque = donnees.tours_sans_attaque;
  if (sansAttaque !== undefined && !(Array.isArray(sansAttaque) && sansAttaque.every((t) => estEntier(t, 1)))) {
    erreurs.push(`${fichier} : "tours_sans_attaque" doit être une liste de numéros de tour, par exemple [1] (${decrire(sansAttaque)}).`);
  }
}

export function validerRegles(donnees: unknown, fichier = 'data/regles.json'): Resultat<Regles> {
  if (!estObjet(donnees)) {
    return { ok: false, erreurs: [`${fichier} : le fichier doit contenir un objet entre { et }.`] };
  }
  const erreurs: string[] = [];
  const controle = new Controle(fichier, donnees, erreurs);
  controle.entier('moyenne_depart', 1);
  controle.entier('places_salle_de_classe', 1);
  controle.entier('places_salle_des_profs', 1);
  controle.entier('actions_par_tour', 1);
  controle.entier('main_depart', 0);
  controle.entier('pioche_debut_tour', 0);
  controle.entier('taille_deck', 1);
  controle.entier('exemplaires_max_par_carte', 1);
  controle.parmi('premier_joueur', PREMIERS_JOUEURS);
  controle.champsConnus(CHAMPS_REGLES);
  validerReglesFacultatives(donnees, fichier, erreurs);
  const essai = donnees.partie_essai;
  if (!estObjet(essai)) {
    controle.erreur('partie_essai', 'doit être un objet { "vie": ..., "attaque": ... }');
  } else {
    const controleEssai = new Controle(`${fichier}, "partie_essai"`, essai, erreurs);
    controleEssai.entier('vie', 1);
    controleEssai.entier('attaque', 0);
    controleEssai.champsConnus(['vie', 'attaque']);
  }
  if (
    erreurs.length === 0 &&
    (donnees.main_depart as number) > (donnees.taille_deck as number)
  ) {
    erreurs.push(`${fichier} : "main_depart" ne peut pas dépasser "taille_deck".`);
  }
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, valeur: donnees as Regles };
}

const CHAMPS_BOOSTERS = ['cartes_par_booster', 'boosters_gratuits_par_jour', 'prix_booster_en_pieces', 'garantie', 'god_pack', 'raretes', 'raretes_des_sorts'] as const;
const CHAMPS_RARETE = ['nom', 'chance', 'chance_derniere_carte'] as const;

export function validerBoosters(donnees: unknown, fichier = 'data/boosters.json'): Resultat<Boosters> {
  if (!estObjet(donnees)) {
    return { ok: false, erreurs: [`${fichier} : le fichier doit contenir un objet entre { et }.`] };
  }
  const erreurs: string[] = [];
  const controle = new Controle(fichier, donnees, erreurs);
  controle.entier('cartes_par_booster', 1);
  controle.entier('boosters_gratuits_par_jour', 0);
  controle.entier('prix_booster_en_pieces', 1);
  controle.champsConnus(CHAMPS_BOOSTERS);
  if (!Array.isArray(donnees.raretes) || donnees.raretes.length === 0) {
    controle.erreur('raretes', 'doit être une liste non vide de raretés');
    return { ok: false, erreurs };
  }
  const raretes = donnees.raretes as unknown[];
  raretes.forEach((rarete, index) => {
    if (!estObjet(rarete)) {
      erreurs.push(`${fichier}, rareté n°${index + 1} : ce n'est pas une rareté entre { et } (${decrire(rarete)}).`);
      return;
    }
    const nom = estTexte(rarete.nom) ? `"${rarete.nom}"` : `n°${index + 1}`;
    const controleRarete = new Controle(`${fichier}, rareté ${nom}`, rarete, erreurs);
    controleRarete.texte('nom');
    for (const champ of ['chance', 'chance_derniere_carte']) {
      const valeur = rarete[champ];
      if (typeof valeur !== 'number' || valeur < 0) controleRarete.erreur(champ, 'doit être un nombre positif ou nul');
    }
    controleRarete.champsConnus(CHAMPS_RARETE);
  });
  if (erreurs.length === 0) {
    for (const champ of ['chance', 'chance_derniere_carte'] as const) {
      const total = (raretes as Rarete[]).reduce((somme, rarete) => somme + rarete[champ], 0);
      if (Math.abs(total - 100) > 0.001) {
        erreurs.push(`${fichier} : les "${champ}" des raretés doivent totaliser 100 (total actuel : ${total}).`);
      }
    }
  }
  if (donnees.garantie !== undefined) validerGarantie(fichier, donnees.garantie, raretes, erreurs);
  if (donnees.god_pack !== undefined) validerGodPack(fichier, donnees.god_pack, raretes, erreurs);
  if (donnees.raretes_des_sorts !== undefined) {
    const noms = raretes.map((r) => (estObjet(r) ? r.nom : null));
    const sorts = donnees.raretes_des_sorts;
    if (!estListeDeRaretes(sorts) || sorts.some((r) => !noms.includes(r))) {
      controle.erreur('raretes_des_sorts', `doit être une liste de raretés de "raretes" (${noms.filter(estTexte).join(', ')})`);
    }
  }
  return erreurs.length > 0 ? { ok: false, erreurs } : { ok: true, valeur: donnees as Boosters };
}

function validerGodPack(fichier: string, godPack: unknown, raretes: unknown[], erreurs: string[]) {
  if (!estObjet(godPack)) {
    erreurs.push(
      `${fichier} : "god_pack" doit être un objet { "chance", "raretes" } (${decrire(godPack)}).`,
    );
    return;
  }
  const controle = new Controle(`${fichier}, "god_pack"`, godPack, erreurs);
  if (typeof godPack.chance !== 'number' || godPack.chance < 0 || godPack.chance > 100) {
    controle.erreur('chance', 'doit être un nombre entre 0 et 100');
  }
  controle.champsConnus(['chance', 'raretes']);
  const noms = raretes.map((r) => (estObjet(r) ? r.nom : null));
  const liste = noms.filter(estTexte).join(', ');
  const tirable = (r: unknown) =>
    estObjet(r) &&
    noms.includes(r.nom) &&
    typeof r.chance === 'number' &&
    r.chance >= 0 &&
    Object.keys(r).every((champ) => champ === 'nom' || champ === 'chance');
  if (!Array.isArray(godPack.raretes) || godPack.raretes.length === 0 || !godPack.raretes.every(tirable)) {
    controle.erreur('raretes', `doit être une liste de { "nom", "chance" } avec des raretés de la liste (${liste})`);
    return;
  }
  const total = (godPack.raretes as { chance: number }[]).reduce((somme, r) => somme + r.chance, 0);
  if (Math.abs(total - 100) > 0.001) {
    controle.erreur('raretes', `doit avoir des chances qui totalisent 100 (total actuel : ${total})`);
  }
}

function validerGarantie(fichier: string, garantie: unknown, raretes: unknown[], erreurs: string[]) {
  if (!estObjet(garantie)) {
    erreurs.push(`${fichier} : "garantie" doit être un objet { "rarete_min", "tous_les" } (${decrire(garantie)}).`);
    return;
  }
  const controle = new Controle(`${fichier}, "garantie"`, garantie, erreurs);
  controle.entier('tous_les', 1);
  controle.champsConnus(['rarete_min', 'tous_les']);
  const noms = raretes.map((r) => (estObjet(r) ? r.nom : null));
  const indice = noms.indexOf(garantie.rarete_min);
  if (indice < 0) {
    controle.erreur('rarete_min', `doit être le nom d'une rareté de la liste (${noms.filter(estTexte).join(', ')})`);
  } else if (
    (raretes.slice(indice) as Rarete[]).every((r) => !(r.chance_derniere_carte > 0) && !(r.chance > 0))
  ) {
    controle.erreur('rarete_min', 'doit avoir une chance non nulle (elle ou une rareté plus rare)');
  }
}
