import type { Role, SubscriptionStatus, SubscriptionPlan, BillingCycle } from './access'

export interface UserProfile {
  id: string
  email: string
  name: string
  status: 'active' | 'disabled'
  currentDealershipId: string
}

export interface Dealership {
  id: string
  name: string
  status: 'active' | 'inactive'
  subscriptionStatus: SubscriptionStatus
  billingCycle: BillingCycle
  subscriptionGraceUntil: string | null
  stripeCustomerId?: string | null
  stripeSubscriptionId?: string | null
  stripePriceId?: string | null
  subscriptionPlan?: SubscriptionPlan | null
  seatLimit?: number | null
  subscriptionCurrentPeriodEnd?: string | null
  cancelAtPeriodEnd?: boolean
}

export interface Membership {
  id: string
  userId: string
  dealershipId: string
  role: Role
  isActive: boolean
}

export interface AccessBundle {
  userProfile: UserProfile
  membership: Membership
  dealership: Dealership
}

export interface TeamMember {
  membershipId: string
  userId: string
  name: string
  email: string
  role: Role
  isActive: boolean
}

export interface PendingInvite {
  id: string
  code: string
  email: string
  role: Role
  status: 'pending' | 'accepted' | 'canceled'
  expiresAt: Date | null
  createdAt: Date | null
}

export interface DashboardMetrics {
  totalMembers: number
  activeMembers: number
  inactiveMembers: number
  pendingInvites: number
  managers: number
  salespeople: number
}

export interface SeatSummary {
  seatLimit: number | null
  activeMembers: number
  pendingInvites: number
  allocatedSeats: number
  remainingSeats: number | null
}
