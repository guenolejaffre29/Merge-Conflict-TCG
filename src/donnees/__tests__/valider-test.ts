import { chancesAffichees, donnees, validerDefi, validerDonnees, validerSucces, validerTutoriel } from '..';
import { validerBoosters, validerPersonnages, validerRegles, validerSorts } from '../valider';

const personnage = {
  id: 'kamp',
  nom: 'Kamp',
  vie: 5,
  attaque: 2,
  effet: { nom: 'Tu parles trop !', texte: 'Déplace une carte adverse' },
  raretes: ['Commune'],
  description: 'Vieille école mais très bon prof.',
};

const sort = { id: 'alternance', nom: 'Alternance', categorie: 'moyenne', effet: '+2 de moyenne', type: 'bonus' };

const regles = {
  moyenne_depart: 20,
  places_salle_de_classe: 3,
  places_salle_des_profs: 5,
  actions_par_tour: 3,
  main_depart: 5,
  pioche_debut_tour: 1,
  taille_deck: 20,
  exemplaires_max_par_carte: 2,
  premier_joueur: 'hasard',
  partie_essai: { vie: 3, attaque: 2 },
};

const boosters = {
  cartes_par_booster: 5,
  boosters_gratuits_par_jour: 1,
  prix_booster_en_pieces: 100,
  raretes: [
    { nom: 'Commune', chance: 60, chance_derniere_carte: 50 },
    { nom: 'Secrète', chance: 40, chance_derniere_carte: 50 },
  ],
};

function erreurs(resultat: { ok: true } | { ok: false; erreurs: string[] }): string[] {
  return resultat.ok ? [] : resultat.erreurs;
}

describe('validerPersonnages', () => {
  it('accepte une carte correcte', () => {
    expect(validerPersonnages([personnage]).ok).toBe(true);
  });

  it('accepte une vie et une attaque pas encore décidées', () => {
    expect(validerPersonnages([{ ...personnage, vie: null, attaque: null }]).ok).toBe(true);
  });

  it('accepte une carte sans effet', () => {
    expect(validerPersonnages([{ ...personnage, effet: null }]).ok).toBe(true);
  });

  it.each([[[]], [['Commune', 'Commune']], ['Commune'], [undefined]])('refuse des raretés mal écrites (%j)', (raretes) => {
    const resultat = validerPersonnages([{ ...personnage, raretes }]);
    expect(erreurs(resultat)[0]).toContain('"raretes" doit être une liste non vide de raretés');
  });

  it('accepte une attaque de 0', () => {
    expect(validerPersonnages([{ ...personnage, attaque: 0 }]).ok).toBe(true);
  });

  it.each([
    ['du texte', 'trois'],
    ['un nombre entre guillemets', '3'],
    ['un nombre à virgule', 2.5],
    ['un nombre négatif', -1],
  ])("refuse une attaque donnée en %s", (_cas, attaque) => {
    expect(erreurs(validerPersonnages([{ ...personnage, attaque }]))).toEqual([
      `data/cartes/personnages.json, carte "Kamp" : "attaque" doit être un nombre entier d'au moins 0, ou null tant que la valeur n’est pas décidée (reçu : ${JSON.stringify(attaque)}).`,
    ]);
  });

  it('refuse une vie de 0', () => {
    expect(erreurs(validerPersonnages([{ ...personnage, vie: 0 }]))[0]).toContain('"vie" doit être un nombre entier d\'au moins 1');
  });

  it('signale un champ manquant', () => {
    const { vie: _vie, ...sansVie } = personnage;
    expect(erreurs(validerPersonnages([sansVie]))[0]).toContain('"vie" doit être');
    expect(erreurs(validerPersonnages([sansVie]))[0]).toContain('(champ absent)');
  });

  it('signale un champ mal orthographié', () => {
    expect(erreurs(validerPersonnages([{ ...personnage, attaqe: 3 }]))).toEqual([
      'data/cartes/personnages.json, carte "Kamp" : champ "attaqe" inconnu (champs possibles : id, nom, vie, attaque, effet, raretes, description, matiere).',
    ]);
  });

  it('signale un effet incomplet', () => {
    expect(erreurs(validerPersonnages([{ ...personnage, effet: { nom: 'Tu parles trop !' } }]))[0]).toContain(
      'carte "Kamp", effet : "texte" doit être un texte non vide, ou null tant qu’il n’est pas écrit (champ absent)',
    );
  });

  it('accepte un texte d\'effet et une description pas encore écrits', () => {
    const carte = { ...personnage, description: null, effet: { nom: 'PASDENOM', texte: null } };
    expect(validerPersonnages([carte]).ok).toBe(true);
  });

  it('signale un identifiant en double', () => {
    expect(erreurs(validerPersonnages([personnage, { ...personnage, nom: 'Kamp bis' }]))).toEqual([
      'data/cartes/personnages.json, carte "Kamp bis" : l\'identifiant "kamp" est déjà utilisé par la carte "Kamp".',
    ]);
  });

  it('signale un identifiant mal formé', () => {
    expect(erreurs(validerPersonnages([{ ...personnage, id: 'Général Kamp' }]))[0]).toContain('"id" doit être en minuscules');
  });

  it('nomme la carte par sa position quand elle n\'a pas de nom', () => {
    expect(erreurs(validerPersonnages([personnage, { ...personnage, id: 'x', nom: '' }]))[0]).toContain('carte n°2');
  });

  it('donne toutes les erreurs d\'un coup', () => {
    expect(erreurs(validerPersonnages([{ ...personnage, vie: 'dix', attaque: -2 }]))).toHaveLength(2);
  });

  it('refuse un fichier qui n\'est pas une liste', () => {
    expect(validerPersonnages({}).ok).toBe(false);
  });
});

