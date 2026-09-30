import { ReactNode } from 'react';

import { EcranDefilant, Titre } from './ui';

type Props = {
  titre: string;
  children?: ReactNode;
};

// Écran simple aux couleurs du jeu : un titre puis le contenu.
export function Ecran({ titre, children }: Props) {
  return (
    <EcranDefilant>
      <Titre>{titre}</Titre>
      {children}
    </EcranDefilant>
  );
}
