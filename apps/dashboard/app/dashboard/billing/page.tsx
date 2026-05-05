'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { AlertCircle, CreditCard, RefreshCw } from 'lucide-react'
import { createBillingPortalSession, createCheckoutSession, listPendingInvites, listTeamMembers } from '@vinie/api'
import { buildSeatSummary, getSubscriptionPlanLabel } from '@vinie/logic'
import type { BillingCycle, SubscriptionPlan } from '@vinie/types'
import { useAuth } from '@/context/AuthContext'
import { getFirebaseDb, getFirebaseFunctions } from '@/lib/firebase'
import PageHeader from '@/components/PageHeader'

type BillingAction =
  | 'starter-monthly'
  | 'starter-yearly'
  | 'pro-monthly'
  | 'pro-yearly'
  | 'performance-monthly'
  | 'performance-yearly'
  | 'portal'
  | null

const PLAN_COPY: Record<
  SubscriptionPlan,
  {
    title: string
    monthlyPrice: string
    yearlyPrice: string
    description: string
    features: string[]
    primary?: boolean
  }
> = {
  starter: {
    title: 'Base',
    monthlyPrice: '$299/mo',
    yearlyPrice: '$2,976/yr',
    description: 'For smaller dealerships getting started with sales intelligence.',
    features: ['Up to 15 users', 'Unlimited VIN scans', 'Instant vehicle sales intelligence', 'iOS & Android app'],
  },
  pro: {
    title: 'Pro',
    monthlyPrice: '$499/mo',
    yearlyPrice: '$4,968/yr',
    description: 'For active dealerships with larger used car inventory.',
    features: ['Up to 40 users', 'Unlimited VIN scans', 'Advanced sales insights', 'Market comparison data', 'Objection handling guidance'],
    primary: true,
  },
  performance: {
    title: 'Prime',
    monthlyPrice: '$899/mo',
    yearlyPrice: '$8,952/yr',
    description: 'For high-volume dealerships and dealer groups.',
    features: ['Up to 100 users', 'Unlimited VIN scans', 'Priority AI processing', 'Advanced market intelligence', 'Sales performance analytics', 'Priority support'],
  },
}

function statusColor(status?: string | null) {
  if (status === 'active' || status === 'trialing') return '#34C759'
  if (status === 'past_due') return '#FF9500'
  return '#FF3B30'
}

function formatDate(value?: string | null) {
  if (!value) return 'Not available'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Not available' : date.toLocaleDateString()
}

