/// <reference types="node" />
// Commande `npm run equilibrage` : outil d'équilibrage (étape 16), parties réparties sur les cœurs
// du processeur.
//
//   npm run equilibrage                    rapport par carte (docs/rapport-equilibrage.md)
//   npm run equilibrage -- --regler        règle vie et attaque des personnages, puis écrit le rapport
//   npm run equilibrage -- --mesurer       mesure chaque personnage (decks jumeaux), sans rien écrire
//
// Options : --parties 8000 (rapport), --paires 150 et --tours 4 (réglage), --graine 1,
// --sortie docs/rapport-equilibrage.md, --en-ligne <fichier> (cartes modifiées en ligne).
// --en-ligne : copie des cartes de l'éditeur (Firestore), telle que le site la garde sur l'appareil
// (clé `merge-conflict/cartes-en-ligne/v1` du localStorage). Elles passent par-dessus data/ comme
// chez un joueur qui n'est pas admin (cartes « admins seulement » retirées).
// Le réglage modifie data/cartes/personnages.json (vie et attaque seulement). Une carte dont
// les stats ne sont pas sur l'échelle de src/equilibrage/reglage.ts a été réglée à la main :
// elle n'est pas touchée.

import { readFileSync, writeFileSync } from 'fs';
import { availableParallelism } from 'os';
import { join } from 'path';
import { isMainThread, parentPort, Worker, workerData } from 'worker_threads';
import { donnees, donneesDuJeu, utiliserModifs } from '../src/donnees';
import { lireModifsSauvegardees } from '../src/cartesEnLigne/modifs';
import { rapport } from '../src/equilibrage/rapport';
import { avecStats, cran, ECHELLE, Mesure, mesurerCarte, nouveauCran, Stats, taux } from '../src/equilibrage/reglage';
import { Bilan, fusionner, simuler } from '../src/equilibrage/simulation';

const FICHIER_PERSONNAGES = join(__dirname, '..', '..', 'data', 'cartes', 'personnages.json');

type Travail =
  | { genre: 'simuler'; parties: number; graine: number }
  | { genre: 'mesurer'; ids: string[]; stats: Record<string, Stats>; paires: number; graine: number };

