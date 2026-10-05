import { Invite, lireInvite, normaliserAdresse, raisonRefusInvite, trierInvites } from '../invitations';

describe('invitations', () => {
  it('range l’adresse en minuscules, sans espaces', () => {
    expect(normaliserAdresse('  Lea.Martin@Gmail.com ')).toBe('lea.martin@gmail.com');
  });

  it('refuse une adresse vide, mal formée ou déjà invitée', () => {
    const deja: Invite[] = [{ adresse: 'lea@gmail.com', date: null }];
    expect(raisonRefusInvite('  ', deja)).toBe('Écris l’adresse Gmail de la personne à inviter.');
    expect(raisonRefusInvite('lea', deja)).toBe('Cette adresse ne ressemble pas à une adresse mail.');
    expect(raisonRefusInvite('lea@gmail', deja)).toBe('Cette adresse ne ressemble pas à une adresse mail.');
    expect(raisonRefusInvite('le a@gmail.com', deja)).toBe('Cette adresse ne ressemble pas à une adresse mail.');
    expect(raisonRefusInvite('a/b@gmail.com', deja)).toBe('Cette adresse ne ressemble pas à une adresse mail.');
    expect(raisonRefusInvite('LEA@gmail.com', deja)).toBe('Cette adresse est déjà invitée.');
    expect(raisonRefusInvite('tom.dupont+jeu@etu.univ-nantes.fr', deja)).toBeNull();
  });

  it('relit un invité, avec ou sans date', () => {
    expect(lireInvite('lea@gmail.com', { ajoute: { toMillis: () => 42 }, par: 'MITY' })).toEqual({
      adresse: 'lea@gmail.com',
      date: 42,
    });
    // Ajouté à la main dans la console, sans champ.
    expect(lireInvite('tom@gmail.com', {})).toEqual({ adresse: 'tom@gmail.com', date: null });
  });

  it('met les plus récents en haut et ceux de la console à la fin', () => {
    const tries = trierInvites([
      { adresse: 'zoe@gmail.com', date: null },
      { adresse: 'ancien@gmail.com', date: 1 },
      { adresse: 'abel@gmail.com', date: null },
      { adresse: 'recent@gmail.com', date: 5 },
    ]);
    expect(tries.map((i) => i.adresse)).toEqual(['recent@gmail.com', 'ancien@gmail.com', 'abel@gmail.com', 'zoe@gmail.com']);
  });
});
