import { useIsFocused } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { ReactNode } from 'react';
import { ColorValue, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmisProvider } from '../../amis/AmisProvider';
import { BoostersProvider } from '../../boosters/BoostersProvider';
import { useCartesEnLigne } from '../../cartesEnLigne/CartesEnLigneProvider';
import { CollectionProvider } from '../../collection/CollectionProvider';
import { BandeauJeu } from '../../components/BandeauJeu';
import { BarreOnglets } from '../../components/BarreOnglets';
import { PleinEcranProvider } from '../../components/PleinEcran';
import { PrechargementOnglets } from '../../components/PrechargementOnglets';
import { SuccesAutomatiques } from '../../components/Succes';
import { FondEtoile } from '../../components/ui';
import { DecksProvider } from '../../decks/DecksProvider';
import { DefiProvider } from '../../defi/DefiProvider';
import { HistoriqueProvider } from '../../historique/HistoriqueProvider';
import { EchangesProvider } from '../../echanges/EchangesProvider';
import { NotificationsProvider, useNotifications } from '../../notifications/NotificationsProvider';
import { PartiesEnLigneProvider } from '../../partiesEnLigne/PartiesEnLigneProvider';
import { ProfilProvider } from '../../profil/ProfilProvider';
import { QuetesProvider } from '../../quetes/QuetesProvider';
import { SuccesProvider } from '../../succes/SuccesProvider';

// Icône d'onglet ; l'onglet actif a son icône dorée qui brille.
function icone(symbole: string) {
  function Icone({ color, focused }: { color: ColorValue; focused: boolean }) {
    return (
      <Text style={[{ color, fontSize: 18, lineHeight: 22, fontWeight: '700' }, focused && styles.iconeActive]}>
        {symbole}
      </Text>
    );
  }
  return Icone;
}

export default function OngletsLayout() {
  // Rien n'est affiché avant que les cartes du jeu soient choisies (écran d'accueil par-dessus).
  const { pret } = useCartesEnLigne();
  if (!pret) return null;
  return (
    <CollectionProvider>
      <BoostersProvider>
        <QuetesProvider>
          <DefiProvider>
            <HistoriqueProvider>
              <SuccesProvider>
                <DecksProvider>
                  <ProfilProvider>
                    <AmisProvider>
                      <EchangesProvider>
                        <PartiesEnLigneProvider>
                          <NotificationsProvider>
                            <PleinEcranProvider>
                              <Onglets />
                            </PleinEcranProvider>
                          </NotificationsProvider>
                        </PartiesEnLigneProvider>
                      </EchangesProvider>
                    </AmisProvider>
                  </ProfilProvider>
                </DecksProvider>
              </SuccesProvider>
            </HistoriqueProvider>
          </DefiProvider>
        </QuetesProvider>
      </BoostersProvider>
    </CollectionProvider>
  );
}

// Sur le web, les onglets déjà ouverts restent affichés derrière l'onglet choisi ; leur fond est
// transparent (le ciel étoilé est peint une seule fois), ils se verraient donc au travers. On les
// rend invisibles sans les retirer de la page, pour qu'ils gardent leur place (défilement).
function SceneOnglet({ children }: { children: ReactNode }) {
  const visible = useIsFocused();
  return (
    <View style={[styles.scene, !visible && styles.sceneCachee]} aria-hidden={!visible}>
      {children}
    </View>
  );
}

// Onglets de l'application, et bannière des succès débloqués par-dessus. Le ciel étoilé du
// fichier Figma est derrière tout ; la barre (`BarreOnglets`) flotte en bas et chaque onglet porte une pastille quand quelque chose l'attend
// (boosters à ouvrir, nouvelles cartes, défi du jour, quêtes à récupérer, amis et succès).
function Onglets() {
  const { pastilles } = useNotifications();
  const insets = useSafeAreaInsets();
  return (
    <FondEtoile>
      <PrechargementOnglets />
      <BandeauJeu />
      {/* Le bandeau prend déjà la place de l'encoche : les écrans n'ont plus à la laisser. */}
      <SafeAreaInsetsContext.Provider value={{ ...insets, top: 0 }}>
        <Tabs
          tabBar={(props) => <BarreOnglets {...props} />}
          screenLayout={({ children }) => <SceneOnglet>{children}</SceneOnglet>}
          screenOptions={{
            headerShown: false,
            sceneStyle: { backgroundColor: 'transparent' },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{ title: 'Boosters', tabBarIcon: icone('✦'), tabBarBadge: pastilles.boosters }}
          />
          <Tabs.Screen
            name="collection"
            options={{ title: 'Collection', tabBarIcon: icone('▦'), tabBarBadge: pastilles.collection }}
          />
          <Tabs.Screen name="combat" options={{ title: 'Combat', tabBarIcon: icone('⚔'), tabBarBadge: pastilles.combat }} />
          <Tabs.Screen name="quetes" options={{ title: 'Quêtes', tabBarIcon: icone('★'), tabBarBadge: pastilles.quetes }} />
          <Tabs.Screen name="compte" options={{ title: 'Compte', tabBarIcon: icone('☺'), tabBarBadge: pastilles.compte }} />
          {/* Écran ouvert depuis la Collection, sans bouton dans la barre d'onglets. */}
          <Tabs.Screen name="decks" options={{ title: 'Decks', href: null }} />
          {/* Profil d'un ami, ouvert depuis l'onglet Compte. */}
          <Tabs.Screen name="ami" options={{ title: 'Ami', href: null }} />
          {/* Retours des joueurs, pour les admins, ouvert depuis l'onglet Compte. */}
          <Tabs.Screen name="retours" options={{ title: 'Retours', href: null }} />
          {/* Éditeur de cartes, pour les admins, ouvert depuis l'onglet Compte. */}
          <Tabs.Screen name="editeur" options={{ title: 'Cartes', href: null }} />
          {/* Invités du jeu en ligne, pour les admins, ouvert depuis l'onglet Compte. */}
          <Tabs.Screen name="invites" options={{ title: 'Invités', href: null }} />
        </Tabs>
      </SafeAreaInsetsContext.Provider>
      <SuccesAutomatiques />
    </FondEtoile>
  );
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
  },
  // visibility plutôt qu'opacity: 0 : le navigateur ne peint plus du tout l'onglet caché (une
  // Collection de 60 cartes derrière l'accueil coûtait à chaque image), il garde sa place.
  sceneCachee: {
    visibility: 'hidden',
    pointerEvents: 'none',
  } as object,
  iconeActive: {
    textShadowColor: 'rgba(245,217,138,0.45)',
    textShadowRadius: 4,
  },
});