describe('validerSorts', () => {
  it('accepte un sort correct, avec ou sans type', () => {
    expect(validerSorts([sort, { ...sort, id: 'eduroam', type: null }]).ok).toBe(true);
  });

  it('refuse une catégorie inconnue', () => {
    expect(erreurs(validerSorts([{ ...sort, categorie: 'moyennes' }]))[0]).toContain('"categorie" doit valoir "moyenne", "actions"');
  });
});

describe('validerRegles', () => {
  it('accepte des règles correctes', () => {
    expect(validerRegles(regles).ok).toBe(true);
  });

  it('refuse un nombre d\'actions nul', () => {
    expect(erreurs(validerRegles({ ...regles, actions_par_tour: 0 }))).toEqual([
      'data/regles.json : "actions_par_tour" doit être un nombre entier d\'au moins 1 (reçu : 0).',
    ]);
  });

  it('refuse une main de départ plus grande que le deck', () => {
    expect(erreurs(validerRegles({ ...regles, main_depart: 30 }))[0]).toContain('"main_depart" ne peut pas dépasser "taille_deck"');
  });

  it('accepte les réglages du semestre et signale leurs erreurs', () => {
    const semestre = {
      partiels: { semaines: 10 },
      calendrier: { tous_les: 3, evenements: [{ id: 'greve', nom: 'Grève', texte: '1 action de moins.', regle: { actions: -1 } }] },
      cafe: { max: 3, tous_les: 3 },
      heures_sup: 1,
      tours_sans_attaque: [1],
      matieres: { liste: ['Dev', 'Maths'], bonus_attaque: 1, ue_validee: 2 },
    };
    expect(validerRegles({ ...regles, ...semestre }).ok).toBe(true);
    const fautes = erreurs(
      validerRegles({
        ...regles,
        ...semestre,
        partiels: { semaines: 0 },
        calendrier: { tous_les: 3, evenements: [{ id: 'greve', nom: 'Grève', texte: 'x', regle: { actions: 'moins un', pluie: true } }] },
        heures_sup: -1,
        matieres: { liste: ['Dev', 'Dev'], bonus_attaque: 1, ue_validee: 2 },
      }),
    );
    expect(fautes).toEqual([
      'data/regles.json, "partiels" : "semaines" doit être un nombre entier d\'au moins 1 (reçu : 0).',
      'data/regles.json, "matieres" : "liste" doit être une liste de matières sans doublon, par exemple ["Dev", "Réseau"] (reçu : ["Dev","Dev"]).',
      'data/regles.json, événement "Grève", "regle" : "actions" doit être un nombre entier (reçu : "moins un").',
      'data/regles.json, événement "Grève", "regle" : champ "pluie" inconnu (champs possibles : attaque_bonus, attaques_interdites, soin, actions, sorts_interdits, mains_visibles, pioche_moyenne_basse).',
      'data/regles.json : "heures_sup" doit être un nombre entier positif ou nul (reçu : -1).',
    ]);
  });

  it("vérifie la vie et l'attaque d'essai", () => {
    expect(erreurs(validerRegles({ ...regles, partie_essai: { vie: 0, attaque: 2 } }))).toEqual([
      'data/regles.json, "partie_essai" : "vie" doit être un nombre entier d\'au moins 1 (reçu : 0).',
    ]);
    expect(erreurs(validerRegles({ ...regles, partie_essai: undefined }))[0]).toContain('"partie_essai" doit être un objet');
  });
});