export default function BillingPage() {
  const searchParams = useSearchParams()
  const { accessBundle, currentDealershipId, refreshAccess } = useAuth()
  const [seatSummary, setSeatSummary] = useState<ReturnType<typeof buildSeatSummary> | null>(null)
  const [loadingUsage, setLoadingUsage] = useState(true)
  const [billingAction, setBillingAction] = useState<BillingAction>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const checkoutState = searchParams.get('checkout')
  const dealership = accessBundle?.dealership ?? null
  const hasStripeCustomer = Boolean(dealership?.stripeCustomerId)

  const loadSeatUsage = async () => {
    if (!currentDealershipId || !dealership) {
      setSeatSummary(null)
      setLoadingUsage(false)
      return
    }

    setLoadingUsage(true)
    try {
      const [members, invites] = await Promise.all([
        listTeamMembers(getFirebaseDb(), currentDealershipId),
        listPendingInvites(getFirebaseDb(), currentDealershipId),
      ])
      setSeatSummary(buildSeatSummary(dealership, members, invites))
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to load current seat usage.')
    } finally {
      setLoadingUsage(false)
    }
  }

  useEffect(() => {
    if (checkoutState === 'success') {
      void refreshAccess()
    }
  }, [checkoutState, refreshAccess])

  useEffect(() => {
    void loadSeatUsage()
  }, [currentDealershipId, dealership?.seatLimit, dealership?.subscriptionPlan])

  const statusLabel = useMemo(() => {
    return dealership?.subscriptionStatus ? dealership.subscriptionStatus.replace('_', ' ') : 'unknown'
  }, [dealership?.subscriptionStatus])

  async function startCheckoutFlow(plan: SubscriptionPlan, billingCycle: BillingCycle) {
    try {
      setErrorMessage(null)
      setBillingAction(`${plan}-${billingCycle}`)
      const baseUrl = window.location.origin
      const url = await createCheckoutSession(getFirebaseFunctions(), {
        plan,
        billingCycle,
        successUrl: `${baseUrl}/dashboard/billing?checkout=success`,
        cancelUrl: `${baseUrl}/dashboard/billing?checkout=cancelled`,
      })
      window.location.href = url
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to start Stripe checkout.')
      setBillingAction(null)
    }
  }

  async function openPortal() {
    try {
      setErrorMessage(null)
      setBillingAction('portal')
      const url = await createBillingPortalSession(getFirebaseFunctions(), `${window.location.origin}/dashboard/billing`)
      window.location.href = url
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to open the billing portal.')
      setBillingAction(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Billing & Plan"
        right={
          <button
            type="button"
            onClick={() => {
              void refreshAccess()
              void loadSeatUsage()
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full"
            aria-label="Refresh billing status"
          >
            <RefreshCw size={18} color="var(--text-secondary)" />
          </button>
        }
      />

      <div className="space-y-4 px-4 pt-5 pb-8">
        <div
          className="rounded-[var(--radius-card)] border bg-(--card) p-4"
          style={{ borderColor: 'var(--border)', boxShadow: 'var(--card-shadow)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wide text-(--text-secondary)">
                Current Status
              </p>
              <h2 className="mt-1 text-[22px] font-bold text-(--text-primary)">
                {dealership?.name ?? 'Dealership'}
              </h2>
            </div>
            <span
              className="rounded-full px-3 py-1 text-[12px] font-semibold uppercase"
              style={{
                backgroundColor: `${statusColor(dealership?.subscriptionStatus)}1A`,
                color: statusColor(dealership?.subscriptionStatus),
              }}
            >
              {statusLabel}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
              <p className="text-[12px] text-(--text-secondary)">Plan</p>
              <p className="mt-1 text-[16px] font-semibold text-(--text-primary)">
                {getSubscriptionPlanLabel(dealership?.subscriptionPlan)}
              </p>
            </div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
              <p className="text-[12px] text-(--text-secondary)">Renews On</p>
              <p className="mt-1 text-[16px] font-semibold text-(--text-primary)">
                {formatDate(dealership?.subscriptionCurrentPeriodEnd)}
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
            <p className="text-[12px] text-(--text-secondary)">Seat Usage</p>
            {loadingUsage ? (
              <p className="mt-1 text-[14px] text-(--text-secondary)">Loading seat usage…</p>
            ) : seatSummary ? (
              <>
                <p className="mt-1 text-[16px] font-semibold text-(--text-primary)">
                  {seatSummary.allocatedSeats} allocated
                  {seatSummary.seatLimit == null ? '' : ` of ${seatSummary.seatLimit}`}
                </p>
                <p className="mt-1 text-[13px] text-(--text-secondary)">
                  Active members: {seatSummary.activeMembers} • Pending invites: {seatSummary.pendingInvites} • Remaining:{' '}
                  {seatSummary.remainingSeats == null ? 'Unlimited' : seatSummary.remainingSeats}
                </p>
              </>
            ) : (
              <p className="mt-1 text-[14px] text-(--text-secondary)">Seat usage unavailable.</p>
            )}
          </div>
        </div>

        {checkoutState === 'success' ? (
          <div
            className="rounded-[var(--radius-card)] border px-4 py-3"
            style={{ borderColor: '#34C759', backgroundColor: 'rgba(52,199,89,0.08)' }}
          >
            <p className="text-[14px] font-semibold text-[#34C759]">Checkout submitted</p>
            <p className="mt-1 text-[13px] text-(--text-primary)">
              Stripe redirected back successfully. Refresh if the webhook has not updated your plan yet.
            </p>
          </div>
        ) : null}

        {checkoutState === 'cancelled' ? (
          <div
            className="rounded-[var(--radius-card)] border px-4 py-3"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--card)' }}
          >
            <p className="text-[14px] font-semibold text-(--text-primary)">Checkout cancelled</p>
            <p className="mt-1 text-[13px] text-(--text-secondary)">No billing changes were made.</p>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            className="rounded-[var(--radius-card)] border px-4 py-3"
            style={{ borderColor: '#FF3B30', backgroundColor: 'rgba(255,59,48,0.08)' }}
          >
            <div className="flex items-start gap-2">
              <AlertCircle size={18} color="#FF3B30" className="mt-0.5 shrink-0" />
              <div>
                <p className="text-[14px] font-semibold text-[#FF3B30]">Billing error</p>
                <p className="mt-1 text-[13px] text-(--text-primary)">{errorMessage}</p>
              </div>
            </div>
          </div>
        ) : null}

        {(['starter', 'pro', 'performance'] as SubscriptionPlan[]).map((plan) => {
          const copy = PLAN_COPY[plan]
          const monthlyAction = `${plan}-monthly` as BillingAction
          const yearlyAction = `${plan}-yearly` as BillingAction

          return (
            <div
              key={plan}
              className="rounded-[18px] border bg-(--card) p-4"
              style={{ borderColor: 'var(--border)', boxShadow: 'var(--card-shadow)' }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[20px] font-bold text-(--text-primary)">{copy.title}</h3>
                  <p className="mt-1 text-[14px] leading-6 text-(--text-secondary)">{copy.description}</p>
                </div>
                {copy.primary ? (
                  <span
                    className="rounded-full px-3 py-1 text-[11px] font-semibold uppercase"
                    style={{ backgroundColor: 'rgba(103,82,232,0.12)', color: 'var(--purple)' }}
                  >
                    Most Popular
                  </span>
                ) : null}
              </div>

              <div className="mt-4 flex items-baseline gap-4">
                <p className="text-[24px] font-bold text-(--text-primary)">{copy.monthlyPrice}</p>
                <p className="text-[14px] font-medium text-(--text-secondary)">
                  {copy.yearlyPrice} <span className="text-[12px]">Save 17%</span>
                </p>
              </div>

              <ul className="mt-4 space-y-2">
                {copy.features.map((feature) => (
                  <li key={feature} className="text-[14px] text-(--text-primary)">
                    • {feature}
                  </li>
                ))}
              </ul>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => void startCheckoutFlow(plan, 'monthly')}
                  disabled={billingAction === monthlyAction || billingAction === yearlyAction}
                  className="flex h-11 items-center justify-center rounded-xl text-[14px] font-semibold text-white disabled:opacity-60"
                  style={{ backgroundColor: copy.primary ? 'var(--purple)' : '#2B2733' }}
                >
                  {billingAction === monthlyAction ? 'Opening Checkout…' : `Choose ${copy.title} Monthly`}
                </button>
                <button
                  type="button"
                  onClick={() => void startCheckoutFlow(plan, 'yearly')}
                  disabled={billingAction === monthlyAction || billingAction === yearlyAction}
                  className="flex h-11 items-center justify-center rounded-xl border text-[14px] font-semibold text-(--text-primary) disabled:opacity-60"
                  style={{ borderColor: 'var(--border)' }}
                >
                  {billingAction === yearlyAction ? 'Opening Checkout…' : `Choose ${copy.title} Yearly`}
                </button>
              </div>
            </div>
          )
        })}

        {hasStripeCustomer ? (
          <button
            type="button"
            onClick={() => void openPortal()}
            disabled={billingAction === 'portal'}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border bg-(--card) text-[15px] font-semibold text-(--text-primary) disabled:opacity-60"
            style={{ borderColor: 'var(--border)', boxShadow: 'var(--card-shadow)' }}
          >
            <CreditCard size={18} />
            {billingAction === 'portal' ? 'Opening Billing Portal…' : 'Manage Billing Portal'}
          </button>
        ) : null}
      </div>
    </div>
  )
}
