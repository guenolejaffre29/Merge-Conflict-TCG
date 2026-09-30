import { Collection } from '../../collection/collection';
import {
  accepterDansCollection,
  Echange,
  lireEchange,
  mettreDeCote,
  raisonRefusProposition,
  rangerEchanges,
  terminerDansCollection,
} from '../echanges';

const kampHolo = { idCarte: 'kamp', rarete: 'Holographique' };
const staddon = { idCarte: 'staddon', rarete: 'Commune' };

const echange: Echange = { id: 'e1', de: 'lea', a: 'tom', donne: kampHolo, demande: staddon, statut: 'proposee' };

const lea: Collection = { kamp: { Holographique: 1, Commune: 2 } };
const tom: Collection = { staddon: { Commune: 2 } };

describe('lireEchange', () => {
  it('relit un document correct', () => {
    const { id: _id, ...brut } = echange;
    expect(lireEchange('e1', { ...brut, cree: 'date' })).toEqual(echange);
  });

  it('refuse un document abîmé', () => {
    expect(lireEchange('e1', null)).toBeNull();
    expect(lireEchange('e1', { ...echange, statut: 'volee' })).toBeNull();
    expect(lireEchange('e1', { ...echange, donne: { idCarte: 'kamp' } })).toBeNull();
    expect(lireEchange('e1', { ...echange, a: 3 })).toBeNull();
  });
});

describe('raisonRefusProposition', () => {
  it('accepte un échange possible', () => {
    expect(raisonRefusProposition(lea, tom, kampHolo, staddon)).toBeNull();
  });

  it('refuse une carte que l’un des deux n’a pas', () => {
    expect(raisonRefusProposition(lea, tom, staddon, staddon)).toContain('même');
    expect(raisonRefusProposition(lea, tom, { idCarte: 'kamp', rarete: 'Secrète' }, staddon)).toContain('Tu n’as plus');
    expect(raisonRefusProposition(lea, tom, kampHolo, { idCarte: 'kamp', rarete: 'Commune' })).toContain('Ton ami');
  });
});

describe('un échange complet', () => {
  it('fait passer chaque carte de l’autre côté, une seule fois', () => {
    const leaApresProposition = mettreDeCote(lea, kampHolo);
    expect(leaApresProposition).toEqual({ kamp: { Commune: 2 } });

    const tomApres = accepterDansCollection(tom, echange);
    expect(tomApres).toEqual({ staddon: { Commune: 1 }, kamp: { Holographique: 1 } });

    const leaApres = terminerDansCollection(leaApresProposition!, { ...echange, statut: 'acceptee' });
    expect(leaApres).toEqual({ kamp: { Commune: 2 }, staddon: { Commune: 1 } });
  });

  it('rend la carte mise de côté après un refus', () => {
    const leaApresProposition = mettreDeCote(lea, kampHolo)!;
    expect(terminerDansCollection(leaApresProposition, { ...echange, statut: 'refusee' })).toEqual(lea);
  });

  it('refuse de mettre de côté ou d’accepter sans la carte', () => {
    expect(mettreDeCote(tom, kampHolo)).toBeNull();
    expect(accepterDansCollection({}, echange)).toBeNull();
  });
});

describe('rangerEchanges', () => {
  it('sépare les propositions reçues, envoyées et à terminer', () => {
    const acceptee = { ...echange, id: 'e2', statut: 'acceptee' as const };
    const recue = { ...echange, id: 'e3', de: 'tom', a: 'lea' };
    expect(rangerEchanges([echange, acceptee, recue], 'lea')).toEqual({
      recus: [recue],
      envoyes: [echange],
      aTerminer: [acceptee],
    });
    expect(rangerEchanges([echange, acceptee], 'tom').recus).toEqual([echange]);
  });
});
