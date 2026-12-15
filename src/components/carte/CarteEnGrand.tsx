import { ReactNode, useMemo, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Bouton, Texte } from '../ui';
import { CarteInclinable } from './CarteInclinable';
import { CarteVisuelle, FORMAT_CARTE } from './CarteVisuelle';
import { CarteMontree, ContexteCarteEnGrand } from './contexteCarteEnGrand';

// Une carte en grand par-dessus tout l'écran, ouverte d'un clic droit sur n'importe quelle carte
// (CarteVisuelle), d'un appui long en combat ou d'un toucher dans la Collection. On la ferme en
// touchant à côté, avec « Fermer », Échap ou un nouveau clic droit.
export function CarteEnGrandProvider({ children }: { children: ReactNode }) {
  const [montree, setMontree] = useState<CarteMontree | null>(null);
  // Chaque ouverture recrée la fenêtre : sur le web, une fenêtre (Modal) se met par-dessus celles
  // créées avant elle. Sans ça, la carte en grand restait cachée derrière l'ouverture des boosters.
  const [ouverture, setOuverture] = useState(0);
  const { width, height } = useWindowDimensions();
  const valeur = useMemo(
    () => ({
      montrer: (carte: CarteMontree) => {
        setOuverture((n) => n + 1);
        setMontree(carte);
      },
    }),
    [],
  );
  const fermer = () => setMontree(null);
  const largeur = Math.min(440, width - 48, (height - 150) / FORMAT_CARTE);
  // Clic droit sur le voile : il ferme au lieu d'ouvrir le menu du navigateur.
  const clicDroit =
    Platform.OS === 'web'
      ? {
          onContextMenu: (e: { preventDefault: () => void }) => {
            e.preventDefault();
            fermer();
          },
        }
      : {};

  return (
    <ContexteCarteEnGrand.Provider value={valeur}>
      {children}
      <Modal key={ouverture} visible={montree !== null} transparent animationType="fade" onRequestClose={fermer}>
        <Pressable style={styles.voile} onPress={fermer} accessibilityLabel="Fermer" {...clicDroit}>
          {montree ? (
            <View style={styles.zoom}>
              {/* La carte garde le toucher pour elle : la toucher l'incline sans fermer le zoom. */}
              <View onStartShouldSetResponder={() => true}>
                <CarteInclinable rarete={montree.rarete} largeur={largeur} angle={18} suivreLeDoigt>
                  <CarteVisuelle carte={montree.carte} rarete={montree.rarete} largeur={largeur} agrandissable={false} />
                </CarteInclinable>
              </View>
              {montree.legende ? <Texte>{montree.legende}</Texte> : null}
              <Bouton titre="Fermer" variante="discret" onPress={fermer} />
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </ContexteCarteEnGrand.Provider>
  );
}

const styles = StyleSheet.create({
  voile: {
    flex: 1,
    backgroundColor: 'rgba(10,4,14,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  zoom: {
    alignItems: 'center',
    gap: 12,
  },
});
