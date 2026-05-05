import { onRequest } from 'firebase-functions/v2/https'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { requireAuth } from './helpers.js'

interface CheckoutPayload {
  plan?: string
  billingCycle?: string
  successUrl?: string
  cancelUrl?: string
}

interface PortalPayload {
  returnUrl?: string
}

function requireUrl(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpsError('invalid-argument', `${label} is required.`)
  }

  try {
    const url = new URL(value)
    return url.toString()
  } catch {
    throw new HttpsError('invalid-argument', `${label} must be a valid URL.`)
  }
}

export const createCheckoutSession = onCall<CheckoutPayload>(async (request) => {
  requireAuth(request)
  const successUrl = requireUrl(request.data.successUrl, 'A success URL')
  requireUrl(request.data.cancelUrl, 'A cancel URL')

  // Stripe wiring has not been migrated into this monorepo yet.
  // Preserve the previous stub behavior so the client flow remains callable.
  return { url: successUrl }
})

export const createBillingPortalSession = onCall<PortalPayload>(async (request) => {
  requireAuth(request)
  const returnUrl = requireUrl(request.data.returnUrl, 'A return URL')
  return { url: returnUrl }
})

export const stripeWebhook = onRequest(async (_req, res) => {
  res.status(200).json({ received: true })
})
