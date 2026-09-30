import { Tabs } from 'expo-router/js-tabs';
import { ColorValue, Text } from 'react-native';

import { AmisProvider } from '../../amis/AmisProvider';
import { BoostersProvider } from '../../boosters/BoostersProvider';
import { CollectionProvider } from '../../collection/CollectionProvider';
import { DecksProvider } from '../../decks/DecksProvider';
import { CompteProvider } from '../../enLigne/CompteProvider';
import { ProfilProvider } from '../../profil/ProfilProvider';
import { QuetesProvider } from '../../quetes/QuetesProvider';
import { couleurs } from '../../theme/theme';

function icone(symbole: string) {
  function Icone({ color }: { color: ColorValue }) {
    return <Text style={{ color, fontSize: 20, lineHeight: 24 }}>{symbole}</Text>;
  }
  return Icone;
}

export default function OngletsLayout() {
  return (
    <CompteProvider>
      <CollectionProvider>
        <BoostersProvider>
          <QuetesProvider>
            <DecksProvider>
              <ProfilProvider>
                <AmisProvider>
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
                    <Tabs.Screen name="compte" options={{ title: 'Compte', tabBarIcon: icone('☺') }} />
                    {/* Écrans ouverts depuis la Collection, sans bouton dans la barre d'onglets. */}
                    <Tabs.Screen name="decks" options={{ title: 'Decks', href: null }} />
                    <Tabs.Screen name="cartes" options={{ title: 'Cartes', href: null }} />
                    {/* Profil d'un ami, ouvert depuis l'onglet Compte. */}
                    <Tabs.Screen name="ami" options={{ title: 'Ami', href: null }} />
                  </Tabs>
                </AmisProvider>
              </ProfilProvider>
            </DecksProvider>
          </QuetesProvider>
        </BoostersProvider>
      </CollectionProvider>
    </CompteProvider>
  );
}
