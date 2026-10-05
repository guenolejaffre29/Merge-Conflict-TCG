// Jeu en ligne sur invitation (choix de Mity, 2026-10-05), en logique pure : l'adresse Gmail d'un
// invité, telle qu'elle est rangée dans invites/{adresse}. Les règles de firestore.rules
// reprennent la même forme d'adresse (minuscules, sans espaces).

export type Invite = {
  adresse: string;
  // Date d'ajout en millisecondes (null pour un invité ajouté à la main dans la console).
  date: number | null;
};

// Même motif que dans firestore.rules (match /invites/{id}).
const MOTIF_ADRESSE = /^[a-z0-9._%+-]+@[a-z0-9.-]+[.][a-z]{2,}$/;

// Adresse telle qu'on la range : sans espaces autour, en minuscules (Google ne tient pas compte
// des majuscules, et les règles comparent l'adresse du compte en minuscules).
export function normaliserAdresse(texte: string): string {
  return texte.trim().toLowerCase();
}

// Raison pour laquelle on ne peut pas inviter cette adresse, ou null.
export function raisonRefusInvite(texte: string, deja: readonly Invite[]): string | null {
  const adresse = normaliserAdresse(texte);
  if (adresse.length === 0) return 'Écris l’adresse Gmail de la personne à inviter.';
  if (adresse.length > 200 || !MOTIF_ADRESSE.test(adresse)) return 'Cette adresse ne ressemble pas à une adresse mail.';
  if (deja.some((i) => i.adresse === adresse)) return 'Cette adresse est déjà invitée.';
  return null;
}

type Horodatage = { toMillis: () => number };
const estHorodatage = (valeur: unknown): valeur is Horodatage =>
  typeof valeur === 'object' && valeur !== null && typeof (valeur as Horodatage).toMillis === 'function';

// Invité relu en ligne : l'identifiant du document est l'adresse.
export function lireInvite(id: string, data: Record<string, unknown>): Invite {
  return { adresse: id, date: estHorodatage(data.ajoute) ? data.ajoute.toMillis() : null };
}

// Les plus récents en haut, ceux ajoutés dans la console (sans date) à la fin, par ordre alphabétique.
export function trierInvites(invites: readonly Invite[]): Invite[] {
  return [...invites].sort((a, b) => {
    if (a.date !== b.date) {
      if (a.date === null) return 1;
      if (b.date === null) return -1;
      return b.date - a.date;
    }
    return a.adresse.localeCompare(b.adresse);
  });
}
