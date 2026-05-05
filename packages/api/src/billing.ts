import { httpsCallable, type Functions } from 'firebase/functions'
import type { BillingCycle, SubscriptionPlan } from '@vinie/types'

export interface CheckoutParams {
  plan: SubscriptionPlan
  billingCycle: BillingCycle
  successUrl: string
  cancelUrl: string
}

export async function createCheckoutSession(
  functions: Functions,
  params: CheckoutParams,
): Promise<string> {
  const callable = httpsCallable<CheckoutParams, { url: string }>(
    functions,
    'createCheckoutSession',
  )
  const result = await callable(params)
  if (!result.data?.url) throw new Error('Stripe checkout URL was not returned.')
  return result.data.url
}

export async function createBillingPortalSession(
  functions: Functions,
  returnUrl: string,
): Promise<string> {
  const callable = httpsCallable<{ returnUrl: string }, { url: string }>(
    functions,
    'createBillingPortalSession',
  )
  const result = await callable({ returnUrl })
  if (!result.data?.url) throw new Error('Stripe billing portal URL was not returned.')
  return result.data.url
}
