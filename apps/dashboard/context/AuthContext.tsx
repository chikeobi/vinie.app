'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { onIdTokenChanged, type User } from 'firebase/auth'
import { collection, query, where, getDocs, limit } from 'firebase/firestore'
import { getFirebaseAuth, getFirebaseDb } from '@/lib/firebase'

interface AuthContextValue {
  user: User | null
  loading: boolean
  currentDealershipId: string
  role: 'admin' | 'sales'
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  currentDealershipId: 'demo',
  role: 'admin',
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentDealershipId, setCurrentDealershipId] = useState('demo')
  const [role, setRole] = useState<'admin' | 'sales'>('admin')

  useEffect(() => {
    const unsub = onIdTokenChanged(getFirebaseAuth(), async (u) => {
      setUser(u)

      if (u) {
        // Keep the session cookie fresh with the latest ID token
        try {
          const token = await u.getIdToken()
          await fetch('/api/auth/cookie', { method: 'POST', body: JSON.stringify({ token }) })
        } catch {
          // ignore — token refresh failure is non-fatal
        }

        try {
          const db = getFirebaseDb()
          const snap = await getDocs(
            query(
              collection(db, 'memberships'),
              where('userId', '==', u.uid),
              where('isActive', '==', true),
              limit(1),
            ),
          )
          if (!snap.empty) {
            const m = snap.docs[0].data()
            setCurrentDealershipId(m.dealershipId || 'demo')
            setRole(m.role === 'admin' ? 'admin' : 'sales')
          }
        } catch {
          // network error or missing rules — fall back to demo
        }
      } else {
        await fetch('/api/auth/cookie', { method: 'POST', body: JSON.stringify({ token: null }) })
        setCurrentDealershipId('demo')
        setRole('admin')
      }

      setLoading(false)
    })
    return unsub
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, currentDealershipId, role }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
