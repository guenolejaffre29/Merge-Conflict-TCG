// Profil du joueur, en logique pure : pseudo, vitrine de cartes et statistiques
// tirées de la collection.

import { Collection, nomDeRarete } from '../collection/collection';

// Valeurs provisoires (voir docs/questions-ouvertes.md).
export const TAILLE_VITRINE = 6;
export const LONGUEUR_MAX_PSEUDO = 20;

// Une carte exposée : la version d'une carte dans une rareté donnée.
export type CarteExposee = { idCarte: string; rarete: string };

// Photo de profil : l'initiale du pseudo, la photo du compte Google, ou un prof de sa collection.
export type Avatar = { type: 'initiale' } | { type: 'google' } | { type: 'carte'; idCarte: string };

export type Profil = {
  pseudo: string;
  vitrine: CarteExposee[];
  avatar: Avatar;
};

export const PROFIL_VIDE: Profil = { pseudo: '', vitrine: [], avatar: { type: 'initiale' } };

export function choisirAvatar(profil: Profil, avatar: Avatar): Profil {
  return { ...profil, avatar };
}

// Avatar affiché : un prof qui n'est plus dans la collection redevient l'initiale.
export function avatarVisible(profil: Profil, collection: Collection): Avatar {
  const { avatar } = profil;
  if (avatar.type !== 'carte') return avatar;
  const possede = Object.values(collection[avatar.idCarte] ?? {}).some((n) => n > 0);
  return possede ? avatar : { type: 'initiale' };
}

export function lireAvatar(brut: unknown): Avatar {
  if (typeof brut !== 'object' || brut === null) return { type: 'initiale' };
  const { type, idCarte } = brut as Record<string, unknown>;
  if (type === 'google') return { type: 'google' };
  if (type === 'carte' && typeof idCarte === 'string') return { type: 'carte', idCarte };
  return { type: 'initiale' };
}

export function changerPseudo(profil: Profil, pseudo: string): Profil {
  return { ...profil, pseudo: pseudo.slice(0, LONGUEUR_MAX_PSEUDO) };
}

export function estExposee(profil: Profil, carte: CarteExposee): boolean {
  return profil.vitrine.some((c) => c.idCarte === carte.idCarte && c.rarete === carte.rarete);
}

// Ajoute la carte à la vitrine, ou l'en retire si elle y est déjà.
// Rien ne change si la vitrine est pleine.
export function basculerVitrine(profil: Profil, carte: CarteExposee): Profil {
  if (estExposee(profil, carte)) {
    return {
      ...profil,
      vitrine: profil.vitrine.filter((c) => c.idCarte !== carte.idCarte || c.rarete !== carte.rarete),
    };
  }
  if (profil.vitrine.length >= TAILLE_VITRINE) return profil;
  return {
    ...profil,
    vitrine: [...profil.vitrine, { idCarte: carte.idCarte, rarete: carte.rarete }],
  };
}

// Cartes de la vitrine encore présentes dans la collection.
export function vitrineVisible(profil: Profil, collection: Collection): CarteExposee[] {
  return profil.vitrine.filter((c) => (collection[c.idCarte]?.[c.rarete] ?? 0) > 0);
}

export type Statistiques = {
  cartesDifferentes: number;
  cartesExistantes: number;
  exemplaires: number;
  // De la plus rare à la plus commune, raretés possédées seulement.
  parRarete: { rarete: string; exemplaires: number }[];
};

export function statistiques(collection: Collection, raretes: string[], idsCartes: string[]): Statistiques {
  const ids = new Set(idsCartes);
  let cartesDifferentes = 0;
  let exemplaires = 0;
  const parRarete = new Map<string, number>();
  for (const [idCarte, versions] of Object.entries(collection)) {
    if (!ids.has(idCarte)) continue;
    let possedee = false;
    for (const [rarete, n] of Object.entries(versions)) {
      if (n <= 0) continue;
      possedee = true;
      exemplaires += n;
      parRarete.set(rarete, (parRarete.get(rarete) ?? 0) + n);
    }
    if (possedee) cartesDifferentes += 1;
  }
  return {
    cartesDifferentes,
    cartesExistantes: ids.size,
    exemplaires,
    parRarete: [...raretes]
      .reverse()
      .filter((rarete) => parRarete.has(rarete))
      .map((rarete) => ({ rarete, exemplaires: parRarete.get(rarete)! })),
  };
}

// Relit un profil sauvegardé ; ce qui n'a pas la bonne forme est ignoré.
export function lireProfil(brut: unknown): Profil {
  if (typeof brut !== 'object' || brut === null || Array.isArray(brut)) return PROFIL_VIDE;
  const { pseudo, vitrine, avatar } = brut as Record<string, unknown>;
  let profil = changerPseudo({ ...PROFIL_VIDE, avatar: lireAvatar(avatar) }, typeof pseudo === 'string' ? pseudo : '');
  if (Array.isArray(vitrine)) {
    for (const carte of vitrine) {
      if (typeof carte !== 'object' || carte === null) continue;
      const { idCarte, rarete: brute } = carte as Record<string, unknown>;
      if (typeof idCarte !== 'string' || typeof brute !== 'string') continue;
      const rarete = nomDeRarete(brute);
      if (!estExposee(profil, { idCarte, rarete })) profil = basculerVitrine(profil, { idCarte, rarete });
    }
  }
  return profil;
}
