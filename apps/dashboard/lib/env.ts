const dashboardFirebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim() || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim() || '',
}

const firebaseVarNames: Record<keyof typeof dashboardFirebaseConfig, string> = {
  apiKey: 'NEXT_PUBLIC_FIREBASE_API_KEY',
  authDomain: 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
  projectId: 'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  storageBucket: 'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'NEXT_PUBLIC_FIREBASE_APP_ID',
}

export const missingDashboardFirebaseVars = Object.entries(dashboardFirebaseConfig)
  .filter(([, value]) => !value)
  .map(([key]) => firebaseVarNames[key as keyof typeof dashboardFirebaseConfig])

export const isDashboardFirebaseConfigured = missingDashboardFirebaseVars.length === 0
export const dashboardFunctionsRegion =
  process.env.NEXT_PUBLIC_FIREBASE_FUNCTIONS_REGION?.trim() || 'us-central1'
export const dashboardProjectId = dashboardFirebaseConfig.projectId
export const isAiBriefEnabled = process.env.NEXT_PUBLIC_ENABLE_AI_BRIEF === 'true'

export function getDashboardFirebaseConfig() {
  return dashboardFirebaseConfig
}

export function getDashboardFirebaseConfigError() {
  return new Error(
    `Firebase is not configured. Missing: ${missingDashboardFirebaseVars.join(', ')}`,
  )
}
