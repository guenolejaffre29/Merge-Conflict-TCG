// Cartes exposées d'un joueur (vitrine du Compte et de la page d'un ami).

import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { CarteExposee } from '../profil/profil';
import { CarteVisuelle } from './carte/CarteVisuelle';
import { infosCarte } from './carte/infosCarte';
import { Panneau, Texte } from './ui';

export function Vitrine({ cartes, vide = 'Aucune carte exposée.' }: { cartes: CarteExposee[]; vide?: string }) {
  const { width } = useWindowDimensions();
  const largeur = Math.min(130, (Math.min(width, 900) - 32 - 28 - 2 * 10) / 3);
  return (
    <Panneau or>
      {cartes.length === 0 ? <Texte doux>{vide}</Texte> : null}
      <View style={styles.vitrine}>
        {cartes.map((c) => {
          const infos = infosCarte(c.idCarte);
          return infos ? (
            <CarteVisuelle key={`${c.idCarte}/${c.rarete}`} carte={infos} rarete={c.rarete} largeur={largeur} miniature />
          ) : null;
        })}
      </View>
    </Panneau>
  );
}

const styles = StyleSheet.create({
  vitrine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
});
