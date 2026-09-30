import { Tabs } from "expo-router/js-tabs";

import { BoostersProvider } from "../../boosters/BoostersProvider";
import { CollectionProvider } from "../../collection/CollectionProvider";
import { DecksProvider } from "../../decks/DecksProvider";
import { ProfilProvider } from "../../profil/ProfilProvider";
import { QuetesProvider } from "../../quetes/QuetesProvider";

export default function OngletsLayout() {
  return (
    <CollectionProvider>
      <BoostersProvider>
        <QuetesProvider>
          <DecksProvider>
            <ProfilProvider>
              <Tabs>
                <Tabs.Screen name="index" options={{ title: "Boosters" }} />
                <Tabs.Screen
                  name="collection"
                  options={{ title: "Collection" }}
                />
                <Tabs.Screen name="combat" options={{ title: "Combat" }} />
                <Tabs.Screen name="quetes" options={{ title: "Quêtes" }} />
                <Tabs.Screen name="compte" options={{ title: "Compte" }} />
                {/* Écran ouvert depuis la Collection, sans bouton dans la barre d'onglets. */}
                <Tabs.Screen
                  name="decks"
                  options={{ title: "Decks", href: null }}
                />
              </Tabs>
            </ProfilProvider>
          </DecksProvider>
        </QuetesProvider>
      </BoostersProvider>
    </CollectionProvider>
  );
}
