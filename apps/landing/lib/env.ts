'use client';

const landingFirebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || '',
};

const firebaseVarNames: Record<keyof typeof landingFirebaseConfig, string> = {
  apiKey: 'NEXT_PUBLIC_FIREBASE_API_KEY',
  authDomain: 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  projectId: 'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  storageBucket: 'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'NEXT_PUBLIC_FIREBASE_APP_ID',
};

export const missingLandingFirebaseVars = Object.entries(landingFirebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => firebaseVarNames[key as keyof typeof landingFirebaseConfig]);

export const isLandingFirebaseConfigured = missingLandingFirebaseVars.length === 0;

export function getLandingFirebaseConfig() {
  return landingFirebaseConfig;
}

export function getLandingFirebaseConfigError() {
  return new Error(`Firebase is not configured. Missing: ${missingLandingFirebaseVars.join(', ')}`);
}
