'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { createUserWithEmailAndPassword, deleteUser } from 'firebase/auth'
import { useRouter } from 'next/navigation'
import { completeSignup } from '@vinie/api'
import {
  getFirebaseAuth,
  getFirebaseFunctions,
  isFirebaseConfigured,
  missingFirebaseVars,
} from '@/lib/firebase'

const friendlyErrors: Record<string, string> = {
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/invalid-api-key': 'Firebase API key is missing. Add the dashboard env vars and restart.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/network-request-failed': 'Network error. Please check your connection.',
  'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
  'auth/weak-password': 'Password must be at least 6 characters.',
}

async function setDashboardSession(token: string) {
  await fetch('/api/auth/cookie', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
}

export default function SignupPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [dealershipName, setDealershipName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')

    if (!isFirebaseConfigured) {
      setError(`Firebase configuration is missing: ${missingFirebaseVars.join(', ')}`)
      return
    }

    setLoading(true)

    let createdUser: Awaited<ReturnType<typeof createUserWithEmailAndPassword>> | null = null

    try {
      createdUser = await createUserWithEmailAndPassword(
        getFirebaseAuth(),
        email.trim(),
        password,
      )

      await completeSignup(getFirebaseFunctions(), {
        fullName: fullName.trim(),
        dealershipName: dealershipName.trim(),
      })

      const token = await createdUser.user.getIdToken()
      await setDashboardSession(token)
      router.push('/dashboard')
    } catch (err: unknown) {
      if (createdUser?.user) {
        try {
          await deleteUser(createdUser.user)
        } catch {
          // Surface the original provisioning failure.
        }
      }

      const code = (err as { code?: string }).code ?? ''
      setError(
        friendlyErrors[code] ??
          (err as { message?: string }).message ??
          'Something went wrong while creating your dealership account.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-(--bg) px-4 py-8">
      <div className="w-full max-w-[380px]">
        <div className="mb-8 text-center">
          <div
            className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--purple)' }}
          >
            <span className="text-2xl font-bold text-white">V</span>
          </div>
          <h1 className="text-[22px] font-bold text-(--text-primary)">Create Admin Account</h1>
          <p className="mt-1 text-[14px] text-(--text-secondary)">
            Set up the dealership admin account that will manage billing, team access, and inventory.
          </p>
        </div>

        <div
          className="rounded-[20px] bg-(--card) p-6"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-(--text-secondary)">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Jordan Blake"
                required
                autoComplete="name"
                className="h-12 w-full rounded-xl border border-(--border) bg-(--bg) px-4 text-[15px] text-(--text-primary) outline-none transition-colors placeholder:text-(--text-secondary) focus:border-(--purple)"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-(--text-secondary)">Dealership Name</label>
              <input
                type="text"
                value={dealershipName}
                onChange={(event) => setDealershipName(event.target.value)}
                placeholder="Northside Motors"
                required
                autoComplete="organization"
                className="h-12 w-full rounded-xl border border-(--border) bg-(--bg) px-4 text-[15px] text-(--text-primary) outline-none transition-colors placeholder:text-(--text-secondary) focus:border-(--purple)"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-(--text-secondary)">Email</label>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="owner@dealership.com"
                required
                autoComplete="email"
                className="h-12 w-full rounded-xl border border-(--border) bg-(--bg) px-4 text-[15px] text-(--text-primary) outline-none transition-colors placeholder:text-(--text-secondary) focus:border-(--purple)"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-(--text-secondary)">Password</label>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                required
                autoComplete="new-password"
                className="h-12 w-full rounded-xl border border-(--border) bg-(--bg) px-4 text-[15px] text-(--text-primary) outline-none transition-colors placeholder:text-(--text-secondary) focus:border-(--purple)"
              />
            </div>

            {error ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-500">{error}</p>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl text-[15px] font-semibold text-white transition-opacity disabled:opacity-60"
              style={{ backgroundColor: 'var(--purple)' }}
            >
              {loading ? 'Creating Account…' : 'Create Admin Account'}
            </button>
          </form>

          <p className="mt-4 text-center text-[13px] text-(--text-secondary)">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-(--purple)">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
