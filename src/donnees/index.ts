// Point d'entrée des données du jeu : tout le code lit les cartes et les règles ici,
// jamais en dur. Les fichiers de data/ sont validés au chargement.

import boostersJson from '../../data/boosters.json';
import defiJson from '../../data/defi.json';
import personnagesJson from '../../data/cartes/personnages.json';
import sortsJson from '../../data/cartes/sorts.json';
import quetesJson from '../../data/quetes.json';
import reglesJson from '../../data/regles.json';
import succesJson from '../../data/succes.json';
import tutorielJson from '../../data/tutoriel.json';
import { DEFI_PAR_DEFAUT, validerDefi } from './defi';
import { estRetiree } from './cartesRetirees';
import { validerQuetes } from './quetes';
import { validerSucces } from './succes';
import { TUTORIEL_VIDE, validerTutoriel } from './tutoriel';
import { Donnees, Personnage, Rarete, Resultat } from './types';
import { validerBoosters, validerPersonnages, validerRegles, validerSorts } from './valider';

export * from './defi';
export * from './effets';
export * from './quetes';
export * from './succes';
export * from './tutoriel';
export * from './types';

type Sources = {
  personnages: unknown;
  sorts: unknown;
  regles: unknown;
  boosters: unknown;
  // Optionnel pour garder les appels existants : sans quêtes, la liste est vide.
  quetes?: unknown;
  defi?: unknown;
  succes?: unknown;
  tutoriel?: unknown;
};

const SOURCES: Sources = {
  personnages: personnagesJson,
  sorts: sortsJson,
  regles: reglesJson,
  boosters: boostersJson,
  quetes: quetesJson,
  defi: defiJson,
  succes: succesJson,
  tutoriel: tutorielJson,
};

export function validerDonnees(sources: Sources): Resultat<Donnees> {
  const personnages = validerPersonnages(sources.personnages);
  const sorts = validerSorts(sources.sorts);
  const regles = validerRegles(sources.regles);
  const boosters = validerBoosters(sources.boosters);
  const quetes = validerQuetes(sources.quetes ?? []);
  const defi = validerDefi(sources.defi ?? DEFI_PAR_DEFAUT);
  const succes = validerSucces(sources.succes ?? []);
  const resultats = [personnages, sorts, regles, boosters, quetes, defi, succes];
  if (!personnages.ok || !sorts.ok || !regles.ok || !boosters.ok || !quetes.ok || !defi.ok || !succes.ok) {
    const erreurs = resultats.flatMap((r) => (r.ok ? [] : r.erreurs));
    return { ok: false, erreurs };
  }
  // Les raretés d'une carte doivent exister dans data/boosters.json.
  const nomsRaretes = boosters.valeur.raretes.map((r) => r.nom);
  const inconnues = personnages.valeur.flatMap((p) =>
    p.raretes
      .filter((r) => !nomsRaretes.includes(r))
      .map(
        (r) =>
          `data/cartes/personnages.json, carte "${p.nom}" : la rareté "${r}" n'existe pas dans data/boosters.json (raretés possibles : ${nomsRaretes.join(', ')}).`,
      ),
  );
  if (inconnues.length > 0) return { ok: false, erreurs: inconnues };
  // Les raretés des objectifs de quête aussi.
  const raretesDesQuetes = quetes.valeur.flatMap((q) =>
    [q.objectif.rarete, q.objectif.rarete_min]
      .filter((r): r is string => r !== undefined && !nomsRaretes.includes(r))
      .map(
        (r) =>
          `data/quetes.json, quête "${q.nom}" : la rareté "${r}" n'existe pas dans data/boosters.json (raretés possibles : ${nomsRaretes.join(', ')}).`,
      ),
  );
  if (raretesDesQuetes.length > 0) return { ok: false, erreurs: raretesDesQuetes };
  const raretesDesSucces = succes.valeur.flatMap((s) =>
    [s.condition.rarete, s.condition.rarete_min]
      .filter((r): r is string => r !== undefined && !nomsRaretes.includes(r))
      .map(
        (r) =>
          `data/succes.json, succès "${s.nom}" : la rareté "${r}" n'existe pas dans data/boosters.json (raretés possibles : ${nomsRaretes.join(', ')}).`,
      ),
  );
  if (raretesDesSucces.length > 0) return { ok: false, erreurs: raretesDesSucces };
  // La matière d'un prof doit être dans la liste de data/regles.json.
  const matieres = regles.valeur.matieres?.liste ?? [];
  const matieresInconnues = personnages.valeur
    .filter((p) => p.matiere !== undefined && !matieres.includes(p.matiere))
    .map(
      (p) =>
        `data/cartes/personnages.json, carte "${p.nom}" : la matière "${p.matiere}" n'existe pas dans "matieres" de data/regles.json (matières possibles : ${matieres.join(', ') || 'aucune'}).`,
    );
  if (matieresInconnues.length > 0) return { ok: false, erreurs: matieresInconnues };
  // Un deck mélange personnages et sorts : leurs identifiants ne doivent pas se croiser.
  const idsPersonnages = new Set(personnages.valeur.map((p) => p.id));
  const erreurs = sorts.valeur
    .filter((s) => idsPersonnages.has(s.id))
    .map(
      (s) => `data/cartes/sorts.json, carte "${s.nom}" : l'identifiant "${s.id}" est déjà utilisé par un personnage.`,
    );
  if (erreurs.length > 0) return { ok: false, erreurs };
  // Partie guidée : ses cartes doivent exister.
  const tutoriel =
    sources.tutoriel === undefined
      ? ({ ok: true, valeur: TUTORIEL_VIDE } as const)
      : validerTutoriel(sources.tutoriel, new Set([...idsPersonnages, ...sorts.valeur.map((s) => s.id)]));
  if (!tutoriel.ok) return tutoriel;
  return {
    ok: true,
    valeur: {
      personnages: personnages.valeur,
      sorts: sorts.valeur,
      regles: regles.valeur,
      boosters: boosters.valeur,
      quetes: quetes.valeur,
      defi: defi.valeur,
      succes: succes.valeur,
      tutoriel: tutoriel.valeur,
    },
  };
}

