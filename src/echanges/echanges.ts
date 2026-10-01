// Échanges de cartes entre amis, en logique pure.
//
// Un échange passe par ces étapes (document echanges/{id} dans Firestore) :
// 1. `de` propose une de ses cartes (`donne`) contre une carte de son ami `a` (`demande`).
//    La carte proposée est mise de côté : elle quitte tout de suite la collection de `de`.
// 2. `a` accepte (il perd `demande` et reçoit `donne`) ou refuse. Tant que `a` n'a pas répondu,
//    `de` peut annuler : sa carte revient dans sa collection et l'échange disparaît.
// 3. L'appareil de `de` voit la réponse, termine l'échange (il reçoit `demande`, ou récupère
//    `donne` après un refus) et efface le document. Une transaction garantit qu'un seul
//    de ses appareils le fait.

import { ajouterCartes, Collection, nomDeRarete, retirerCarte } from '../collection/collection';

export type CarteEchangee = { idCarte: string; rarete: string };

export type StatutEchange = 'proposee' | 'acceptee' | 'refusee';

export type Echange = {
  id: string;
  de: string;
  a: string;
  donne: CarteEchangee;
  demande: CarteEchangee;
  statut: StatutEchange;
};

const STATUTS: StatutEchange[] = ['proposee', 'acceptee', 'refusee'];

function lireCarte(brut: unknown): CarteEchangee | null {
  if (typeof brut !== 'object' || brut === null) return null;
  const { idCarte, rarete } = brut as Record<string, unknown>;
  return typeof idCarte === 'string' && idCarte && typeof rarete === 'string' && rarete ? { idCarte, rarete: nomDeRarete(rarete) } : null;
}

// Relit un document d'échange ; null s'il est illisible.
export function lireEchange(id: string, brut: unknown): Echange | null {
  if (typeof brut !== 'object' || brut === null) return null;
  const b = brut as Record<string, unknown>;
  const donne = lireCarte(b.donne);
  const demande = lireCarte(b.demande);
  if (typeof b.de !== 'string' || typeof b.a !== 'string' || !donne || !demande) return null;
  if (!STATUTS.includes(b.statut as StatutEchange)) return null;
  return { id, de: b.de, a: b.a, donne, demande, statut: b.statut as StatutEchange };
}

export const memeCarte = (x: CarteEchangee, y: CarteEchangee) => x.idCarte === y.idCarte && x.rarete === y.rarete;

// Pourquoi une proposition n'est pas possible ; null si elle l'est.
export function raisonRefusProposition(
  collection: Collection,
  collectionAmi: Collection,
  donne: CarteEchangee,
  demande: CarteEchangee,
): string | null {
  if (memeCarte(donne, demande)) return 'Échanger une carte contre la même, ça ne change rien !';
  if ((collection[donne.idCarte]?.[donne.rarete] ?? 0) <= 0) return 'Tu n’as plus cette carte dans cette rareté.';
  if ((collectionAmi[demande.idCarte]?.[demande.rarete] ?? 0) <= 0) return 'Ton ami n’a plus cette carte dans cette rareté.';
  return null;
}

const obtenue = (c: CarteEchangee) => ({ carte: { id: c.idCarte }, rarete: c.rarete });

// Proposer : la carte donnée est mise de côté. null si le joueur ne l'a pas.
export function mettreDeCote(collection: Collection, donne: CarteEchangee): Collection | null {
  return retirerCarte(collection, donne.idCarte, donne.rarete);
}

// Accepter (côté `a`) : il donne la carte demandée et reçoit la carte proposée.
// null s'il n'a plus la carte demandée.
export function accepterDansCollection(collection: Collection, echange: Echange): Collection | null {
  const sansDemande = retirerCarte(collection, echange.demande.idCarte, echange.demande.rarete);
  return sansDemande && ajouterCartes(sansDemande, [obtenue(echange.donne)]);
}

// Terminer (côté `de`) : il reçoit la carte demandée si l'échange est accepté,
// sinon (refus ou annulation) sa carte mise de côté lui revient.
export function terminerDansCollection(collection: Collection, echange: Echange): Collection {
  return ajouterCartes(collection, [obtenue(echange.statut === 'acceptee' ? echange.demande : echange.donne)]);
}

// Échanges du joueur, rangés selon ce qu'il peut en faire.
export function rangerEchanges(echanges: Echange[], moi: string) {
  return {
    // Propositions reçues, auxquelles il peut répondre.
    recus: echanges.filter((e) => e.a === moi && e.statut === 'proposee'),
    // Ses propositions sans réponse, qu'il peut annuler.
    envoyes: echanges.filter((e) => e.de === moi && e.statut === 'proposee'),
    // Ses propositions auxquelles l'ami a répondu : son appareil les termine tout seul.
    aTerminer: echanges.filter((e) => e.de === moi && e.statut !== 'proposee'),
  };
}
