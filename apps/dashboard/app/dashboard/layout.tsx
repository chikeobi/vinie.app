'use client'

import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { CustomerModeProvider } from '@/context/CustomerModeContext'
import BottomNav from '@/components/BottomNav'

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, loading, accessReason } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (loading) return

    if (!user) {
      router.replace('/login')
      return
    }

    if (accessReason === 'subscription_inactive') {
      if (pathname !== '/dashboard/billing') {
        router.replace('/dashboard/billing')
      }
      return
    }

    if (accessReason !== 'ok') {
      router.replace('/access')
    }
  }, [accessReason, loading, pathname, router, user])

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-(--bg)">
        <div
          className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: 'var(--purple)', borderTopColor: 'transparent' }}
        />
      </div>
    )
  }

  if (!user) return null
  if (accessReason === 'subscription_inactive' && pathname !== '/dashboard/billing') return null
  if (accessReason !== 'ok' && accessReason !== 'subscription_inactive') return null

  return (
    <CustomerModeProvider>
      <div
        className="max-w-107.5 mx-auto min-h-dvh bg-(--bg) border-x"
        style={{
          borderColor: 'var(--border)',
          paddingBottom: 'calc(var(--dock-height) + 42px + env(safe-area-inset-bottom))',
        }}
      >
        {children}
      </div>
      <BottomNav />
    </CustomerModeProvider>
  )
}
