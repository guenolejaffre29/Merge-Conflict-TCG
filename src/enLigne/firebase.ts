// Connexion au projet Firebase « merge-conflict-tcg » (comptes Google et sauvegarde Firestore).
// Ces valeurs ne sont pas secrètes : elles identifient le projet, la sécurité vient des règles
// Firestore (firestore.rules à la racine du dépôt).

import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';

const configuration = {
  apiKey: 'AIzaSyCUvoNRKp8wmXek2lIaKnLvqKmzyYqYb5U',
  authDomain: 'merge-conflict-tcg.firebaseapp.com',
  projectId: 'merge-conflict-tcg',
  storageBucket: 'merge-conflict-tcg.firebasestorage.app',
  messagingSenderId: '718419232163',
  appId: '1:718419232163:web:6403df345e005fa2b7c616',
};

function application(): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(configuration);
}

export function authentification(): Auth {
  return getAuth(application());
}

export function base(): Firestore {
  return getFirestore(application());
}
