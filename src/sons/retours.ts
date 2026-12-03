// Sons et vibrations des cartes, en logique pure : plus la carte est rare, plus ça se voit.

export type NomSon =
  | 'dechirure'
  | 'retourne'
  | 'rare'
  | 'tres-rare'
  | 'secrete'
  | 'createur-montee'
  | 'createur'
  | 'pose'
  | 'coup'
  | 'victoire'
  | 'defaite';

// Du plus léger au plus fort.
export type Vibration = 'selection' | 'legere' | 'moyenne' | 'forte' | 'succes';

// Son et vibration quand une carte se retourne, selon sa place dans les raretés
// (ordre de data/boosters.json, de la plus commune à la plus rare) : les deux dernières
// (Secrète et Créateur) ont le son le plus marqué ; Créateur a en plus le sien, le plus grandiose.
export function retourDeCarte(rarete: string, raretes: string[]): { son: NomSon; vibration: Vibration } {
  const rang = raretes.indexOf(rarete);
  const dernier = raretes.length - 1;
  if (rang <= 0) return { son: 'retourne', vibration: 'selection' };
  if (rang === dernier && dernier >= 2) return { son: 'createur', vibration: 'succes' };
  if (rang >= dernier - 1) return { son: 'secrete', vibration: 'succes' };
  if (rang === dernier - 2) return { son: 'tres-rare', vibration: 'forte' };
  return { son: 'rare', vibration: 'moyenne' };
}
