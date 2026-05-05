import { randomBytes } from 'node:crypto'
import {
  type QueryDocumentSnapshot,
  Timestamp,
  type Transaction,
} from 'firebase-admin/firestore'
import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https'
import { db } from './firebase.js'

const ROLE_VALUES = new Set(['admin', 'salesperson'])
const PLAN_SEAT_LIMITS: Record<string, number> = {
  starter: 15,
  pro: 40,
  performance: 100,
}

type AuthenticatedRequest<T> = CallableRequest<T> & {
  auth: NonNullable<CallableRequest<T>['auth']>
}

interface UserProfileRecord {
  currentDealershipId?: string
}

interface MembershipRecord {
  dealershipId?: string
  role?: string
  isActive?: boolean
  userId?: string
}

interface DealershipRecord {
  seatLimit?: number | null
  subscriptionPlan?: string | null
}

interface InviteRecord {
  dealershipId?: string
  role?: string
  email?: string
  status?: string
  expiresAt?: Timestamp | null
}

export function requireAuth<T>(request: CallableRequest<T>): AuthenticatedRequest<T> {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'You must be logged in to call this function.')
  }
  return request as AuthenticatedRequest<T>
}

export function normalizeName(value: unknown, fieldName: string): string {
  if (typeof value !== 'string') {
    throw new HttpsError('invalid-argument', `${fieldName} is required.`)
  }
  const trimmed = value.trim()
  if (!trimmed) {
    throw new HttpsError('invalid-argument', `${fieldName} is required.`)
  }
  return trimmed
}

export function normalizeEmail(value: unknown): string {
  if (typeof value !== 'string') {
    throw new HttpsError('invalid-argument', 'A valid email is required.')
  }
  const normalized = value.trim().toLowerCase()
  if (!normalized || !normalized.includes('@')) {
    throw new HttpsError('invalid-argument', 'A valid email is required.')
  }
  return normalized
}

export function normalizeRole(value: unknown): 'admin' | 'salesperson' {
  if (typeof value !== 'string') {
    throw new HttpsError('invalid-argument', 'A valid role is required.')
  }
  const normalized = value.trim().toLowerCase()
  if (!ROLE_VALUES.has(normalized)) {
    throw new HttpsError('invalid-argument', 'Role must be admin or salesperson.')
  }
  return normalized as 'admin' | 'salesperson'
}

export function membershipDocId(userId: string, dealershipId: string): string {
  return `${userId}_${dealershipId}`
}

export async function getCurrentDealershipId(uid: string): Promise<string> {
  const userSnap = await db.collection('users').doc(uid).get()
  if (!userSnap.exists) {
    throw new HttpsError('failed-precondition', 'No user profile exists for this account.')
  }

  const dealershipId = (userSnap.data() as UserProfileRecord).currentDealershipId?.trim()
  if (!dealershipId) {
    throw new HttpsError('failed-precondition', 'This account is not assigned to a dealership.')
  }
  return dealershipId
}

export async function assertAdmin(uid: string): Promise<string> {
  const dealershipId = await getCurrentDealershipId(uid)
  const membershipSnap = await db
    .collection('memberships')
    .doc(membershipDocId(uid, dealershipId))
    .get()

  if (!membershipSnap.exists) {
    throw new HttpsError('permission-denied', 'No dealership membership was found for this user.')
  }

  const membership = membershipSnap.data() as MembershipRecord
  if (!membership.isActive || membership.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Only active admins can perform this action.')
  }

  return dealershipId
}

export async function ensureSeatAvailable(dealershipId: string): Promise<void> {
  const dealershipSnap = await db.collection('dealerships').doc(dealershipId).get()
  if (!dealershipSnap.exists) {
    throw new HttpsError('not-found', 'The dealership could not be found.')
  }

  const dealership = dealershipSnap.data() as DealershipRecord
  const seatLimit = getSeatLimit(dealership)
  if (seatLimit == null) return

  const [activeMembersSnap, pendingInvitesSnap] = await Promise.all([
    db
      .collection('memberships')
      .where('dealershipId', '==', dealershipId)
      .where('isActive', '==', true)
      .get(),
    db
      .collection('invites')
      .where('dealershipId', '==', dealershipId)
      .where('status', '==', 'pending')
      .get(),
  ])

  if (activeMembersSnap.size + pendingInvitesSnap.size >= seatLimit) {
    throw new HttpsError(
      'failed-precondition',
      'No seats are left on this plan. Remove a user or upgrade before inviting someone new.',
    )
  }
}

export function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  const bytes = randomBytes(6)
  for (const byte of bytes) {
    code += alphabet[byte % alphabet.length]
  }
  return code
}

export function generateInviteToken(): string {
  return randomBytes(24).toString('hex')
}

export async function getInviteByCode(code: string): Promise<QueryDocumentSnapshot | null> {
  const snapshot = await db
    .collection('invites')
    .where('code', '==', code)
    .where('status', '==', 'pending')
    .limit(1)
    .get()
  return snapshot.docs[0] ?? null
}

export async function getInviteByToken(token: string): Promise<QueryDocumentSnapshot | null> {
  const snapshot = await db
    .collection('invites')
    .where('token', '==', token)
    .where('status', '==', 'pending')
    .limit(1)
    .get()
  return snapshot.docs[0] ?? null
}

export function assertInviteUsable(invite: InviteRecord): void {
  if (invite.status !== 'pending') {
    throw new HttpsError('failed-precondition', 'This invite is no longer active.')
  }
  const expiresAt = invite.expiresAt
  if (expiresAt instanceof Timestamp && expiresAt.toMillis() < Date.now()) {
    throw new HttpsError('deadline-exceeded', 'This invite has expired.')
  }
}

export async function createUniqueInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateInviteCode()
    const existing = await db
      .collection('invites')
      .where('code', '==', code)
      .limit(1)
      .get()
    if (existing.empty) return code
  }
  throw new HttpsError('resource-exhausted', 'Unable to generate a unique invite code.')
}

export function transactionSeatLimit(dealership: DealershipRecord): number | null {
  return getSeatLimit(dealership)
}

export async function assertCanDeactivateMembership(
  transaction: Transaction,
  membershipId: string,
): Promise<{
  membershipRefPath: string
  membership: MembershipRecord
}> {
  const membershipRef = db.collection('memberships').doc(membershipId)
  const membershipSnap = await transaction.get(membershipRef)
  if (!membershipSnap.exists) {
    throw new HttpsError('not-found', 'The selected membership could not be found.')
  }

  const membership = membershipSnap.data() as MembershipRecord
  if (!membership.dealershipId || !membership.userId) {
    throw new HttpsError('failed-precondition', 'The selected membership record is incomplete.')
  }

  return {
    membershipRefPath: membershipRef.path,
    membership,
  }
}

function getSeatLimit(dealership: DealershipRecord): number | null {
  if (typeof dealership.seatLimit === 'number' && Number.isFinite(dealership.seatLimit)) {
    return dealership.seatLimit
  }
  if (dealership.subscriptionPlan && PLAN_SEAT_LIMITS[dealership.subscriptionPlan]) {
    return PLAN_SEAT_LIMITS[dealership.subscriptionPlan]
  }
  return null
}