describe('validerBoosters', () => {
  it('accepte des chances qui totalisent 100', () => {
    expect(validerBoosters(boosters).ok).toBe(true);
  });

  it('vérifie le god pack', () => {
    const godPack = { chance: 0.1, raretes: [{ nom: 'Secrète', chance: 100 }] };
    expect(validerBoosters({ ...boosters, god_pack: godPack }).ok).toBe(true);
    expect(
      erreurs(validerBoosters({ ...boosters, god_pack: { ...godPack, raretes: [{ nom: 'Secrète', chance: 90 }] } })),
    ).toHaveLength(1);
    expect(erreurs(validerBoosters({ ...boosters, god_pack: { ...godPack, chance: 120 } }))).toHaveLength(1);
    expect(erreurs(validerBoosters({ ...boosters, god_pack: { ...godPack, heures: 24 } }))).toHaveLength(1);
  });

  it('vérifie la garantie de rareté', () => {
    expect(validerBoosters({ ...boosters, garantie: { rarete_min: 'Secrète', tous_les: 10 } }).ok).toBe(true);
    expect(erreurs(validerBoosters({ ...boosters, garantie: { rarete_min: 'Full Art', tous_les: 0 } }))).toEqual([
      'data/boosters.json, "garantie" : "tous_les" doit être un nombre entier d\'au moins 1 (reçu : 0).',
      'data/boosters.json, "garantie" : "rarete_min" doit être le nom d\'une rareté de la liste (Commune, Secrète) (reçu : "Full Art").',
    ]);
  });

  it('refuse des chances qui ne totalisent pas 100', () => {
    const faux = { ...boosters, raretes: [{ nom: 'Commune', chance: 60, chance_derniere_carte: 100 }] };
    expect(erreurs(validerBoosters(faux))).toEqual([
      'data/boosters.json : les "chance" des raretés doivent totaliser 100 (total actuel : 60).',
    ]);
  });
});

describe('raretes_des_sorts', () => {
  it('accepte des raretés de la liste, refuse les autres', () => {
    expect(validerBoosters({ ...boosters, raretes_des_sorts: ['Commune'] }).ok).toBe(true);
    expect(erreurs(validerBoosters({ ...boosters, raretes_des_sorts: ['Rare'] }))[0]).toContain('"raretes_des_sorts"');
  });
});

describe('validerDonnees', () => {
  it('refuse un sort qui reprend l\'identifiant d\'un personnage', () => {
    const resultat = validerDonnees({ personnages: [personnage], sorts: [{ ...sort, id: 'kamp' }], regles, boosters });
    expect(erreurs(resultat)).toEqual([
      'data/cartes/sorts.json, carte "Alternance" : l\'identifiant "kamp" est déjà utilisé par un personnage.',
    ]);
  });

  it('refuse une rareté de personnage absente de data/boosters.json', () => {
    const resultat = validerDonnees({ personnages: [{ ...personnage, raretes: ['Brillante'] }], sorts: [sort], regles, boosters });
    expect(erreurs(resultat)).toEqual([
      'data/cartes/personnages.json, carte "Kamp" : la rareté "Brillante" n\'existe pas dans data/boosters.json (raretés possibles : Commune, Secrète).',
    ]);
  });

  it('refuse une rareté de quête absente de data/boosters.json', () => {
    const quetes = [
      {
        id: 'brille',
        nom: 'Ça brille',
        periode: 'jour',
        objectif: { type: 'obtenir_cartes', nombre: 1, rarete_min: 'Brillante' },
        recompense: { pieces: 100 },
      },
    ];
    const resultat = validerDonnees({ personnages: [personnage], sorts: [sort], regles, boosters, quetes });
    expect(erreurs(resultat)).toEqual([
      'data/quetes.json, quête "Ça brille" : la rareté "Brillante" n\'existe pas dans data/boosters.json (raretés possibles : Commune, Secrète).',
    ]);
  });

  it('réunit les erreurs de tous les fichiers', () => {
    const resultat = validerDonnees({
      personnages: [{ ...personnage, vie: -1 }],
      sorts: [sort],
      regles: { ...regles, taille_deck: 'vingt' },
      boosters,
    });
    expect(erreurs(resultat)).toHaveLength(2);
  });
});

