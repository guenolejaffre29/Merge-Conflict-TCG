// Connexion au projet Firebase « merge-conflict-tcg » (comptes Google et sauvegarde Firestore).
// Ces valeurs ne sont pas secrètes : elles identifient le projet, la sécurité vient des règles
// Firestore (firestore.rules à la racine du dépôt).

import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, Firestore, getFirestore } from 'firebase/firestore';

const configuration = {
  apiKey: 'AIzaSyCUvoNRKp8wmXek2lIaKnLvqKmzyYqYb5U',
  authDomain: 'merge-conflict-tcg.firebaseapp.com',
  projectId: 'merge-conflict-tcg',
  storageBucket: 'merge-conflict-tcg.firebasestorage.app',
  messagingSenderId: '718419232163',
  appId: '1:718419232163:web:6403df345e005fa2b7c616',
};

// Pour essayer à plusieurs comptes sans toucher au vrai projet : lancer les émulateurs Firebase
// (comptes sur le port 9099, Firestore sur le port 8085) et l'appli avec EXPO_PUBLIC_EMULATEURS=1.
export const EMULATEURS = process.env.EXPO_PUBLIC_EMULATEURS === '1';

function application(): FirebaseApp {
  if (getApps().length > 0) return getApp();
  const app = initializeApp(configuration);
  if (EMULATEURS) {
    connectAuthEmulator(getAuth(app), 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(getFirestore(app), '127.0.0.1', 8085);
  }
  return app;
}

export function authentification(): Auth {
  return getAuth(application());
}

export function base(): Firestore {
  return getFirestore(application());
}
