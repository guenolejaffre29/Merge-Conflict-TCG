// Adversaire contrôlé par l'ordinateur, en logique pure : il choisit toujours parmi
// les actions permises par le moteur (src/combat/partie.ts), avec quelques priorités simples.

import {
  Action,
  actionsPossibles,
  CarteEnJeu,
  jouer,
  joueurQuiJoue,
  Partie,
} from "../combat/partie";

type Priorite = { action: Action; score: number };

function carteParUid(partie: Partie, uid: string): CarteEnJeu | undefined {
  for (const joueur of partie.joueurs) {
    for (const carte of [
      ...joueur.main,
      ...joueur.salleDesProfs,
      ...joueur.salleDeClasse,
    ]) {
      if (carte?.uid === uid) return carte;
    }
  }
  return undefined;
}

// Force d'une carte, pour départager les choix.
function force(carte: CarteEnJeu | undefined): number {
  return carte ? carte.attaque * 2 + carte.vie : 0;
}

// Plus le score est haut, plus l'action est prioritaire. Ordre voulu :
// 1. attaquer la moyenne adverse (seulement possible quand sa salle de classe est vide) ;
// 2. éliminer une carte adverse, la plus dangereuse d'abord ;
// 3. envoyer une carte en salle de classe, pour attaquer et protéger sa moyenne ;
// 4. attaquer une carte adverse sans l'éliminer ;
// 5. poser une carte en salle des profs ;
// 6. piocher quand la main n'a plus de personnage ;
// 7. finir le tour.
// Exporté pour l'outil d'équilibrage (src/equilibrage/), qui le reprend.
export function score(partie: Partie, action: Action): number {
  const main = partie.joueurs[partie.actif].main;
  switch (action.type) {
    case "attaquer": {
      const attaquant = carteParUid(partie, action.carte);
      if (action.cible === "moyenne") return 1000 + (attaquant?.attaque ?? 0);
      const cible = carteParUid(partie, action.cible);
      if (attaquant && cible && attaquant.attaque >= cible.vie)
        return 800 + force(cible);
      return 400 + (attaquant?.attaque ?? 0);
    }
    case "avancer":
      return (
        600 + force(carteParUid(partie, action.carte)) - action.place * 0.01
      );
    case "effet":
    case "sort":
      // Provisoire : effets et sorts passent après les attaques, avant les poses.
      return 300;
    case "poser":
      return 200 + force(carteParUid(partie, action.carte));
    case "piocher":
      return main.some((c) => c.genre === "personnage") ? -1 : 100;
    case "finir_tour":
      return 0;
    case "reagir": {
      // Réagit dès qu'il le peut, en préférant annuler, puis atténuer, puis condamner.
      const type = carteParUid(partie, action.carte)?.regle?.type;
      return type === "annuler_effet" ? 300 : type === "attenuer" ? 250 : 200;
    }
    case "laisser_passer":
      return 0;
  }
}

// Action choisie par l'ordinateur pour le joueur actif, ou null si la partie est finie.
export function choisirAction(partie: Partie): Action | null {
  const priorites: Priorite[] = actionsPossibles(partie).map((action) => ({
    action,
    score: score(partie, action),
  }));
  if (priorites.length === 0) return null;
  priorites.sort((a, b) => b.score - a.score);
  return priorites[0].action;
}

// Fait jouer à l'ordinateur tout le tour du joueur qui a la main, jusqu'à « finir le tour », la fin de
// la partie, ou un effet auquel l'adversaire peut réagir. Si l'ordinateur doit réagir à un effet
// adverse, il réagit (ou laisse passer) et rend la main.
export function jouerTourOrdinateur(depart: Partie): {
  partie: Partie;
  actions: Action[];
} {
  let partie = depart;
  const actions: Action[] = [];
  const joueur = joueurQuiJoue(depart);
  // Garde-fou : un tour ne peut pas compter plus d'actions que ce qu'offre le moteur.
  const limite = depart.regles.actions_par_tour + 2;
  while (partie.vainqueur === null && joueurQuiJoue(partie) === joueur) {
    const choix =
      actions.length >= limite
        ? ({ type: "finir_tour" } as Action)
        : choisirAction(partie);
    if (choix === null) break;
    const resultat = jouer(partie, choix);
    if (!resultat.ok)
      throw new Error(
        `L'ordinateur a choisi une action refusée : ${resultat.erreur}`,
      );
    partie = resultat.partie;
    actions.push(choix);
  }
  return { partie, actions };
}
