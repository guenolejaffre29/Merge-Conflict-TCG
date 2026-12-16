import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as DegradeSvg, Path, Rect, Stop } from 'react-native-svg';

import { couleurs } from '../../theme/theme';

export type IconeStat =
  | 'booster'
  | 'tokens'
  | 'cartes'
  | 'exemplaires'
  | 'quetes'
  | 'succes'
  | 'parties'
  | 'victoires'
  | 'record'
  | 'defis'
  | 'serie'
  | 'decks'
  | 'profil';
// Petits logos en couleur des chiffres de l'accueil et du Compte, à la manière d'Hémicycle.
export function LogoStat({ icone, taille = 26 }: { icone: IconeStat; taille?: number }) {
  return (
    <Svg width={taille} height={taille} viewBox="0 0 24 24">
      <Dessin icone={icone} />
    </Svg>
  );
}

function Dessin({ icone }: { icone: IconeStat }) {
  switch (icone) {
    case 'booster':
      return (
        <>
          <Defs>
            <DegradeSvg id="sachet" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#B65AE0" />
              <Stop offset="1" stopColor="#4A1A66" />
            </DegradeSvg>
          </Defs>
          <Path d="M5 3.5 L6.5 2.5 L8 3.5 L9.5 2.5 L11 3.5 L12.5 2.5 L14 3.5 L15.5 2.5 L17 3.5 L18.5 2.5 L19 3 V21 L17.5 22 L16 21 L14.5 22 L13 21 L11.5 22 L10 21 L8.5 22 L7 21 L5.5 22 L5 21.5 Z" fill="url(#sachet)" />
          <Rect x="5" y="5.5" width="14" height="1.2" fill="#F5D98A" opacity={0.8} />
          <Rect x="5" y="18.3" width="14" height="1.2" fill="#F5D98A" opacity={0.8} />
          <Path d="M12 8.6 L13.3 11.3 L16.2 11.6 L14 13.6 L14.7 16.4 L12 14.9 L9.3 16.4 L10 13.6 L7.8 11.6 L10.7 11.3 Z" fill="#F5D98A" />
        </>
      );
    case 'tokens':
      // Token Claude : jeton crème bordé d'orange, étoile de rayons orange au centre.
      return (
        <>
          <Circle cx="12" cy="12" r="10.5" fill="#B4543A" />
          <Circle cx="12" cy="12" r="9.3" fill="#F4EDE4" />
          <Circle cx="12" cy="12" r="8.2" fill="none" stroke="#D97757" strokeWidth={0.8} opacity={0.6} />
          <Path d="M12 12 L12.0 5.8" stroke="#D97757" strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M12 12 L14.94 7.95" stroke="#D97757" strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M12 12 L17.9 10.08" stroke="#D97757" strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M12 12 L16.76 13.55" stroke="#D97757" strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M12 12 L15.64 17.02" stroke="#D97757" strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M12 12 L12.0 17.0" stroke="#D97757" strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M12 12 L8.36 17.02" stroke="#D97757" strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M12 12 L7.24 13.55" stroke="#D97757" strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M12 12 L6.1 10.08" stroke="#D97757" strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M12 12 L9.06 7.95" stroke="#D97757" strokeWidth={1.7} strokeLinecap="round" />
          <Circle cx="12" cy="12" r="1.3" fill="#D97757" />
        </>
      );
    case 'cartes':
      return (
        <>
          <Rect x="3" y="5" width="11" height="15" rx="2" fill="#6E5A86" transform="rotate(-12 8.5 12.5)" />
          <Rect x="9" y="4" width="11" height="15" rx="2" fill="#E6DCEE" transform="rotate(10 14.5 11.5)" />
          <Rect x="11" y="6.5" width="7" height="6" rx="1" fill="#8B3FB2" transform="rotate(10 14.5 11.5)" />
        </>
      );
    case 'exemplaires':
      return (
        <>
          <Rect x="8" y="2.5" width="12" height="15" rx="2" fill="#5A3C78" />
          <Rect x="6" y="4.5" width="12" height="15" rx="2" fill="#8B6AAE" />
          <Rect x="4" y="6.5" width="12" height="15" rx="2" fill="#E6DCEE" />
          <Path d="M10 10.5 L11 13 L13.5 13.2 L11.6 14.8 L12.2 17.3 L10 16 L7.8 17.3 L8.4 14.8 L6.5 13.2 L9 13 Z" fill="#8B3FB2" />
        </>
      );
    case 'quetes':
      return (
        <>
          <Rect x="4.5" y="3" width="15" height="18.5" rx="2.5" fill="#E6DCEE" />
          <Rect x="8.5" y="1.5" width="7" height="3.5" rx="1.2" fill="#8B3FB2" />
          <Path d="M7.5 10 L9 11.5 L11.5 8.8" stroke="#4DB37A" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Rect x="12.5" y="9.3" width="4.5" height="1.6" rx="0.8" fill="#9C8AAE" />
          <Path d="M7.5 15.5 L9 17 L11.5 14.3" stroke="#4DB37A" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Rect x="12.5" y="14.8" width="4.5" height="1.6" rx="0.8" fill="#9C8AAE" />
        </>
      );
    case 'succes':
      return (
        <>
          <Defs>
            <DegradeSvg id="coupe" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFF1B5" />
              <Stop offset="1" stopColor="#D8A93B" />
            </DegradeSvg>
          </Defs>
          <Path d="M6.5 5 H3.5 V7.5 C3.5 10 5.5 11.5 7.5 11.5 M17.5 5 H20.5 V7.5 C20.5 10 18.5 11.5 16.5 11.5" stroke="#D8A93B" strokeWidth={1.6} fill="none" />
          <Path d="M6 3 H18 V9 C18 12.5 15.5 15 12 15 C8.5 15 6 12.5 6 9 Z" fill="url(#coupe)" />
          <Rect x="10.8" y="14.5" width="2.4" height="3.5" fill="#B8862A" />
          <Rect x="7.5" y="18" width="9" height="3" rx="1" fill="#8E6618" />
          <Circle cx="12" cy="8.5" r="2" fill="#FFFBEA" opacity={0.85} />
        </>
      );
    case 'parties':
      return (
        <>
          <Path d="M4 3 L6.5 3 L15 11.5 L13.5 13 L4 4.5 Z" fill="#E6DCEE" />
          <Path d="M20 3 L17.5 3 L9 11.5 L10.5 13 L20 4.5 Z" fill="#C9B8DA" />
          <Path d="M11.5 14.5 L14 12 L16 14 L13.5 16.5 Z" fill="#8B3FB2" />
          <Path d="M12.5 14.5 L10 12 L8 14 L10.5 16.5 Z" fill="#8B3FB2" />
          <Path d="M14.5 16 L18.5 20 L20 18.5 L16 14.5 Z" fill="#D8A93B" />
          <Path d="M9.5 16 L5.5 20 L4 18.5 L8 14.5 Z" fill="#D8A93B" />
        </>
      );
    case 'victoires':
      return (
        <>
          <Defs>
            <DegradeSvg id="couronne" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFF1B5" />
              <Stop offset="1" stopColor="#D8A93B" />
            </DegradeSvg>
          </Defs>
          <Path d="M3 8 L7.5 12 L12 4.5 L16.5 12 L21 8 L19 18 H5 Z" fill="url(#couronne)" />
          <Rect x="5" y="18.5" width="14" height="2.5" rx="1" fill="#8E6618" />
          <Circle cx="12" cy="14" r="1.6" fill="#D0445C" />
          <Circle cx="8" cy="15" r="1.1" fill="#8B3FB2" />
          <Circle cx="16" cy="15" r="1.1" fill="#8B3FB2" />
        </>
      );
    case 'record':
      return (
        <>
          <Path d="M12 2 C13 6 18 8 18 14 A6 6 0 0 1 6 14 C6 10.5 8.5 9 9 6 C10.5 7.5 11 9 11 10 C12.5 8 12.5 5 12 2 Z" fill="#E8743B" />
          <Path d="M12 11 C13 13 15 14 15 16.5 A3 3 0 0 1 9 16.5 C9 14.5 10.5 13.5 12 11 Z" fill="#F5D98A" />
        </>
      );
    case 'defis':
      return (
        <>
          <Circle cx="12" cy="12" r="9.5" fill="#E6DCEE" />
          <Circle cx="12" cy="12" r="6.5" fill="#8B3FB2" />
          <Circle cx="12" cy="12" r="3.5" fill="#E6DCEE" />
          <Circle cx="12" cy="12" r="1.5" fill="#D0445C" />
        </>
      );
    case 'serie':
      return (
        <>
          <Rect x="3" y="4.5" width="18" height="17" rx="2.5" fill="#E6DCEE" />
          <Rect x="3" y="4.5" width="18" height="5" rx="2.5" fill="#8B3FB2" />
          <Rect x="3" y="7.5" width="18" height="2" fill="#8B3FB2" />
          <Rect x="7" y="2.5" width="2" height="4" rx="1" fill="#5A3C78" />
          <Rect x="15" y="2.5" width="2" height="4" rx="1" fill="#5A3C78" />
          <Path d="M12 11 C12.6 13 15 14 15 16.3 A3 3 0 0 1 9 16.3 C9 14.8 10.3 14 10.6 12.6 C11.3 13.4 11.6 14 11.6 14.5 C12.4 13.5 12.4 12.3 12 11 Z" fill="#E8743B" />
        </>
      );
    case 'profil':
      return (
        <>
          <Circle cx="12" cy="12" r="10" fill="#8B3FB2" />
          <Circle cx="12" cy="9.5" r="3.6" fill="#E6DCEE" />
          <Path d="M5.6 18.6 C6.8 15.6 9.2 14.2 12 14.2 C14.8 14.2 17.2 15.6 18.4 18.6 C16.7 20.4 14.5 21.5 12 21.5 C9.5 21.5 7.3 20.4 5.6 18.6 Z" fill="#E6DCEE" />
          <Circle cx="12" cy="12" r="10" fill="none" stroke="#D8A93B" strokeWidth={1.2} />
        </>
      );
    case 'decks':
      return (
        <>
          <Rect x="4" y="6" width="16" height="15.5" rx="2" fill="#5A3C78" />
          <Rect x="6.5" y="2.5" width="11" height="6" rx="1.2" fill="#E6DCEE" />
          <Rect x="4" y="9" width="16" height="12.5" rx="2" fill="#8B3FB2" />
          <Path d="M12 11.5 L13.1 13.8 L15.6 14.1 L13.8 15.8 L14.2 18.3 L12 17.1 L9.8 18.3 L10.2 15.8 L8.4 14.1 L10.9 13.8 Z" fill="#F5D98A" />
        </>
      );
  }
}

