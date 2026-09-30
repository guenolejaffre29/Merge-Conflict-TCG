import { useEffect, useState } from 'react';

import { Collection } from '../collection/collection';
import { ecouterCollectionAmi } from './enLigne';

// Collection d'un ami, suivie en direct ; null tant qu'elle n'est pas lue ou si elle est illisible.
export function useCollectionAmi(uid: string | null): { collection: Collection | null; erreur: boolean } {
  const [lue, setLue] = useState<{ uid: string; collection: Collection } | null>(null);
  const [erreurDe, setErreurDe] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) return;
    return ecouterCollectionAmi(
      uid,
      (collection) => setLue({ uid, collection }),
      () => setErreurDe(uid),
    );
  }, [uid]);

  return {
    collection: lue && lue.uid === uid ? lue.collection : null,
    erreur: uid !== null && erreurDe === uid,
  };
}
