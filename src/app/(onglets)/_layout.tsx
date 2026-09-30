import { Tabs } from 'expo-router/js-tabs';
import { ColorValue, StyleSheet, Text, View } from 'react-native';

import { AmisProvider, useAmis } from '../../amis/AmisProvider';
import { BoostersProvider } from '../../boosters/BoostersProvider';
import { CollectionProvider } from '../../collection/CollectionProvider';
import { SuccesAutomatiques } from '../../components/Succes';
import { DecksProvider } from '../../decks/DecksProvider';
import { DefiProvider } from '../../defi/DefiProvider';
import { HistoriqueProvider } from '../../historique/HistoriqueProvider';
import { EchangesProvider, useEchanges } from '../../echanges/EchangesProvider';
import { CompteProvider } from '../../enLigne/CompteProvider';
import { ProfilProvider } from '../../profil/ProfilProvider';
import { QuetesProvider } from '../../quetes/QuetesProvider';
import { ReglagesProvider } from '../../sons/ReglagesProvider';
import { SuccesProvider } from '../../succes/SuccesProvider';
import { couleurs } from '../../theme/theme';

function icone(symbole: string) {
  function Icone({ color }: { color: ColorValue }) {
    return <Text style={{ color, fontSize: 20, lineHeight: 24 }}>{symbole}</Text>;
  }
  return Icone;
}

export default function OngletsLayout() {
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
                            <Onglets />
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

// Onglets de l'application, et bannière des succès débloqués par-dessus. Le badge du Compte
// compte les demandes d'amis et les échanges reçus.
function Onglets() {
  const { demandes } = useAmis();
  const { recus } = useEchanges();
  const aTraiter = demandes.length + recus.length;
  return (
    <View style={styles.ecran}>
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: couleurs.nuit },
          tabBarStyle: {
            backgroundColor: couleurs.nuit,
            borderTopColor: couleurs.violet,
          },
          tabBarActiveTintColor: couleurs.orClair,
          tabBarInactiveTintColor: couleurs.texteDoux,
          tabBarLabelStyle: { fontWeight: '700' },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Boosters', tabBarIcon: icone('✦') }} />
        <Tabs.Screen name="collection" options={{ title: 'Collection', tabBarIcon: icone('▦') }} />
        <Tabs.Screen name="combat" options={{ title: 'Combat', tabBarIcon: icone('⚔') }} />
        <Tabs.Screen name="quetes" options={{ title: 'Quêtes', tabBarIcon: icone('★') }} />
        <Tabs.Screen
          name="compte"
          options={{
            title: 'Compte',
            tabBarIcon: icone('☺'),
            tabBarBadge: aTraiter > 0 ? aTraiter : undefined,
          }}
        />
        {/* Écrans ouverts depuis la Collection, sans bouton dans la barre d'onglets. */}
        <Tabs.Screen name="decks" options={{ title: 'Decks', href: null }} />
        <Tabs.Screen name="cartes" options={{ title: 'Cartes', href: null }} />
        {/* Profil d'un ami, ouvert depuis l'onglet Compte. */}
        <Tabs.Screen name="ami" options={{ title: 'Ami', href: null }} />
      </Tabs>
      <SuccesAutomatiques />
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
  },
});