export type PastilleChiffre = {
  icone: IconeStat;
  valeur: string | number;
  total?: string | number;
  titre: string;
  or?: boolean;
};

// Chiffre en pilule (Hémicycle) : petit logo, chiffre en gras, total plus pâle, intitulé
// en petites capitales sous le chiffre.
// `petite` : version téléphone, sans intitulé (le nom reste pour les lecteurs d'écran), pour
// que toutes tiennent sur une ligne et que le sachet reste l'élément principal.
// `serree` : encore plus petite, pour les téléphones de moins de 380 px de large.
export function PastilleStat({
  chiffre,
  petite = false,
  serree = false,
}: {
  chiffre: PastilleChiffre;
  petite?: boolean;
  serree?: boolean;
}) {
  const texte = `${chiffre.titre} : ${chiffre.valeur}${chiffre.total !== undefined ? ` sur ${chiffre.total}` : ''}`;
  return (
    <View
      style={[styles.pastille, petite && styles.pastillePetite, serree && styles.pastilleSerree, chiffre.or && styles.pastilleOr]}
      accessible
      accessibilityLabel={texte}
    >
      <LogoStat icone={chiffre.icone} taille={serree ? 15 : petite ? 18 : 28} />
      <View>
        <Text>
          <Text style={[styles.valeur, petite && styles.valeurPetite, serree && styles.valeurSerree, chiffre.or && styles.valeurOr]}>{chiffre.valeur}</Text>
          {chiffre.total !== undefined ? (
            <Text style={[styles.total, petite && styles.totalPetit, serree && styles.totalSerre]}> / {chiffre.total}</Text>
          ) : null}
        </Text>
        {petite ? null : <Text style={styles.titre}>{chiffre.titre}</Text>}
      </View>
    </View>
  );
}

