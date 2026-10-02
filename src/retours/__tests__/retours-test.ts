import {
  decrireAppareil,
  LONGUEUR_MAX_TEXTE,
  lireRetour,
  nomNavigateur,
  preparerRetour,
  raisonRefusRetour,
  Retour,
  trierRetours,
} from '../retours';

describe('retours des joueurs', () => {
  it('refuse un message vide ou trop long', () => {
    expect(raisonRefusRetour('   ')).toBe('Écris ton message avant de l’envoyer.');
    expect(raisonRefusRetour('x'.repeat(LONGUEUR_MAX_TEXTE + 1))).toContain('2000');
    expect(raisonRefusRetour('  La pioche ne marche plus  ')).toBeNull();
  });

  it('nettoie le texte et raccourcit le contexte', () => {
    const retour = preparerRetour({
      type: 'bug',
      texte: '  La pioche ne marche plus \n',
      onglet: '/combat',
      version: '1.0.0',
      appareil: 'a'.repeat(500),
      uid: null,
      pseudo: 'p'.repeat(100),
    });
    expect(retour.texte).toBe('La pioche ne marche plus');
    expect(retour.appareil).toHaveLength(200);
    expect(retour.pseudo).toHaveLength(40);
  });

  it('décrit l’appareil', () => {
    expect(decrireAppareil({ os: 'android', version: 34, modele: 'Pixel 8', largeur: 411.4, hauteur: 914 })).toBe(
      'Android 34 · Pixel 8 · 411 × 914',
    );
    expect(decrireAppareil({ os: 'web', version: '', navigateur: 'Firefox 131', largeur: 1280, hauteur: 720 })).toBe(
      'Web · Firefox 131 · 1280 × 720',
    );
    expect(nomNavigateur('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36')).toBe(
      'Chrome 140',
    );
    expect(nomNavigateur('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1')).toBe(
      'Safari 18',
    );
    expect(nomNavigateur('robot')).toBeNull();
  });

  it('relit un retour et ignore ce qui est abîmé', () => {
    const cree = { toMillis: () => 1000 };
    expect(lireRetour('a', { type: 'idee', texte: 'Plus de profs', onglet: '/', cree, lu: true })).toEqual({
      id: 'a',
      type: 'idee',
      texte: 'Plus de profs',
      onglet: '/',
      version: '',
      appareil: '',
      uid: null,
      pseudo: null,
      date: 1000,
      lu: true,
    });
    expect(lireRetour('b', { type: 'spam', texte: 'x' })).toBeNull();
    expect(lireRetour('c', null)).toBeNull();
  });

  it('range les plus récents en premier, ceux en cours d’envoi tout en haut', () => {
    const retour = (id: string, date: number | null) => ({ id, date }) as Retour;
    expect(trierRetours([retour('vieux', 1), retour('envoi', null), retour('recent', 5)]).map((r) => r.id)).toEqual([
      'envoi',
      'recent',
      'vieux',
    ]);
  });
});
