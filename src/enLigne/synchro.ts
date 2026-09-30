// Règles de synchronisation d'une sauvegarde (collection, decks…) avec sa copie en ligne,
// en logique pure : le document en ligne contient la sauvegarde en texte JSON.
//
// - À la connexion, la copie en ligne est lue. S'il n'y en a pas encore (première connexion
//   de ce compte), la sauvegarde de l'appareil est envoyée en ligne : c'est la reprise.
//   Sinon, la copie en ligne remplace celle de l'appareil.
// - Ensuite, chaque changement sur l'appareil est envoyé en ligne, et chaque changement
//   en ligne (depuis un autre appareil) remplace celui de l'appareil.

export type Consigne = { remplacer?: string; ecrire?: string };

export class Synchro {
  // Dernière version connue des deux côtés ; rien n'est envoyé ni remplacé si elle ne change pas.
  private derniere: string | null = null;
  private prete = false;

  constructor(private local: string) {}

  // La copie en ligne a été lue (null : elle n'existe pas).
  recu(enLigne: string | null): Consigne {
    if (!this.prete) {
      this.prete = true;
      if (enLigne === null) {
        this.derniere = this.local;
        return { ecrire: this.local };
      }
      this.derniere = enLigne;
      return enLigne === this.local ? {} : { remplacer: enLigne };
    }
    if (enLigne === null || enLigne === this.derniere) return {};
    this.derniere = enLigne;
    return { remplacer: enLigne };
  }

  // La sauvegarde de l'appareil a changé. Rien n'est envoyé avant la première lecture en ligne,
  // pour ne pas écraser la copie en ligne avec celle de l'appareil.
  change(local: string): Consigne {
    this.local = local;
    if (!this.prete || local === this.derniere) return {};
    this.derniere = local;
    return { ecrire: local };
  }
}
