import { useState } from 'react';
import { Button, Text } from 'react-native';

import boosters from '../../../data/boosters.json';
import personnages from '../../../data/cartes/personnages.json';
import sorts from '../../../data/cartes/sorts.json';
import { CarteTirable, CarteTiree, tirerBooster } from '../../boosters/tirage';
import { Ecran } from '../../components/Ecran';

// Les sorts n'ont pas de marqueur « secrète » : aucun n'est secret.
const cartes: CarteTirable[] = [
  ...personnages.map((carte) => ({ nom: carte.nom, secrete: carte.secrete })),
  ...sorts.map((carte) => ({ nom: carte.nom, secrete: false })),
];

export default function Boosters() {
  const [booster, setBooster] = useState<CarteTiree<CarteTirable>[]>([]);

  return (
    <Ecran titre="Boosters">
      <Button title="Ouvrir un booster" onPress={() => setBooster(tirerBooster(cartes, boosters))} />
      {booster.map(({ carte, rarete }, i) => (
        <Text key={i}>
          {carte.nom} ({rarete})
        </Text>
      ))}
    </Ecran>
  );
}