describe('effets programmés ("regle")', () => {
  const avecRegle = (regle: unknown) => validerPersonnages([{ ...personnage, effet: { nom: 'Effet', texte: 'Texte', regle } }]);

  it('accepte une règle correcte', () => {
    expect(avecRegle({ type: 'moyenne', valeur: -3, joueur: 'adverse' }).ok).toBe(true);
    expect(validerSorts([{ ...sort, regle: { type: 'passer_tour', cout: 2 } }]).ok).toBe(true);
  });

  it('refuse un type inconnu', () => {
    expect(erreurs(avecRegle({ type: 'voler' }))[0]).toContain('"type" doit valoir "moyenne"');
  });

  it('refuse une valeur mal écrite', () => {
    expect(erreurs(avecRegle({ type: 'moyenne', valeur: '-3', joueur: 'adverse' }))).toEqual([
      'data/cartes/personnages.json, carte "Kamp", effet : "valeur" doit être un nombre entier différent de 0 (négatif pour un malus) (reçu : "-3").',
    ]);
  });

  it('refuse un champ inconnu et une cible inconnue', () => {
    expect(erreurs(avecRegle({ type: 'tuer', cible: 'tout le monde', puissance: 3 }))).toHaveLength(2);
  });

  it('vérifie les effets d\'un "hasard" et d\'un "plusieurs"', () => {
    expect(erreurs(avecRegle({ type: 'hasard', options: [{ type: 'piocher', nombre: 0 }, { type: 'chercher' }] }))[0]).toContain(
      'effet n°1 : "nombre"',
    );
    expect(erreurs(avecRegle({ type: 'hasard', options: [{ type: 'tuer', cible: 'carte_adverse' }, { type: 'chercher' }] }))[0]).toContain(
      'ne peuvent pas demander de choisir une carte',
    );
  });

  it('vérifie un "choix" et refuse une réaction dans une liste d’effets', () => {
    expect(erreurs(avecRegle({ type: 'choix', options: [{ type: 'chercher' }, { type: 'recuperer' }] }))).toEqual([]);
    expect(erreurs(avecRegle({ type: 'choix', options: [{ type: 'chercher' }] }))[0]).toContain('"options" doit être une liste');
    expect(erreurs(avecRegle({ type: 'plusieurs', effets: [{ type: 'annuler_effet' }, { type: 'chercher' }] }))[0]).toContain(
      'une réaction',
    );
    expect(erreurs(avecRegle({ type: 'attenuer', moyenne: 1, actions: 1 }))[0]).toContain('"cartes"');
  });
});

describe('validerDefi', () => {
  const defi = {
    recompense_boosters: 1,
    taille_deck: 20,
    variantes: [{ id: 'rattrapage', nom: 'Rattrapage', texte: 'Tu pars avec 12.', moyenne_joueur: 12, premier: 'joueur' }],
  };

  it('accepte un défi correct', () => {
    expect(validerDefi(defi).ok).toBe(true);
  });

  it('signale une variante mal écrite', () => {
    const variante = { ...defi.variantes[0], moyenne_joueur: 0, main_joueur: 30, premier: 'moi', bonus: 1 };
    expect(erreurs(validerDefi({ ...defi, variantes: [variante] }))).toEqual([
      'data/defi.json, variante "Rattrapage" : "moyenne_joueur" doit être un nombre entier d\'au moins 1 (reçu : 0).',
      'data/defi.json, variante "Rattrapage" : "main_joueur" ne peut pas dépasser "taille_deck" (reçu : 30).',
      'data/defi.json, variante "Rattrapage" : "premier" doit valoir "joueur" ou "ordinateur" (reçu : "moi").',
      'data/defi.json, variante "Rattrapage" : champ "bonus" inconnu (champs possibles : id, nom, texte, moyenne_joueur, moyenne_ordinateur, main_joueur, main_ordinateur, premier).',
    ]);
  });

  it('demande au moins une variante', () => {
    expect(erreurs(validerDefi({ ...defi, variantes: [] }))[0]).toContain('"variantes" doit être une liste');
  });
});