// Résultat de la validation des fichiers de data/, calculé une fois au démarrage.
export const chargement = validerDonnees(SOURCES);

// Données du jeu en cours : celles de data/, plus les cartes modifiées en ligne par les admins
// (voir utiliserModifs).
let actives: Donnees | null = chargement.ok ? chargement.valeur : null;

// Données validées. À n'utiliser qu'une fois l'appli démarrée : l'écran racine
// affiche les erreurs à la place de l'appli quand chargement.ok est faux.
export function donnees(): Donnees {
  if (!chargement.ok || actives === null) {
    throw new Error(`Données invalides :\n${chargement.ok ? '' : chargement.erreurs.join('\n')}`);
  }
  return actives;
}

// Données de data/ seules, sans les modifications en ligne.
export function donneesDuJeu(): Donnees {
  if (!chargement.ok) throw new Error('Données invalides.');
  return chargement.valeur;
}

// Carte ajoutée ou modifiée en ligne par un admin (éditeur de cartes) : elle remplace la carte
// de data/cartes/ qui a le même identifiant, ou s'ajoute à la fin de la liste.
export type GenreCarte = 'personnage' | 'sort';
// adminsSeulement : la carte (ou sa modification) n'existe que pour les admins (documents
// admins/{uid}) ; les autres joueurs ne la voient nulle part, ou gardent la version de data/.
export type ModifCarte = { id: string; genre: GenreCarte; carte: unknown; adminsSeulement?: boolean };

// Retrait d'une carte du jeu en cours : c'est ce que devient, pour un joueur qui n'est pas admin,
// une carte réservée aux admins qui existe aussi dans data/ (sinon il garderait la version de data/).
type Retrait = { id: string; genre: GenreCarte; retrait: true };
type ModifOuRetrait = ModifCarte | Retrait;

function sansCarte(liste: unknown, id: string): unknown[] {
  const cartes = Array.isArray(liste) ? liste : [];
  return cartes.filter((c) => !(typeof c === 'object' && c !== null && (c as { id?: unknown }).id === id));
}

