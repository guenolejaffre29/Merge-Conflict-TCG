import { useState } from 'react';
import { Button, Text } from 'react-native';

import { CarteTirable, CarteTiree, tirerBooster } from '../../boosters/tirage';
import { useCollection } from '../../collection/CollectionProvider';
import { Ecran } from '../../components/Ecran';
import { donnees } from '../../donnees';

export default function Boosters() {
  const { boosters, personnages, sorts } = donnees();
  const { ajouter } = useCollection();
  const [booster, setBooster] = useState<CarteTiree<CarteTirable>[]>([]);

  // Les sorts n'ont pas de marqueur « secrète » : aucun n'est secret.
  const cartes: CarteTirable[] = [
    ...personnages.map(({ id, nom, secrete }) => ({ id, nom, secrete })),
    ...sorts.map(({ id, nom }) => ({ id, nom, secrete: false })),
  ];

  const ouvrir = () => {
    const tire = tirerBooster(cartes, boosters);
    setBooster(tire);
    ajouter(tire);
  };

  return (
    <Ecran titre="Boosters">
      <Button title="Ouvrir un booster" onPress={ouvrir} />
      {booster.map(({ carte, rarete }, i) => (
        <Text key={i}>
          {carte.nom} ({rarete})
        </Text>
      ))}
    </Ecran>
  );
}
