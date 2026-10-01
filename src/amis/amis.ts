// Amis, en logique pure : code ami et profil public (ce que les amis voient de nous).

import { Collection, nomDeRarete } from '../collection/collection';
import { Avatar, avatarVisible, CarteExposee, lireAvatar, Profil, TAILLE_VITRINE, vitrineVisible } from '../profil/profil';

// Lettres et chiffres faciles à dicter : ni I, O, 0 ni 1.
const ALPHABET_CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const LONGUEUR_CODE = 6;

export function genererCode(aleatoire: () => number): string {
  return Array.from({ length: LONGUEUR_CODE }, () => ALPHABET_CODE[Math.floor(aleatoire() * ALPHABET_CODE.length)]).join('');
}

// Code tapé par le joueur, mis en forme ; null s'il ne peut pas être un code ami.
export function normaliserCode(saisie: string): string | null {
  const code = saisie.toUpperCase().replace(/[\s-]/g, '');
  if (code.length !== LONGUEUR_CODE) return null;
  return [...code].every((c) => ALPHABET_CODE.includes(c)) ? code : null;
}

// Ce que les autres joueurs voient de nous.
export type ProfilPublic = {
  pseudo: string;
  code: string;
  avatar: Avatar;
  // Photo du compte Google, seulement si l'avatar choisi est « google ».
  photo: string | null;
  vitrine: CarteExposee[];
  cartesDifferentes: number;
  exemplaires: number;
  // Combats contre l'ordinateur (défi du jour compris).
  victoires: number;
  meilleureSerie: number;
  // Identifiants des succès débloqués.
  succes: string[];
};

export function construireProfilPublic(options: {
  profil: Profil;
  collection: Collection;
  code: string;
  photoGoogle: string | null;
  cartesDifferentes: number;
  exemplaires: number;
  victoires?: number;
  meilleureSerie?: number;
  succes?: string[];
}): ProfilPublic {
  const { profil, collection, code, photoGoogle, cartesDifferentes, exemplaires } = options;
  const { victoires = 0, meilleureSerie = 0, succes = [] } = options;
  const avatar = avatarVisible(profil, collection);
  return {
    pseudo: profil.pseudo.trim(),
    code,
    avatar,
    photo: avatar.type === 'google' ? photoGoogle : null,
    vitrine: vitrineVisible(profil, collection),
    cartesDifferentes,
    exemplaires,
    victoires,
    meilleureSerie,
    succes,
  };
}

const entier = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);

// Relit le profil public d'un autre joueur ; null s'il est illisible.
export function lireProfilPublic(brut: unknown): ProfilPublic | null {
  if (typeof brut !== 'object' || brut === null || Array.isArray(brut)) return null;
  const b = brut as Record<string, unknown>;
  if (typeof b.code !== 'string') return null;
  const vitrine = Array.isArray(b.vitrine)
    ? b.vitrine
        .filter(
          (c): c is CarteExposee =>
            typeof c === 'object' && c !== null && typeof c.idCarte === 'string' && typeof c.rarete === 'string',
        )
        .slice(0, TAILLE_VITRINE)
        .map(({ idCarte, rarete }) => ({ idCarte, rarete: nomDeRarete(rarete) }))
    : [];
  return {
    pseudo: typeof b.pseudo === 'string' ? b.pseudo.slice(0, 40) : '',
    code: b.code,
    avatar: lireAvatar(b.avatar),
    photo: typeof b.photo === 'string' && b.photo.startsWith('https://') ? b.photo : null,
    vitrine,
    cartesDifferentes: entier(b.cartesDifferentes),
    exemplaires: entier(b.exemplaires),
    victoires: entier(b.victoires),
    meilleureSerie: entier(b.meilleureSerie),
    succes: Array.isArray(b.succes) ? b.succes.filter((id): id is string => typeof id === 'string').slice(0, 200) : [],
  };
}

// Nom à afficher pour un joueur (son pseudo, ou son code s'il n'en a pas).
export function nomJoueur(profil: ProfilPublic | null): string {
  if (!profil) return 'Joueur inconnu';
  return profil.pseudo || `Joueur ${profil.code}`;
}
