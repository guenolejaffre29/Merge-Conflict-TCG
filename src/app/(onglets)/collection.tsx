import { Text } from 'react-native';

import personnages from '../../../data/cartes/personnages.json';
import sorts from '../../../data/cartes/sorts.json';
import { Ecran } from '../../components/Ecran';

export default function Collection() {
  return (
    <Ecran titre="Collection">
      <Text>
        {personnages.length} personnages et {sorts.length} sorts à collectionner.
      </Text>
    </Ecran>
  );
}
