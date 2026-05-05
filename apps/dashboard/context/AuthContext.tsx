'use client'

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { deleteUser, onIdTokenChanged, signOut, type User } from 'firebase/auth'
import { deleteUserAccountData, getAccessBundle } from '@vinie/api'
import { hasActiveSubscription } from '@vinie/logic'
import type { AccessBundle, Role } from '@vinie/types'
import {
  getFirebaseAuth,
  getFirebaseDb,
  isFirebaseConfigured,
} from '@/lib/firebase'

export type AccessReason =
  | 'ok'
  | 'missing_profile'
  | 'membership_inactive'
  | 'not_admin'
  | 'subscription_inactive'

interface AuthContextValue {
  user: User | null
  accessBundle: AccessBundle | null
  loading: boolean
  accessReason: AccessReason
  currentDealershipId: string
  role: Role | null
  isAdmin: boolean
  refreshAccess: (userId?: string) => Promise<void>
  logout: () => Promise<void>
  deleteAccount: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  accessBundle: null,
  loading: true,
  accessReason: 'ok',
  currentDealershipId: '',
  role: null,
  isAdmin: false,
  refreshAccess: async () => undefined,
  logout: async () => undefined,
  deleteAccount: async () => undefined,
})

function getAccessReason(bundle: AccessBundle | null): AccessReason {
  if (!bundle) return 'missing_profile'
  if (!bundle.membership.isActive) return 'membership_inactive'
  if (bundle.membership.role !== 'admin') return 'not_admin'
  if (!hasActiveSubscription(bundle.dealership)) return 'subscription_inactive'
  return 'ok'
}

async function syncSessionCookie(token: string | null) {
  await fetch('/api/auth/cookie', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [accessBundle, setAccessBundle] = useState<AccessBundle | null>(null)
  const [accessReason, setAccessReason] = useState<AccessReason>('ok')
  const [loading, setLoading] = useState(true)

  const refreshAccess = async (userId?: string): Promise<void> => {
    const uid = userId ?? getFirebaseAuth().currentUser?.uid

    if (!uid) {
      setAccessBundle(null)
      setAccessReason('ok')
      return
    }

    const bundle = await getAccessBundle(getFirebaseDb(), uid)
    setAccessBundle(bundle)
    setAccessReason(getAccessReason(bundle))
  }

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setUser(null)
      setAccessBundle(null)
      setAccessReason('missing_profile')
      setLoading(false)
      return
    }

    const unsubscribe = onIdTokenChanged(getFirebaseAuth(), async (firebaseUser) => {
      setUser(firebaseUser)

      if (!firebaseUser) {
        setAccessBundle(null)
        setAccessReason('ok')
        try {
          await syncSessionCookie(null)
        } catch {
          // Keep local auth state authoritative if cookie clearing fails.
        }
        setLoading(false)
        return
      }

      try {
        const token = await firebaseUser.getIdToken()
        await syncSessionCookie(token)
      } catch {
        // Token refresh failures should not block access bundle loading.
      }

      try {
        await refreshAccess(firebaseUser.uid)
      } catch {
        setAccessBundle(null)
        setAccessReason('missing_profile')
      } finally {
        setLoading(false)
      }
    })

    return unsubscribe
  }, [])

  const logout = async (): Promise<void> => {
    await signOut(getFirebaseAuth())
    try {
      await syncSessionCookie(null)
    } catch {
      // Ignore cookie clearing failures after local sign-out.
    }
  }

  const deleteAccount = async (): Promise<void> => {
    const currentUser = getFirebaseAuth().currentUser
    if (!currentUser) {
      throw new Error('No signed-in user found.')
    }

    await deleteUserAccountData(getFirebaseDb(), currentUser.uid)

    try {
      await deleteUser(currentUser)
    } catch (error) {
      const code = (error as { code?: string }).code ?? ''
      if (code === 'auth/requires-recent-login') {
        throw new Error('For security, please sign out and sign back in before deleting your account.')
      }
      throw error
    }

    try {
      await syncSessionCookie(null)
    } catch {
      // Ignore cookie clearing failures after account deletion.
    }

    setUser(null)
    setAccessBundle(null)
    setAccessReason('ok')
  }

  const value = useMemo<AuthContextValue>(() => {
    const role = accessBundle?.membership.role ?? null
    return {
      user,
      accessBundle,
      loading,
      accessReason,
      currentDealershipId: accessBundle?.dealership.id ?? '',
      role,
      isAdmin: role === 'admin',
      refreshAccess,
      logout,
      deleteAccount,
    }
  }, [accessBundle, accessReason, loading, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
