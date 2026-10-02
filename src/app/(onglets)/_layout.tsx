import { Tabs } from 'expo-router/js-tabs';
import { ColorValue, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmisProvider } from '../../amis/AmisProvider';
import { BoostersProvider } from '../../boosters/BoostersProvider';
import { useCartesEnLigne } from '../../cartesEnLigne/CartesEnLigneProvider';
import { CollectionProvider } from '../../collection/CollectionProvider';
import { BandeauJeu } from '../../components/BandeauJeu';
import { PleinEcranProvider, usePleinEcran } from '../../components/PleinEcran';
import { SuccesAutomatiques } from '../../components/Succes';
import { DecksProvider } from '../../decks/DecksProvider';
import { DefiProvider } from '../../defi/DefiProvider';
import { HistoriqueProvider } from '../../historique/HistoriqueProvider';
import { EchangesProvider } from '../../echanges/EchangesProvider';
import { CompteProvider } from '../../enLigne/CompteProvider';
import { NotificationsProvider, useNotifications } from '../../notifications/NotificationsProvider';
import { ProfilProvider } from '../../profil/ProfilProvider';
import { QuetesProvider } from '../../quetes/QuetesProvider';
import { ReglagesProvider } from '../../sons/ReglagesProvider';
import { SuccesProvider } from '../../succes/SuccesProvider';
import { couleurs } from '../../theme/theme';

// Icône d'onglet ; l'onglet actif a son icône dorée qui brille.
function icone(symbole: string) {
  function Icone({ color, focused }: { color: ColorValue; focused: boolean }) {
    return (
      <Text style={[{ color, fontSize: 20, lineHeight: 24 }, focused && styles.iconeActive]}>{symbole}</Text>
    );
  }
  return Icone;
}

export default function OngletsLayout() {
  // Rien n'est affiché avant que les cartes du jeu soient choisies (écran d'accueil par-dessus).
  const { pret } = useCartesEnLigne();
  if (!pret) return null;
  return (
    <ReglagesProvider>
      <CompteProvider>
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
                            <NotificationsProvider>
                              <PleinEcranProvider>
                                <Onglets />
                              </PleinEcranProvider>
                            </NotificationsProvider>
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
      </CompteProvider>
    </ReglagesProvider>
  );
}

// Onglets de l'application, et bannière des succès débloqués par-dessus. La barre flotte en bas,
// comme sur Hémicycle ; chaque onglet porte une pastille quand quelque chose l'attend
// (boosters à ouvrir, nouvelles cartes, défi du jour, quêtes à récupérer, amis et succès).
function Onglets() {
  const { pastilles } = useNotifications();
  const insets = useSafeAreaInsets();
  const { bottom } = insets;
  // Pendant un combat, la barre se cache pour agrandir le plateau.
  const pleinEcran = usePleinEcran();
  return (
    <View style={styles.ecran}>
      <BandeauJeu />
      {/* Le bandeau prend déjà la place de l'encoche : les écrans n'ont plus à la laisser. */}
      <SafeAreaInsetsContext.Provider value={{ ...insets, top: 0 }}>
        <Tabs
          screenOptions={{
            headerShown: false,
            sceneStyle: { backgroundColor: couleurs.nuit },
            tabBarStyle: [styles.barre, { marginBottom: 10 + bottom }, pleinEcran && { display: 'none' }],
            tabBarItemStyle: styles.onglet,
            tabBarActiveBackgroundColor: 'rgba(216,169,59,0.18)',
            tabBarActiveTintColor: couleurs.orClair,
            tabBarInactiveTintColor: couleurs.texteDoux,
            tabBarLabelStyle: { fontWeight: '700', fontSize: 10 },
            tabBarBadgeStyle: styles.pastille,
            tabBarLabelPosition: 'below-icon',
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
        </Tabs>
      </SafeAreaInsetsContext.Provider>
      <SuccesAutomatiques />
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: couleurs.nuit,
  },
  barre: {
    alignSelf: 'center',
    width: '95%',
    maxWidth: 520,
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 6,
    height: 64,
    backgroundColor: couleurs.nuitClaire,
    borderTopWidth: 1,
    borderWidth: 1,
    borderTopColor: couleurs.bord,
    borderColor: couleurs.bord,
    borderRadius: 22,
    boxShadow: '0px 8px 24px rgba(0,0,0,0.45)',
  },
  onglet: {
    borderRadius: 16,
    overflow: 'hidden',
    paddingHorizontal: 0,
  },
  iconeActive: {
    textShadowColor: 'rgba(245,217,138,0.45)',
    textShadowRadius: 4,
  },
  pastille: {
    boxShadow: '0px 1px 3px rgba(0,0,0,0.5)',
    backgroundColor: couleurs.or,
    color: couleurs.encre,
    fontWeight: '900',
    fontSize: 11,
  },
});
