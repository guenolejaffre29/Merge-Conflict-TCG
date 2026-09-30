import { Tabs } from 'expo-router/js-tabs';

import { BoostersProvider } from '../../boosters/BoostersProvider';
import { CollectionProvider } from '../../collection/CollectionProvider';
import { QuetesProvider } from '../../quetes/QuetesProvider';

export default function OngletsLayout() {
  return (
    <CollectionProvider>
      <BoostersProvider>
        <QuetesProvider>
          <Tabs>
            <Tabs.Screen name="index" options={{ title: 'Boosters' }} />
            <Tabs.Screen name="collection" options={{ title: 'Collection' }} />
            <Tabs.Screen name="combat" options={{ title: 'Combat' }} />
            <Tabs.Screen name="quetes" options={{ title: 'Quêtes' }} />
            <Tabs.Screen name="compte" options={{ title: 'Compte' }} />
          </Tabs>
        </QuetesProvider>
      </BoostersProvider>
    </CollectionProvider>
  );
}
