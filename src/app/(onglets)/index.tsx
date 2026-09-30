import { useEffect, useState } from 'react';
import { Button, Text } from 'react-native';

import {
  AUCUN_BOOSTER_OUVERT,
  boostersDisponibles,
  BoostersDuJour,
  jourLocal,
  noterOuverture,
} from '../../boosters/boostersDuJour';
import { chargerBoostersDuJour, sauvegarderBoostersDuJour } from '../../boosters/stockage';
import { CarteTirable, CarteTiree, tirerBooster } from '../../boosters/tirage';
import { useCollection } from '../../collection/CollectionProvider';
import { Ecran } from '../../components/Ecran';
import { donnees } from '../../donnees';

export default function Boosters() {
  const { boosters, personnages, sorts } = donnees();
  const { ajouter } = useCollection();
  const [booster, setBooster] = useState<CarteTiree<CarteTirable>[]>([]);
  const [duJour, setDuJour] = useState<BoostersDuJour>(AUCUN_BOOSTER_OUVERT);
  const [charge, setCharge] = useState(false);

  useEffect(() => {
    chargerBoostersDuJour()
      .then(setDuJour)
      .catch(() => {})
      .finally(() => setCharge(true));
  }, []);

  // Les sorts n'ont pas de marqueur « secrète » : aucun n'est secret.
  const cartes: CarteTirable[] = [
    ...personnages.map(({ id, nom, secrete }) => ({ id, nom, secrete })),
    ...sorts.map(({ id, nom }) => ({ id, nom, secrete: false })),
  ];

  const aujourdhui = jourLocal(new Date());
  const disponibles = boostersDisponibles(duJour, aujourdhui, boosters.boosters_gratuits_par_jour);

  const ouvrir = () => {
    if (disponibles === 0) return;
    const tire = tirerBooster(cartes, boosters);
    const suivant = noterOuverture(duJour, aujourdhui);
    setBooster(tire);
    ajouter(tire);
    setDuJour(suivant);
    sauvegarderBoostersDuJour(suivant).catch(() => {});
  };

  let message = 'Chargement…';
  if (charge) {
    message =
      disponibles > 0
        ? `Boosters gratuits restants aujourd'hui : ${disponibles}.`
        : 'Plus de booster gratuit aujourd’hui, reviens demain !';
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
