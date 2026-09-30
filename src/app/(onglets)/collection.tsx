import { Text } from 'react-native';

import { Ecran } from '../../components/Ecran';
import { donnees } from '../../donnees';

export default function Collection() {
  const { personnages, sorts } = donnees();
  return (
    <Ecran titre="Collection">
      <Text>
        {personnages.length} personnages et {sorts.length} sorts à collectionner.
      </Text>
    </Ecran>
  );
}
