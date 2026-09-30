import { useState } from 'react';
import { Button, Text } from 'react-native';

import { useBoosters } from '../../boosters/BoostersProvider';
import { CarteTirable, CarteTiree, tirerBooster } from '../../boosters/tirage';
import { useCollection } from '../../collection/CollectionProvider';
import { Ecran } from '../../components/Ecran';
import { donnees } from '../../donnees';
import { useQuetes } from '../../quetes/QuetesProvider';

export default function Boosters() {
  const { boosters, personnages, sorts } = donnees();
  const { ajouter } = useCollection();
  const { charge, gratuits, bonus, disponibles, consommer } = useBoosters();
  const { signaler } = useQuetes();
  const [booster, setBooster] = useState<CarteTiree<CarteTirable>[]>([]);

  // Les sorts n'ont pas de marqueur « secrète » : aucun n'est secret.
  const cartes: CarteTirable[] = [
    ...personnages.map(({ id, nom, secrete }) => ({ id, nom, secrete })),
    ...sorts.map(({ id, nom }) => ({ id, nom, secrete: false })),
  ];

  const ouvrir = () => {
    if (!consommer()) return;
    const tire = tirerBooster(cartes, boosters);
    setBooster(tire);
    ajouter(tire);
    signaler({ type: 'ouvrir_boosters' });
  };

  let message = 'Chargement…';
  if (charge) {
    message =
      disponibles > 0
        ? `Boosters gratuits aujourd'hui : ${gratuits}. Boosters bonus : ${bonus}.`
        : 'Plus de booster aujourd’hui : reviens demain ou termine des quêtes !';
  }

  return (
    <Ecran titre="Boosters">
      <Text>{message}</Text>
      <Button title="Ouvrir un booster" onPress={ouvrir} disabled={!charge || disponibles === 0} />
      {booster.map(({ carte, rarete }, i) => (
        <Text key={i}>
          {carte.nom} ({rarete})
        </Text>
      ))}
    </Ecran>
  );
}
