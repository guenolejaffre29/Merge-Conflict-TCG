import { useEffect, useState } from 'react';

import { useCompte } from '../enLigne/CompteProvider';
import { estAdmin } from './enLigne';

// Vrai si le joueur connecté peut lire les retours des joueurs (document admins/{uid}).
export function useEstAdmin(): boolean {
  const { utilisateur } = useCompte();
  const uid = utilisateur?.uid ?? null;
  const [admin, setAdmin] = useState<{ uid: string; admin: boolean } | null>(null);
  useEffect(() => {
    if (uid === null) return;
    let actif = true;
    estAdmin(uid).then((oui) => {
      if (actif) setAdmin({ uid, admin: oui });
    });
    return () => {
      actif = false;
    };
  }, [uid]);
  // La réponse ne vaut que pour le compte qui l'a demandée.
  return admin !== null && admin.uid === uid && admin.admin;
}
