import { Action } from '../../../combat/partie';
import { CLE_MOYENNE, cleCible, clePlace, rangerActions } from '../cibles';

describe('cibles', () => {
  it('donne la cible de chaque action', () => {
    expect(cleCible({ type: 'attaquer', carte: 'a', cible: 'moyenne' })).toBe(CLE_MOYENNE);
    expect(cleCible({ type: 'attaquer', carte: 'a', cible: 'b' })).toBe('b');
    expect(cleCible({ type: 'avancer', carte: 'a', place: 2 })).toBe(clePlace(2));
    expect(cleCible({ type: 'effet', carte: 'a', cible: 'c' })).toBe('c');
    expect(cleCible({ type: 'sort', carte: 'a' })).toBeNull();
    expect(cleCible({ type: 'poser', carte: 'a' })).toBeNull();
  });

  it('range les actions par cible et garde les autres en boutons', () => {
    const actions: Action[] = [
      { type: 'attaquer', carte: 'a', cible: 'b' },
      { type: 'effet', carte: 'a', cible: 'b' },
      { type: 'attaquer', carte: 'a', cible: 'moyenne' },
      { type: 'avancer', carte: 'a', place: 0 },
      { type: 'effet', carte: 'a' },
      { type: 'sort', carte: 'a', cible: 'cachee' },
    ];
    const { parCible, enBoutons } = rangerActions(actions, new Set(['b']));
    expect(parCible.get('b')).toHaveLength(2);
    expect(parCible.get(CLE_MOYENNE)).toHaveLength(1);
    expect(parCible.get(clePlace(0))).toHaveLength(1);
    expect(enBoutons).toEqual([
      { type: 'effet', carte: 'a' },
      { type: 'sort', carte: 'a', cible: 'cachee' },
    ]);
  });
});
