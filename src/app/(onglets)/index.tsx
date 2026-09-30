import { Text } from 'react-native';

import { Ecran } from '../../components/Ecran';
import { donnees } from '../../donnees';

export default function Boosters() {
  const { boosters } = donnees();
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