describe('validerSucces', () => {
  const succes = { id: 'redoublant', nom: 'Redoublant', texte: 'Perdre 10 parties.', condition: { type: 'defaites', nombre: 10 } };

  it('accepte des succès corrects', () => {
    const complet = { id: 'archiviste', nom: 'Archiviste', texte: 'Tout avoir.', condition: { type: 'collection_complete' } };
    expect(validerSucces([succes, complet]).ok).toBe(true);
  });

  it('signale une condition mal écrite', () => {
    expect(erreurs(validerSucces([{ ...succes, condition: { type: 'defaite', nombre: 10 } }]))[0]).toContain('"condition.type" doit valoir');
    expect(erreurs(validerSucces([{ ...succes, condition: { type: 'defaites' } }]))).toEqual([
      'data/succes.json, succès "Redoublant" : "condition.nombre" doit être un nombre entier d\'au moins 1 (champ absent).',
    ]);
    expect(erreurs(validerSucces([succes, succes]))[0]).toContain('déjà utilisé');
  });

  it('vérifie les filtres, « toutes » et « cache »', () => {
    const createurs = {
      id: 'fondateurs',
      nom: 'Fondateurs',
      texte: 'Toutes les Créateur.',
      cache: true,
      condition: { type: 'cartes_differentes', rarete: 'Créateur', toutes: true },
    };
    expect(validerSucces([createurs]).ok).toBe(true);
    expect(erreurs(validerSucces([{ ...createurs, cache: 'oui' }]))[0]).toContain('"cache"');
    expect(erreurs(validerSucces([{ ...succes, condition: { type: 'defaites', nombre: 1, genre: 'sort' } }]))[0]).toContain(
      '"condition.genre" ne sert pas',
    );
    expect(erreurs(validerSucces([{ ...succes, condition: { type: 'rares_dans_un_booster', nombre: 3 } }]))[0]).toContain(
      'rarete_min',
    );
    expect(
      erreurs(validerSucces([{ ...succes, condition: { type: 'versions', nombre: 2, toutes: true } }]))[0],
    ).toContain('"condition.nombre" ne sert pas');
  });
});

describe('validerTutoriel', () => {
  const tutoriel = {
    moyenne_ordinateur: 5,
    stats: { kamp: { vie: 4, attaque: 2 } },
    deck_joueur: ['kamp', 'alternance'],
    deck_ordinateur: ['kamp'],
    etapes: [
      { titre: 'Bienvenue', texte: 'Le but du jeu.' },
      { texte: 'Pose Kamp.', action: { type: 'poser', carte: 'kamp' } },
      { texte: "L'ordinateur attaque.", ordinateur: [{ type: 'attaquer', carte: 'kamp', cible: 'moyenne' }] },
    ],
    fin: 'Bravo !',
  };
  const ids = new Set(['kamp', 'alternance']);

  it('accepte une partie guidée correcte et range les étapes par genre', () => {
    const resultat = validerTutoriel(tutoriel, ids);
    expect(resultat.ok && resultat.valeur.etapes.map((e) => e.genre)).toEqual(['explication', 'joueur', 'ordinateur']);
  });

  it('signale les cartes inconnues et les étapes mal écrites', () => {
    const etapes = [
      { texte: 'Pose Staddon.', action: { type: 'poser', carte: 'staddon' } },
      { texte: 'Deux à la fois.', action: { type: 'finir_tour' }, ordinateur: [{ type: 'finir_tour' }] },
      { texte: '', action: { type: 'danser', place: -1 } },
    ];
    expect(erreurs(validerTutoriel({ ...tutoriel, etapes, stats: { kamp: { vie: 0, attaque: 2 } } }, ids))).toEqual([
      'data/tutoriel.json, "stats" de "kamp" : il faut { "vie": entier d\'au moins 1, "attaque": entier d\'au moins 0 } (reçu : {"vie":0,"attaque":2}).',
      'data/tutoriel.json, étape n°1 : la carte "staddon" n\'existe pas dans data/cartes/.',
      'data/tutoriel.json, étape n°2 : une étape a soit "action" (le joueur), soit "ordinateur", pas les deux.',
      'data/tutoriel.json, étape n°3 : "texte" doit être un texte non vide (reçu : "").',
      'data/tutoriel.json, étape n°3 : "type" doit valoir "poser", "avancer", "attaquer", "effet", "sort", "reagir", "laisser_passer", "piocher", "finir_tour" (reçu : "danser").',
      'data/tutoriel.json, étape n°3 : "place" doit être un nombre entier d\'au moins 0 (reçu : -1).',
    ]);
  });
});

describe('chancesAffichees', () => {
  it('compte Créateur avec Secrète sans l’afficher', () => {
    const { boosters: vrais } = donnees();
    const affichees = chancesAffichees(vrais.raretes);
    expect(affichees.map((r) => r.nom)).not.toContain('Créateur');
    const secrete = affichees.find((r) => r.nom === 'Secrète')!;
    expect([secrete.chance, secrete.chance_derniere_carte]).toEqual([0.5, 1]);
  });
});
