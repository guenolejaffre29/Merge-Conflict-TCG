# Collection

Cartes obtenues par le joueur : `collection.ts` (logique pure), `stockage.ts` (sauvegarde sur l'appareil) et `CollectionProvider.tsx` (partage entre les onglets).

`remiseAZero.ts` : la collection et la réserve de boosters sont sauvegardées avec la marque de la dernière remise à zéro (`REMISE_A_ZERO`, le 2026-10-05) ; une sauvegarde sans cette marque, sur l'appareil ou en ligne, est relue vide. Changer la marque remet tout le monde à zéro à son prochain lancement.
