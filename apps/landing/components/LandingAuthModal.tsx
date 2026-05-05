'use client';

import { FormEvent, useMemo, useState } from 'react';
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { getLandingAuth, isFirebaseConfigured, missingFirebaseVars } from '../lib/firebase';

type LandingAuthModalProps = {
  dashboardUrl: string;
  role: 'dealer' | 'sales';
  onClose: () => void;
};

const friendlyErrors: Record<string, string> = {
  'auth/user-not-found': 'No account found with this email.',
  'auth/wrong-password': 'Incorrect password.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
  'auth/network-request-failed': 'Network error. Please check your connection.',
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/invalid-api-key': 'Firebase configuration is missing.',
};

export function LandingAuthModal({ dashboardUrl, role, onClose }: LandingAuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const title = useMemo(() => {
    if (mode === 'reset') {
      return 'Reset Password';
    }
    return role === 'sales' ? 'Sales Login' : 'Dealer Login';
  }, [mode, role]);

  const subtitle = useMemo(() => {
    if (mode === 'reset') {
      return "We'll send a reset link to your email.";
    }
    return role === 'sales'
      ? 'Sign in to access your sales tools without leaving the landing page.'
      : 'Access your dealership portal without leaving the landing page.';
  }, [mode, role]);

  async function setDashboardSession(token: string | null) {
    const response = await fetch(`${dashboardUrl}/api/auth/cookie`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token }),
    });

    if (!response.ok) {
      throw new Error('Could not establish dashboard session.');
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!isFirebaseConfigured) {
      setError(`Firebase configuration is missing: ${missingFirebaseVars.join(', ')}`);
      return;
    }

    setLoading(true);

    try {
      if (mode === 'reset') {
        await sendPasswordResetEmail(getLandingAuth(), email);
        setSuccess('Reset email sent. Check your inbox.');
        return;
      }

      const credential = await signInWithEmailAndPassword(getLandingAuth(), email, password);
      const token = await credential.user.getIdToken();
      await setDashboardSession(token);
      window.location.href = `${dashboardUrl}/dashboard`;
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? '';
      setError(friendlyErrors[code] ?? (err as { message?: string }).message ?? 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-overlay" onClick={onClose}>
      <div className="checkout-modal login-modal" onClick={(e) => e.stopPropagation()}>
        <button className="checkout-close" type="button" onClick={onClose} aria-label="Close login modal">
          ✕
        </button>

        <div className="checkout-header">
          <div className="eyebrow-pill">{title}</div>
          <h3>{title}</h3>
          <p className="checkout-price-line login-subline">{subtitle}</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="checkout-field">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dealer@example.com"
              required
              autoComplete="email"
            />
          </div>

          {mode === 'signin' ? (
            <div className="checkout-field">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />
            </div>
          ) : null}

          {error ? <div className="checkout-error">{error}</div> : null}
          {success ? <div className="checkout-success">{success}</div> : null}

          <button type="submit" className="btn btn-primary checkout-submit" disabled={loading}>
            {loading ? (mode === 'reset' ? 'Sending…' : 'Signing in…') : mode === 'reset' ? 'Send Reset Email' : 'Sign In'}
          </button>

          <p className="checkout-secure">
            {mode === 'signin' ? (
              <button type="button" className="login-inline-link" onClick={() => {
                setMode('reset');
                setError('');
                setSuccess('');
              }}>
                Forgot password?
              </button>
            ) : (
              <button type="button" className="login-inline-link" onClick={() => {
                setMode('signin');
                setError('');
                setSuccess('');
              }}>
                Back to sign in
              </button>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}