export type BilanModifs = {
  donnees: Donnees;
  // Identifiants des modifications gardées, et de celles laissées de côté avec leurs erreurs.
  retenues: string[];
  rejetees: { id: string; erreurs: string[] }[];
};

function avecCarte(liste: unknown, modif: ModifCarte): unknown[] {
  const cartes = Array.isArray(liste) ? [...liste] : [];
  const indice = cartes.findIndex(
    (c) => typeof c === 'object' && c !== null && (c as { id?: unknown }).id === modif.id,
  );
  if (indice >= 0) cartes[indice] = modif.carte;
  else cartes.push(modif.carte);
  return cartes;
}

// Applique les modifications une à une par-dessus data/ : une modification qui rendrait les
// données invalides (validées comme les fichiers de data/) est laissée de côté.
// null si les fichiers de data/ sont eux-mêmes invalides.
export function avecModifs(modifs: ModifOuRetrait[]): BilanModifs | null {
  if (!chargement.ok) return null;
  let sources = SOURCES;
  let resultat: Donnees = chargement.valeur;
  const retenues: string[] = [];
  const rejetees: BilanModifs['rejetees'] = [];
  for (const modif of modifs) {
    if ('retrait' in modif) {
      const essai: Sources =
        modif.genre === 'personnage'
          ? { ...sources, personnages: sansCarte(sources.personnages, modif.id) }
          : { ...sources, sorts: sansCarte(sources.sorts, modif.id) };
      // Une carte de la partie guidée retirée : la partie guidée n'est plus proposée à ce joueur
      // (la carte reste cachée, c'est ce qui compte).
      let valide = validerDonnees(essai);
      if (!valide.ok && essai.tutoriel !== undefined) {
        const sansTutoriel = { ...essai, tutoriel: undefined };
        const second = validerDonnees(sansTutoriel);
        if (second.ok) {
          valide = second;
          essai.tutoriel = undefined;
        }
      }
      if (valide.ok) {
        sources = essai;
        resultat = valide.valeur;
        retenues.push(modif.id);
      } else {
        rejetees.push({ id: modif.id, erreurs: valide.erreurs });
      }
      continue;
    }
    const carte = modif.carte as { id?: unknown } | null;
    if (typeof carte !== 'object' || carte === null || carte.id !== modif.id) {
      rejetees.push({ id: modif.id, erreurs: [`La carte "${modif.id}" n'a pas le bon identifiant.`] });
      continue;
    }
    if (estRetiree(modif.id)) {
      rejetees.push({ id: modif.id, erreurs: [`La carte "${modif.id}" a été retirée du jeu.`] });
      continue;
    }
    const essai: Sources =
      modif.genre === 'personnage'
        ? { ...sources, personnages: avecCarte(sources.personnages, avecRaretesRenommees(modif)) }
        : { ...sources, sorts: avecCarte(sources.sorts, modif) };
    const valide = validerDonnees(essai);
    if (valide.ok) {
      sources = essai;
      resultat = valide.valeur;
      retenues.push(modif.id);
    } else {
      rejetees.push({ id: modif.id, erreurs: valide.erreurs });
    }
  }
  return { donnees: resultat, retenues, rejetees };
}

// Une carte modifiée en ligne avant le renommage de la rareté Légendaire (Créateur depuis le
// 2026-12-02) est relue avec le nouveau nom.
function avecRaretesRenommees(modif: ModifCarte): ModifCarte {
  const carte = modif.carte as { raretes?: unknown };
  if (!Array.isArray(carte.raretes)) return modif;
  const raretes = carte.raretes.map((r) => (r === 'Légendaire' || r === 'Secrète +' ? 'Créateur' : r));
  return { ...modif, carte: { ...(modif.carte as object), raretes } };
}

// Cartes réservées aux admins que le jeu en cours utilise (vide pour les autres joueurs).
let reservees: ReadonlySet<string> = new Set();