// `aGauche` : rangée alignée à gauche, sous un titre de section (Compte) ; centrée sinon (accueil).
export function RangeePastilles({
  chiffres,
  aGauche = false,
  petites = false,
  debord = 0,
}: {
  chiffres: PastilleChiffre[];
  aGauche?: boolean;
  petites?: boolean;
  // Pixels dont la rangée peut dépasser de chaque côté de la colonne de l'écran (accueil sur PC).
  debord?: number;
}) {
  const { width } = useWindowDimensions();
  const serrees = petites && width < 380;
  return (
    <View
      style={[
        styles.rangee,
        petites && styles.rangeePetite,
        aGauche && styles.rangeeAGauche,
        debord > 0 && { marginHorizontal: -debord },
      ]}
    >
      {chiffres.map((c) => (
        <PastilleStat key={c.titre} chiffre={c} petite={petites} serree={serrees} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rangee: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  rangeePetite: {
    gap: 6,
    flexWrap: 'nowrap',
  },
  rangeeAGauche: {
    justifyContent: 'flex-start',
  },
  pastille: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingLeft: 12,
    paddingRight: 15,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(230,220,238,0.16)',
    backgroundColor: 'rgba(22,9,32,0.72)',
  },
  pastillePetite: {
    gap: 5,
    paddingLeft: 8,
    paddingRight: 10,
    paddingVertical: 5,
  },
  pastilleSerree: {
    gap: 4,
    paddingLeft: 6,
    paddingRight: 8,
    paddingVertical: 4,
  },
  pastilleOr: {
    borderColor: couleurs.bordOr,
    backgroundColor: 'rgba(42,20,36,0.85)',
  },
  valeur: {
    color: couleurs.texte,
    fontSize: 22,
    fontWeight: '800',
  },
  valeurPetite: {
    fontSize: 14,
  },
  valeurSerree: {
    fontSize: 12,
  },
  valeurOr: {
    color: couleurs.orClair,
  },
  total: {
    color: couleurs.texteDoux,
    fontSize: 17,
    fontWeight: '700',
    opacity: 0.7,
  },
  totalPetit: {
    fontSize: 11,
  },
  totalSerre: {
    fontSize: 9,
  },
  titre: {
    color: couleurs.texteDoux,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: -1,
  },
});
