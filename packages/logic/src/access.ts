import type { Dealership, SeatSummary, SubscriptionPlan } from '@vinie/types'

const PLAN_SEAT_LIMITS: Record<SubscriptionPlan, number> = {
  starter: 15,
  pro: 40,
  performance: 100,
}

const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  starter: 'Base',
  pro: 'Pro',
  performance: 'Prime',
}

export function getDealershipSeatLimit(
  dealership: Pick<Dealership, 'seatLimit' | 'subscriptionPlan'>,
): number | null {
  if (typeof dealership.seatLimit === 'number' && Number.isFinite(dealership.seatLimit)) {
    return dealership.seatLimit
  }
  if (dealership.subscriptionPlan && dealership.subscriptionPlan in PLAN_SEAT_LIMITS) {
    return PLAN_SEAT_LIMITS[dealership.subscriptionPlan]
  }
  return null
}

export function getSubscriptionPlanLabel(plan?: SubscriptionPlan | null): string {
  if (!plan) return 'Base'
  return PLAN_LABELS[plan] ?? plan
}

export function hasActiveSubscription(
  dealership: Pick<Dealership, 'subscriptionStatus'>,
): boolean {
  return (
    dealership.subscriptionStatus === 'active' ||
    dealership.subscriptionStatus === 'trialing'
  )
}

export function buildSeatSummary(
  dealership: Pick<Dealership, 'seatLimit' | 'subscriptionPlan'>,
  members: Array<{ isActive: boolean }>,
  invites: Array<{ status: 'pending' | 'accepted' | 'canceled' }>,
): SeatSummary {
  const seatLimit = getDealershipSeatLimit(dealership)
  const activeMembers = members.filter((m) => m.isActive).length
  const pendingInvites = invites.filter((i) => i.status === 'pending').length
  const allocatedSeats = activeMembers + pendingInvites
  return {
    seatLimit,
    activeMembers,
    pendingInvites,
    allocatedSeats,
    remainingSeats: seatLimit == null ? null : Math.max(seatLimit - allocatedSeats, 0),
  }
}