function option(nom: string, defaut: string): string {
  const i = process.argv.indexOf(`--${nom}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : defaut;
}

// Fichier des cartes en ligne, passé aux fils de calcul par l'environnement.
const VARIABLE_EN_LIGNE = 'EQUILIBRAGE_EN_LIGNE';
let enLigneLu = false;

function catalogue() {
  const fichier = process.env[VARIABLE_EN_LIGNE];
  if (fichier && !enLigneLu) {
    enLigneLu = true;
    const brut = JSON.parse(readFileSync(fichier, 'utf8'));
    const bilan = utiliserModifs(lireModifsSauvegardees(typeof brut === 'string' ? JSON.parse(brut) : brut), false);
    if (!bilan) throw new Error('Données de data/ invalides.');
    if (isMainThread) {
      process.stdout.write(`Cartes en ligne : ${bilan.retenues.length} gardées, ${bilan.rejetees.length} laissées de côté.\n`);
      for (const r of bilan.rejetees) process.stdout.write(`  ${r.id} : ${r.erreurs.join(' ; ')}\n`);
    }
  }
  const d = fichier ? donnees() : donneesDuJeu();
  return { catalogue: { personnages: d.personnages, sorts: d.sorts }, regles: d.regles };
}

function travailler(travail: Travail): Bilan | Mesure[] {
  const { catalogue: cat, regles } = catalogue();
  if (travail.genre === 'simuler') return simuler({ catalogue: cat, regles, parties: travail.parties, graine: travail.graine });
  const avec = avecStats(cat, travail.stats);
  return travail.ids.map((id, i) => mesurerCarte({ catalogue: avec, regles, id, paires: travail.paires, graine: travail.graine + i }));
}

function enParallele<T>(travaux: Travail[]): Promise<T[]> {
  return Promise.all(
    travaux.map(
      (travail) =>
        new Promise<T>((resoudre, rejeter) => {
          const fil = new Worker(__filename, { workerData: travail });
          fil.once('message', resoudre);
          fil.once('error', rejeter);
        }),
    ),
  );
}

const nombreDeFils = () => Math.max(1, availableParallelism());

async function faireRapport(graine: number) {
  const parties = Number(option('parties', '8000'));
  const sortie = option('sortie', 'docs/rapport-equilibrage.md');
  const fils = Math.min(nombreDeFils(), parties);
  const debut = Date.now();
  const bilans = await enParallele<Bilan>(
    Array.from({ length: fils }, (_, i) => ({
      genre: 'simuler',
      parties: Math.floor(parties / fils) + (i < parties % fils ? 1 : 0),
      graine: graine * 1000 + i,
    })),
  );
  const texte = rapport(fusionner(bilans), { graine, secondes: Math.round((Date.now() - debut) / 1000) });
  writeFileSync(sortie, texte);
  process.stdout.write(`${texte}\nRapport écrit dans ${sortie}.\n`);
}

// Écrit vie et attaque dans data/cartes/personnages.json sans toucher au reste du fichier.
function ecrireStats(stats: Record<string, Stats>) {
  let texte = readFileSync(FICHIER_PERSONNAGES, 'utf8');
  for (const [id, s] of Object.entries(stats)) {
    const motif = new RegExp(`("id": "${id}",\\s*"nom": [^\\n]*\\n\\s*"vie": )[^,]+(,\\s*"attaque": )[^,]+`);
    if (!motif.test(texte)) throw new Error(`Carte ${id} introuvable dans personnages.json.`);
    texte = texte.replace(motif, `$1${s.vie}$2${s.attaque}`);
  }
  writeFileSync(FICHIER_PERSONNAGES, texte);
}

async function regler(graine: number) {
  const paires = Number(option('paires', '150'));
  const tours = Number(option('tours', '4'));
  const { catalogue: cat, regles } = catalogue();
  const essai = regles.partie_essai;
  const actuelles: Record<string, Stats> = {};
  for (const p of cat.personnages) {
    const s = { vie: p.vie ?? essai.vie, attaque: p.attaque ?? essai.attaque };
    if (ECHELLE.some((e) => e.vie === s.vie && e.attaque === s.attaque)) actuelles[p.id] = s;
    else process.stdout.write(`${p.nom} (${s.vie} / ${s.attaque}) est réglée à la main : pas touchée.\n`);
  }
  const ids = Object.keys(actuelles);
  // Écart toléré : environ deux fois l'incertitude d'une mesure.
  const tolerance = Math.max(0.03, 1 / Math.sqrt(2 * paires));
  for (let tour = 1; tour <= tours; tour++) {
    const fils = nombreDeFils();
    const lots = Array.from({ length: fils }, (_, f) => ids.filter((_, i) => i % fils === f));
    const mesures = (
      await enParallele<Mesure[]>(
        lots.map((lot, f) => ({ genre: 'mesurer', ids: lot, stats: actuelles, paires, graine: graine * 100000 + tour * 1000 + f * 100 })),
      )
    ).flat();
    let changees = 0;
    process.stdout.write(`\nTour de réglage ${tour} (tolérance ${(100 * tolerance).toFixed(1)} points) :\n`);
    for (const m of mesures.sort((a, b) => taux(b) - taux(a))) {
      const avant = actuelles[m.id];
      const apres = ECHELLE[nouveauCran(cran(avant), m, tolerance)];
      const nom = cat.personnages.find((p) => p.id === m.id)!.nom;
      const fleche = apres.vie !== avant.vie || apres.attaque !== avant.attaque ? ` -> ${apres.vie} / ${apres.attaque}` : '';
      process.stdout.write(`  ${nom.padEnd(28)} ${(100 * taux(m)).toFixed(1).padStart(5)} %  ${avant.vie} / ${avant.attaque}${fleche}\n`);
      if (fleche) changees++;
      actuelles[m.id] = apres;
    }
    if (changees === 0) break;
  }
  ecrireStats(actuelles);
  process.stdout.write(`\nVie et attaque écrites dans data/cartes/personnages.json.\n`);
}

// Mesure tous les personnages, réglés à la main compris, sans rien modifier.
async function mesurer(graine: number) {
  const paires = Number(option('paires', '150'));
  const { catalogue: cat, regles } = catalogue();
  const essai = regles.partie_essai;
  const stats: Record<string, Stats> = {};
  for (const p of cat.personnages) stats[p.id] = { vie: p.vie ?? essai.vie, attaque: p.attaque ?? essai.attaque };
  const ids = Object.keys(stats);
  const fils = nombreDeFils();
  const lots = Array.from({ length: fils }, (_, f) => ids.filter((_, i) => i % fils === f));
  const mesures = (
    await enParallele<Mesure[]>(lots.map((lot, f) => ({ genre: 'mesurer', ids: lot, stats, paires, graine: graine * 100000 + f * 100 })))
  ).flat();
  const incertitude = 1 / Math.sqrt(2 * paires);
  process.stdout.write(`Mesure de ${ids.length} personnages, ${2 * paires} parties chacun (incertitude ±${(100 * incertitude).toFixed(1)} points) :\n`);
  for (const m of mesures.sort((a, b) => taux(b) - taux(a))) {
    const nom = cat.personnages.find((p) => p.id === m.id)!.nom;
    process.stdout.write(`  ${nom.padEnd(28)} ${(100 * taux(m)).toFixed(1).padStart(5)} %  ${stats[m.id].vie} / ${stats[m.id].attaque}\n`);
  }
}

async function principal() {
  const enLigne = option('en-ligne', '');
  if (enLigne) process.env[VARIABLE_EN_LIGNE] = enLigne;
  const graine = Number(option('graine', '1'));
  if (process.argv.includes('--mesurer')) {
    await mesurer(graine);
  } else if (process.argv.includes('--regler')) {
    await regler(graine);
    // Le rapport se fait sur les nouvelles valeurs : on relance un processus pour relire data/.
    process.stdout.write('Relance `npm run equilibrage` pour le rapport avec ces valeurs.\n');
  } else {
    await faireRapport(graine);
  }
}

if (isMainThread) {
  principal().catch((erreur) => {
    process.stderr.write(`${erreur instanceof Error ? erreur.stack : erreur}\n`);
    process.exit(1);
  });
} else {
  parentPort!.postMessage(travailler(workerData as Travail));
}
