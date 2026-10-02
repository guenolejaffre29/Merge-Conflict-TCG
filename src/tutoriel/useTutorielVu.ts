import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

const CLE_TUTORIEL = 'merge-conflict/tutoriel/v1';

// Partie guidée déjà faite (ou remise à plus tard) sur cet appareil : l'onglet Combat ne la
// propose plus en grand. `vu` vaut null pendant la lecture.
export function useTutorielVu(): { vu: boolean | null; marquerVu: () => void } {
  const [vu, setVu] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(CLE_TUTORIEL)
      .then((texte) => setVu(texte === 'vu'))
      .catch(() => setVu(false));
  }, []);

  const marquerVu = useCallback(() => {
    setVu(true);
    AsyncStorage.setItem(CLE_TUTORIEL, 'vu').catch(() => {});
  }, []);

  return { vu, marquerVu };
}
