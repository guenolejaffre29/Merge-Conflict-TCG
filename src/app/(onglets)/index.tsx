import { Text } from 'react-native';

import boosters from '../../../data/boosters.json';
import { Ecran } from '../../components/Ecran';

export default function Boosters() {
  return (
    <Ecran titre="Boosters">
      <Text>Boosters de {boosters.cartes_par_booster} cartes.</Text>
      {boosters.raretes.map((rarete) => (
        <Text key={rarete.nom}>
          {rarete.nom} : {rarete.chance} %
        </Text>
      ))}
    </Ecran>
  );
}
