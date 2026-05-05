'use client';

import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  getLandingFirebaseConfig,
  getLandingFirebaseConfigError,
  isLandingFirebaseConfigured,
  missingLandingFirebaseVars,
} from './env';

const firebaseConfig = getLandingFirebaseConfig();
export const isFirebaseConfigured = isLandingFirebaseConfigured;
export const missingFirebaseVars = missingLandingFirebaseVars;

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

function getLandingApp(): FirebaseApp {
  if (!isFirebaseConfigured) {
    throw getLandingFirebaseConfigError();
  }

  if (!app) {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return app;
}

export function getLandingAuth(): Auth {
  if (!auth) {
    auth = getAuth(getLandingApp());
  }
  return auth;
}
