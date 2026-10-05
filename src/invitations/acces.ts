import { Platform } from 'react-native';

// Le site publié (npm run publier-web) n'ouvre le jeu qu'aux comptes Google invités (choix de Mity,
// 2026-10-05). En développement (expo start), le jeu reste ouvert, sauf avec
// EXPO_PUBLIC_INVITATION=1 pour essayer l'écran d'invitation. Sur téléphone, pas encore : la
// connexion Google y demande l'application compilée (étape 14).
// La vraie protection est dans firestore.rules : sans invitation, la base refuse tout.
export const ACCES_SUR_INVITATION =
  Platform.OS === 'web' && (!__DEV__ || process.env.EXPO_PUBLIC_INVITATION === '1');
