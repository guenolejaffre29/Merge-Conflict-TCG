import { Action } from '../../../combat/partie';
import { actionsDuGeste, gestesPossibles } from '../gestes';

const actions: Action[] = [
  { type: 'avancer', carte: 'x', place: 0 },
  { type: 'avancer', carte: 'x', place: 2 },
  { type: 'attaquer', carte: 'x', cible: 'y' },
  { type: 'effet', carte: 'x', cible: 'y' },
];

describe('gestes', () => {
  it('propose se déplacer, attaquer et jouer l’effet, dans cet ordre', () => {
    expect(gestesPossibles([...actions].reverse())).toEqual(['deplacer', 'attaquer', 'effet']);
    expect(gestesPossibles([{ type: 'finir_tour' }])).toEqual([]);
  });

  it('sans geste choisi, vise les places et les attaques mais pas l’effet', () => {
    const { parCible } = actionsDuGeste(actions, null, new Set(['y']));
    expect([...parCible.keys()]).toEqual(['place:0', 'place:2', 'y']);
    expect(parCible.get('y')).toEqual([{ type: 'attaquer', carte: 'x', cible: 'y' }]);
  });

  it('avec l’effet choisi, la même carte devient la cible de l’effet', () => {
    const { parCible } = actionsDuGeste(actions, 'effet', new Set(['y']));
    expect(parCible.get('y')).toEqual([{ type: 'effet', carte: 'x', cible: 'y' }]);
    expect(parCible.size).toBe(1);
  });
});
