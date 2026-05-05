'use client'

import { Suspense, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth'
import { useRouter } from 'next/navigation'
import { useSearchParams } from 'next/navigation'
import {
  getFirebaseAuth,
  isFirebaseConfigured,
  missingFirebaseVars,
} from '@/lib/firebase'

type Mode = 'signin' | 'reset'

const friendlyErrors: Record<string, string> = {
  'auth/user-not-found': 'No account found with this email.',
  'auth/wrong-password': 'Incorrect password.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
  'auth/network-request-failed': 'Network error. Please check your connection.',
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/invalid-api-key': 'Firebase API key is missing — add NEXT_PUBLIC_FIREBASE_API_KEY to .env.local and restart.',
}

function LoginPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  function switchMode(next: Mode) {
    setMode(next)
    setError('')
    setSuccess('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!isFirebaseConfigured) {
      setError(`Firebase configuration is missing: ${missingFirebaseVars.join(', ')}`)
      return
    }

    setLoading(true)
    try {
      if (mode === 'signin') {
        const cred = await signInWithEmailAndPassword(getFirebaseAuth(), email, password)
        await fetch('/api/auth/cookie', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: await cred.user.getIdToken() }),
        })
        router.push('/dashboard')
      } else if (mode === 'reset') {
        await sendPasswordResetEmail(getFirebaseAuth(), email)
        setSuccess('Reset email sent — check your inbox.')
      }
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? ''
      setError(friendlyErrors[code] ?? 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const isReset = mode === 'reset'
  const role = searchParams.get('role') === 'sales' ? 'sales' : 'dealer'
  const embedded = searchParams.get('embedded') === '1'

  const title = isReset
    ? 'Reset Password'
    : role === 'sales'
      ? 'Sales Login'
      : 'Dealer Login'

  const subtitle = isReset
    ? "We'll send a reset link to your email"
    : role === 'sales'
      ? 'Sign in to access your sales tools'
      : 'Sign in to your dealership account'

  return (
    <div className={`flex items-center justify-center bg-(--bg) px-4 ${embedded ? 'min-h-full py-6' : 'min-h-dvh'}`}>
      <div className="w-full max-w-[360px]">
        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="inline-flex w-14 h-14 rounded-2xl items-center justify-center mb-4"
            style={{ backgroundColor: 'var(--purple)' }}
          >
            <span className="text-white text-2xl font-bold">V</span>
          </div>
          <h1 className="text-[20px] font-bold text-(--text-primary)">{title}</h1>
          <p className="text-[14px] text-(--text-secondary) mt-1">{subtitle}</p>
        </div>

        {/* Card */}
        <div
          className="bg-(--card) rounded-[20px] p-6"
          style={{ boxShadow: 'var(--card-shadow)' }}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-(--text-secondary)">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@dealership.com"
                required
                autoComplete="email"
                className="w-full h-12 rounded-xl px-4 text-[15px] text-(--text-primary) bg-(--bg) border border-(--border) outline-none focus:border-(--purple) transition-colors placeholder:text-(--text-secondary)"
              />
            </div>

            {/* Password (hidden in reset mode) */}
            {!isReset && (
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-(--text-secondary)">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full h-12 rounded-xl px-4 text-[15px] text-(--text-primary) bg-(--bg) border border-(--border) outline-none focus:border-(--purple) transition-colors placeholder:text-(--text-secondary)"
                />
              </div>
            )}
            {error ? (
              <p className="text-[13px] text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
            ) : null}
            {success && (
              <p className="text-[13px] text-green-600 bg-green-50 rounded-lg px-3 py-2">
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl text-[15px] font-semibold text-white transition-opacity disabled:opacity-60"
              style={{ backgroundColor: 'var(--purple)' }}
            >
              {loading
                ? '…'
                : isReset
                  ? 'Send Reset Email'
                  : 'Sign In'}
            </button>
          </form>

          {/* Footer links */}
          <div className="mt-4 flex flex-col gap-2 items-center">
            {mode === 'signin' && (
              <>
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-[14px] text-(--purple) font-medium"
                >
                  Forgot password?
                </button>
                {role !== 'sales' ? (
                  <p className="text-[13px] text-(--text-secondary)">
                    Need an admin account?{' '}
                    <Link href="/signup" className="text-(--purple) font-semibold">
                      Create one
                    </Link>
                  </p>
                ) : null}
              </>
            )}
            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="text-[14px] text-(--purple) font-medium"
              >
                ← Back to sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-(--bg)" />}>
      <LoginPageInner />
    </Suspense>
  )
}