// Modifications que voit un joueur. S'il n'est pas admin, une carte réservée aux admins est
// retirée du jeu : qu'elle soit nouvelle ou qu'elle existe dans data/, il ne la voit nulle part
// (GornSoup, 2026-12-14 : Le Sommer, de data/, s'affichait encore chez les joueurs).
export function modifsVisibles(modifs: ModifCarte[], admin: boolean): ModifOuRetrait[] {
  if (admin) return modifs;
  return modifs.map((m) => (m.adminsSeulement ? { id: m.id, genre: m.genre, retrait: true as const } : m));
}

// Le jeu prend les cartes modifiées en ligne. Appelé au lancement, avant d'afficher les onglets :
// les écrans lisent donnees() sans s'attendre à ce qu'elles changent pendant qu'ils sont affichés.
// Pour un joueur qui n'est pas admin, les cartes réservées aux admins n'existent pas : ni
// collection, ni boosters, ni compteurs, ni decks. Ses exemplaires restent dans sa sauvegarde.
export function utiliserModifs(modifs: ModifCarte[], admin = false): BilanModifs | null {
  const visibles = modifsVisibles(modifs, admin);
  const bilan = avecModifs(visibles);
  if (bilan) {
    actives = bilan.donnees;
    reservees = new Set(
      visibles
        .filter((m) => !('retrait' in m) && m.adminsSeulement && bilan.retenues.includes(m.id))
        .map((m) => m.id),
    );
  }
  return bilan;
}

// La carte (ou sa version en jeu) n'est visible que des admins : repère « Admin » sur la carte.
export function estReserveeAuxAdmins(idCarte: string): boolean {
  return reservees.has(idCarte);
}

// Cartes comptées dans les totaux (Collection, accueil, Compte, succès, profil public) et dans la
// numérotation : toutes sauf celles réservées aux admins (GornSoup, 2026-12-04), qui ne changent
// donc les chiffres de personne, admins compris.
export function idsDesCartesComptees(d: Donnees = donnees()): string[] {
  return [...d.personnages, ...d.sorts].map((c) => c.id).filter((id) => !reservees.has(id));
}

// Raretés des cartes secrètes : une carte qui n'existe que dans celles-ci est une carte secrète.
export const RARETES_SECRETES = ['Secrète', 'Créateur'];

// Raretés gardées secrètes à l'écran (tableau des chances) : leurs chances sont comptées
// avec la rareté juste avant elles dans data/boosters.json.
export const RARETES_CACHEES = ['Créateur'];

// Chances affichées dans l'onglet Boosters, sans les raretés cachées.
export function chancesAffichees(raretes: Rarete[]): Rarete[] {
  const affichees: Rarete[] = [];
  for (const r of raretes) {
    const precedente = affichees[affichees.length - 1];
    if (RARETES_CACHEES.includes(r.nom) && precedente) {
      affichees[affichees.length - 1] = {
        ...precedente,
        chance: Math.round((precedente.chance + r.chance) * 1000) / 1000,
        chance_derniere_carte: Math.round((precedente.chance_derniere_carte + r.chance_derniere_carte) * 1000) / 1000,
      };
    } else {
      affichees.push(r);
    }
  }
  return affichees;
}

export function estSecrete(carte: { raretes: string[] }): boolean {
  return carte.raretes.every((r) => RARETES_SECRETES.includes(r));
}

// Raretés dans lesquelles existe une carte (personnage ou sort), dans l'ordre de data/boosters.json.
export function raretesDeCarte(idCarte: string, d: Donnees = donnees()): string[] {
  const { personnages, boosters } = d;
  const toutes = boosters.raretes.map((r) => r.nom);
  const personnage = personnages.find((p) => p.id === idCarte);
  const siennes = personnage ? personnage.raretes : (boosters.raretes_des_sorts ?? toutes);
  return toutes.filter((r) => siennes.includes(r));
}

// Une carte personnage ne peut être jouée que si sa vie et son attaque sont décidées.
export function estJouable(personnage: Personnage): personnage is Personnage & { vie: number; attaque: number } {
  return personnage.vie !== null && personnage.attaque !== null;
}
