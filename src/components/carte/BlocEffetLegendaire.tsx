import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { couleurs } from '../../theme/theme';
import { blocEffetLegendaire, GAUCHE_BLOC, LARGEUR_BLOC, LARGEUR_FIGMA, TEXTES_FIGMA as T } from './dispositionsFigma';
import { InfosCarte } from './infosCarte';

const CADRE = 18;
const OR_PASTILLE = ['#FFF3C2', '#F0C75A', '#B88322'] as const;
const OMBRE = { textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 };

// Bloc de l'effet d'une carte Légendaire, placé et écrit comme dans le fichier Figma (page
// « Légendaire », dispositionsFigma.ts), par-dessus l'illustration : ces cartes n'ont pas de
// cadre d'effet, et GornSoup en a déplacé certaines à la main.
export function BlocEffetLegendaire({ carte, largeur }: { carte: InfosCarte; largeur: number }) {
  const k = largeur / LARGEUR_FIGMA;
  const bloc = blocEffetLegendaire(carte.id);
  const citation = carte.description ? (
    <Text style={[styles.citation, { fontSize: T.citation * k, lineHeight: T.citation * 1.25 * k }]} numberOfLines={2}>
      « {carte.description} »
    </Text>
  ) : null;
  return (
    <View
      pointerEvents="none"
      // Le bloc est posé dans le fond de la carte, qui commence après le cadre (18 dans Figma).
      style={[styles.bloc, { left: (GAUCHE_BLOC - CADRE) * k, top: (bloc.haut - CADRE) * k, width: LARGEUR_BLOC * k }]}
    >
      {carte.texte ? (
        <>
          <View style={[styles.titre, { left: bloc.titre.x * k, top: bloc.titre.y * k, height: 29 * k, gap: 12 * k }]}>
            <LinearGradient
              colors={OR_PASTILLE}
              style={{ borderRadius: 5 * k, paddingHorizontal: 10 * k, paddingVertical: 4 * k }}
            >
              <Text style={[styles.pastille, { fontSize: T.pastille * k, lineHeight: 13 * k, letterSpacing: 1.5 * k }]}>
                EFFET
              </Text>
            </LinearGradient>
            {carte.etiquette ? (
              <Text style={[styles.nomEffet, { fontSize: T.titre * k, lineHeight: 29 * k }]} numberOfLines={1}>
                {carte.etiquette}
              </Text>
            ) : null}
          </View>
          {/* Texte, puis séparateur et citation 14 plus bas chacun, sur 494 de large depuis x 26. */}
          <View style={{ position: 'absolute', left: 26 * k, width: 494 * k, top: bloc.texte.y * k, gap: T.ecart * k }}>
            <Text
              style={[
                styles.texte,
                {
                  fontSize: T.texte * k,
                  lineHeight: T.interligne * k,
                  marginLeft: (bloc.texte.x - 26) * k,
                  width: bloc.texte.largeur * k,
                },
              ]}
              numberOfLines={4}
            >
              {carte.texte}
            </Text>
            {citation ? <View style={[styles.separateur, { height: 2 * k }]} /> : null}
            {citation}
          </View>
        </>
      ) : (
        <View style={{ position: 'absolute', left: 26 * k, right: 26 * k, top: 73 * k }}>{citation}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: {
    position: 'absolute',
    height: 0,
  },
  titre: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
  },
  pastille: {
    fontWeight: '700',
    color: '#2E0A2A',
  },
  nomEffet: {
    fontWeight: '700',
    color: couleurs.orClair,
    ...OMBRE,
  },
  texte: {
    color: '#F3E9D6',
    ...OMBRE,
  },
  separateur: {
    backgroundColor: 'rgba(227,179,71,0.45)',
  },
  citation: {
    fontStyle: 'italic',
    color: '#CDB894',
    ...OMBRE,
  },
});
