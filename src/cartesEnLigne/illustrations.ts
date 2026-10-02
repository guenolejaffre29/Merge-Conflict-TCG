// Illustrations des cartes envoyées par les admins (éditeur de cartes) : l'image du prof ou du
// sort, sans le reste de la carte. Gardée dans Firestore (documents illustrations/{id}) en JPEG
// encodé en texte, faute de stockage de fichiers dans le forfait gratuit de Firebase.

// Image en texte (« data:image/jpeg;base64,… ») et cadrage vertical sur les cartes normales,
// de 0 (on voit le haut de l'image) à 100 (le bas).
export type IllustrationEnLigne = { image: string; haut: number };

// Taille minimale gardée : de quoi couvrir une carte Full Art de 540 × 756 (format 1,4).
const LARGEUR_MIN = 540;
const HAUTEUR_MIN = 756;
const COTE_MAX = 1200;

// Au-delà, le document Firestore dépasserait sa limite (1 Mo) : les règles refusent aussi.
export const LONGUEUR_MAX_IMAGE = 800000;

export const CADRAGES = [
  [0, 'Haut'],
  [25, 'Un peu haut'],
  [50, 'Centre'],
  [100, 'Bas'],
] as const;

export const CADRAGE_PAR_DEFAUT = 25;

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
  const haut = typeof d.haut === 'number' && d.haut >= 0 && d.haut <= 100 ? d.haut : CADRAGE_PAR_DEFAUT;
  return { image: d.image, haut };
}

// Poids de l'image en kilo-octets, pour l'afficher à l'admin.
export function poidsEnKo(image: string): number {
  const donnees = image.slice(image.indexOf(',') + 1);
  return Math.round((donnees.length * 3) / 4 / 1024);
}
