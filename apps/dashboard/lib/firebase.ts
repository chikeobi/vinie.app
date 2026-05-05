'use client'

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app'
import { getAuth as _getAuth, type Auth } from 'firebase/auth'
import { getFirestore as _getFirestore, type Firestore } from 'firebase/firestore'
import { getFunctions as _getFunctions, type Functions } from 'firebase/functions'
import {
  dashboardFunctionsRegion,
  getDashboardFirebaseConfig,
  getDashboardFirebaseConfigError,
  isDashboardFirebaseConfigured,
  missingDashboardFirebaseVars,
} from './env'

const firebaseConfig = getDashboardFirebaseConfig()
export const isFirebaseConfigured = isDashboardFirebaseConfigured
export const missingFirebaseVars = missingDashboardFirebaseVars

let _app: FirebaseApp | null = null
let _auth: Auth | null = null
let _db: Firestore | null = null
let _functions: Functions | null = null

function getApp(): FirebaseApp {
  if (!isFirebaseConfigured) {
    throw getDashboardFirebaseConfigError()
  }

  if (!_app) {
    _app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig)
  }
  return _app
}

export function getFirebaseAuth(): Auth {
  if (!_auth) _auth = _getAuth(getApp())
  return _auth
}

export function getFirebaseDb(): Firestore {
  if (!_db) _db = _getFirestore(getApp())
  return _db
}

export function getFirebaseFunctions(): Functions {
  if (!_functions) _functions = _getFunctions(getApp(), dashboardFunctionsRegion)
  return _functions
}
