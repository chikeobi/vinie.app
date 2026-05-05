'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

const ACCESS_COPY = {
  missing_profile: {
    title: 'Account setup is incomplete',
    body: 'We could not find the dealership access records for this user. Sign out and try again, or contact support if the problem continues.',
  },
  membership_inactive: {
    title: 'Your access is inactive',
    body: 'Your dealership membership is currently deactivated. Contact your dealership admin to restore access.',
  },
  not_admin: {
    title: 'Admin access required',
    body: 'The web dashboard is limited to dealership admins. Sales reps should use the mobile app for scanning and sales tools.',
  },
  subscription_inactive: {
    title: 'Subscription update required',
    body: 'Your dealership subscription needs attention before the admin dashboard can be used.',
  },
} as const

export default function AccessPage() {
  const router = useRouter()
  const { user, loading, accessReason, logout } = useAuth()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login')
      return
    }

    if (!loading && accessReason === 'ok') {
      router.replace('/dashboard')
    }
  }, [accessReason, loading, router, user])

  const copy = useMemo(() => {
    if (accessReason === 'subscription_inactive') {
      return ACCESS_COPY.subscription_inactive
    }
    return ACCESS_COPY[accessReason === 'ok' ? 'missing_profile' : accessReason]
  }, [accessReason])

  async function handleSignOut() {
    setSubmitting(true)
    try {
      await logout()
      router.replace('/login')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-(--bg)">
        <div
          className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: 'var(--purple)', borderTopColor: 'transparent' }}
        />
      </div>
    )
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-(--bg) px-4">
      <div
        className="w-full max-w-[420px] rounded-[20px] border bg-(--card) p-6 text-center"
        style={{ borderColor: 'var(--border)', boxShadow: 'var(--card-shadow)' }}
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF4E5] text-[#B47C12]">
          <AlertCircle size={28} />
        </div>
        <h1 className="text-[22px] font-bold text-(--text-primary)">{copy.title}</h1>
        <p className="mt-2 text-[14px] leading-6 text-(--text-secondary)">{copy.body}</p>

        <div className="mt-6 flex flex-col gap-3">
          {accessReason === 'subscription_inactive' ? (
            <Link
              href="/dashboard/billing"
              className="flex h-12 items-center justify-center rounded-xl text-[15px] font-semibold text-white"
              style={{ backgroundColor: 'var(--purple)' }}
            >
              Open Billing
            </Link>
          ) : null}

          <button
            type="button"
            onClick={handleSignOut}
            disabled={submitting}
            className="flex h-12 items-center justify-center rounded-xl border text-[15px] font-semibold text-(--text-primary) disabled:opacity-60"
            style={{ borderColor: 'var(--border)' }}
          >
            {submitting ? 'Signing Out…' : 'Sign Out'}
          </button>
        </div>
      </div>
    </div>
  )
}
