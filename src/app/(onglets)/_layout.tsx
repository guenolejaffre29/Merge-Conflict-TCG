import { Tabs } from 'expo-router/js-tabs';

import { CollectionProvider } from '../../collection/CollectionProvider';

export default function OngletsLayout() {
  return (
    <CollectionProvider>
      <Tabs>
        <Tabs.Screen name="index" options={{ title: 'Boosters' }} />
        <Tabs.Screen name="collection" options={{ title: 'Collection' }} />
        <Tabs.Screen name="combat" options={{ title: 'Combat' }} />
        <Tabs.Screen name="quetes" options={{ title: 'Quêtes' }} />
        <Tabs.Screen name="compte" options={{ title: 'Compte' }} />
      </Tabs>
    </CollectionProvider>
  );
}
