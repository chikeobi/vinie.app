import { initializeApp } from 'firebase/app';
import { initializeAuth, getAuth, type Auth } from 'firebase/auth';
import { getReactNativePersistence } from '@firebase/auth/dist/rn/index.js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFunctions, type Functions } from 'firebase/functions';
import { getFirestore, type Firestore } from 'firebase/firestore';

export const REMEMBER_ME_KEY = '@vinie_remember_me';

const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const missingFirebaseVars = Object.entries(firebaseConfig)
    .filter(([, value]) => !value)
    .map(([key]) => key);

export const isFirebaseConfigured = missingFirebaseVars.length === 0;
const functionsRegion = process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_REGION || 'us-central1';

let auth: Auth | null = null;
let db: Firestore | null = null;
let functions: Functions | null = null;

if (isFirebaseConfigured) {
    const app = initializeApp(firebaseConfig);
    try {
        // Boot with AsyncStorage persistence so a remembered session survives restarts.
        // If the user did not check "remember me", AuthContext signs them out on load.
        auth = initializeAuth(app, {
            persistence: getReactNativePersistence(AsyncStorage),
        });
    } catch {
        auth = getAuth(app);
    }
    db = getFirestore(app);
    functions = getFunctions(app, functionsRegion);
} else {
    console.warn('[DEV] Firebase not configured. Sign-in and backend features are disabled.');
}

function missingFirebaseError(): Error {
    return new Error(`Firebase is not configured. Missing: ${missingFirebaseVars.join(', ')}`);
}

export function requireAuth(): Auth {
    if (!auth) {
        throw missingFirebaseError();
    }

    return auth;
}

export function requireDb(): Firestore {
    if (!db) {
        throw missingFirebaseError();
    }

    return db;
}

export function requireFunctions(): Functions {
    if (!functions) {
        throw missingFirebaseError();
    }

    return functions;
}

export { auth, db, functions };
