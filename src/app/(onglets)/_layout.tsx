import { Tabs } from 'expo-router/js-tabs';

export default function OngletsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'Boosters' }} />
      <Tabs.Screen name="collection" options={{ title: 'Collection' }} />
      <Tabs.Screen name="combat" options={{ title: 'Combat' }} />
      <Tabs.Screen name="quetes" options={{ title: 'Quêtes' }} />
      <Tabs.Screen name="compte" options={{ title: 'Compte' }} />
    </Tabs>
  );
}
