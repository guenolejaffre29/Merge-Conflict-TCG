// Illustrations des cartes envoyées par les admins (éditeur de cartes) : l'image du prof ou du
// sort, sans le reste de la carte. Gardée dans Firestore (documents illustrations/{id}) en JPEG
// encodé en texte, faute de stockage de fichiers dans le forfait gratuit de Firebase.

// Image en texte (« data:image/jpeg;base64,… ») et son cadrage, le même sur toutes les raretés :
// `gauche` et `haut` placent l'image dans sa place, de 0 (on voit son bord gauche ou haut) à 100
// (le bord droit ou bas), comme `object-position` ; `zoom` l'agrandit (1 : elle couvre juste sa place).
export type Cadrage = { gauche: number; haut: number; zoom: number };
export type IllustrationEnLigne = { image: string } & Cadrage;

// Taille minimale gardée : de quoi couvrir une carte Full Art de 540 × 756 (format 1,4).
const LARGEUR_MIN = 540;
const HAUTEUR_MIN = 756;
const COTE_MAX = 1200;

// Au-delà, le document Firestore dépasserait sa limite (1 Mo) : les règles refusent aussi.
export const LONGUEUR_MAX_IMAGE = 800000;

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;
export const CADRAGE_PAR_DEFAUT: Cadrage = { gauche: 50, haut: 25, zoom: 1 };

// Cadrage d'une image du jeu (assets/cartes/) sans image envoyée : le document ne garde que le
// cadrage, avec cette « image » à la place. Les images du jeu sont déjà taillées pour leur place :
// centrées, sans zoom, elles s'affichent comme avant.
export const IMAGE_DU_JEU = 'data:image/x-jeu;base64,';
export const CADRAGE_DU_JEU: Cadrage = { gauche: 50, haut: 50, zoom: 1 };

export function estImageDuJeu(ill: IllustrationEnLigne): boolean {
  return ill.image === IMAGE_DU_JEU;
}

const borne = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const arrondi = (v: number, chiffres: number) => Math.round(v * 10 ** chiffres) / 10 ** chiffres;

// Cadrage ramené dans ses bornes, au dixième près (au centième pour le zoom).
export function bornerCadrage(c: Cadrage): Cadrage {
  return {
    gauche: arrondi(borne(c.gauche, 0, 100), 1),
    haut: arrondi(borne(c.haut, 0, 100), 1),
    zoom: arrondi(borne(c.zoom, ZOOM_MIN, ZOOM_MAX), 2),
  };
}

// Place de l'image à l'écran (en pixels) et taille de l'image elle-même.
export type Mesures = { largeur: number; hauteur: number; largeurImage: number; hauteurImage: number };

// Ce qui dépasse de la place, en pixels, avec l'image agrandie du zoom (rien si on ne sait pas encore).
function depassement(m: Mesures, zoom: number): { x: number; y: number } {
  if (m.largeur <= 0 || m.hauteur <= 0 || m.largeurImage <= 0 || m.hauteurImage <= 0) return { x: 0, y: 0 };
  const echelle = Math.max(m.largeur / m.largeurImage, m.hauteur / m.hauteurImage) * zoom;
  return { x: m.largeurImage * echelle - m.largeur, y: m.hauteurImage * echelle - m.hauteur };
}

// Déplace l'image de (dx, dy) pixels de la place, comme si on la tirait : vers la droite, on voit
// davantage sa gauche. Sans rien qui dépasse dans un sens, l'image ne bouge pas dans ce sens.
export function deplacer(c: Cadrage, dx: number, dy: number, m: Mesures): Cadrage {
  const d = depassement(m, c.zoom);
  return bornerCadrage({
    gauche: d.x > 0.5 ? c.gauche - (dx / d.x) * 100 : c.gauche,
    haut: d.y > 0.5 ? c.haut - (dy / d.y) * 100 : c.haut,
    zoom: c.zoom,
  });
}

export function zoomer(c: Cadrage, facteur: number): Cadrage {
  return bornerCadrage({ ...c, zoom: c.zoom * facteur });
}

// Firestore n'accepte que `image` et `haut` (entier) dans illustrations/{id} : le cadrage complet
// voyage dans l'image, en paramètre de l'adresse « data: » (data:image/jpeg;cadrage=50_25_1.3;base64,…),
// pour ne pas avoir à republier les règles (pas de virgule : la première termine l'en-tête « data: »). `haut` arrondi reste pour les anciennes versions du jeu.
const PARAMETRE = /;cadrage=([0-9.]+)_([0-9.]+)_([0-9.]+)/;

export function versDocument(ill: IllustrationEnLigne): { image: string; haut: number } {
  const c = bornerCadrage(ill);
  const sans = ill.image.replace(PARAMETRE, '');
  const debut = sans.indexOf(';base64,');
  const image =
    debut < 0 ? sans : `${sans.slice(0, debut)};cadrage=${c.gauche}_${c.haut}_${c.zoom}${sans.slice(debut)}`;
  return { image, haut: Math.round(c.haut) };
}

// Taille de l'image à enregistrer : la plus petite qui couvre une carte Full Art, sans agrandir
// l'image ni dépasser COTE_MAX. null : garder la taille d'origine.
export function tailleAEnregistrer(largeur: number, hauteur: number): { width: number; height: number } | null {
  if (largeur <= 0 || hauteur <= 0) return null;
  const echelle = Math.min(
    Math.max(LARGEUR_MIN / largeur, HAUTEUR_MIN / hauteur),
    COTE_MAX / largeur,
    COTE_MAX / hauteur,
  );
  if (echelle >= 1) return null;
  return { width: Math.round(largeur * echelle), height: Math.round(hauteur * echelle) };
}

// Relit un document illustrations/{id} ; null s'il est abîmé.
export function lireIllustration(brut: unknown): IllustrationEnLigne | null {
  if (typeof brut !== 'object' || brut === null) return null;
  const d = brut as Record<string, unknown>;
  if (typeof d.image !== 'string' || !d.image.startsWith('data:image/')) return null;
  const parametre = PARAMETRE.exec(d.image);
  const image = d.image.replace(PARAMETRE, '');
  if (parametre) {
    const [gauche, haut, zoom] = parametre.slice(1).map(Number);
    if ([gauche, haut, zoom].every(Number.isFinite)) return { image, ...bornerCadrage({ gauche, haut, zoom }) };
  }
  const haut = typeof d.haut === 'number' && d.haut >= 0 && d.haut <= 100 ? d.haut : CADRAGE_PAR_DEFAUT.haut;
  return { image, gauche: CADRAGE_PAR_DEFAUT.gauche, haut, zoom: CADRAGE_PAR_DEFAUT.zoom };
}

// Poids de l'image en kilo-octets, pour l'afficher à l'admin.
export function poidsEnKo(image: string): number {
  const donnees = image.slice(image.indexOf(',') + 1);
  return Math.round((donnees.length * 3) / 4 / 1024);
}
