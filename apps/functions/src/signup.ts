import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { FieldValue, db } from './firebase.js'
import {
  assertInviteUsable,
  getInviteByCode,
  membershipDocId,
  normalizeName,
  requireAuth,
} from './helpers.js'

interface SignupPayload {
  fullName?: string
  dealershipName?: string
  inviteCode?: string
}

interface InviteRecord {
  dealershipId?: string
  email?: string
  role?: string
  status?: string
  expiresAt?: FirebaseFirestore.Timestamp | null
}

export const completeSignup = onCall<SignupPayload>(async (request) => {
  const { auth } = requireAuth(request)
  const fullName = normalizeName(request.data.fullName, 'Full name')
  const dealershipName = request.data.dealershipName?.trim()
  const inviteCode = request.data.inviteCode?.trim().toUpperCase()

  if (dealershipName && inviteCode) {
    throw new HttpsError(
      'invalid-argument',
      'Provide either a dealership name or an invite code, not both.',
    )
  }

  if (!dealershipName && !inviteCode) {
    throw new HttpsError(
      'invalid-argument',
      'A dealership name or invite code is required to finish signup.',
    )
  }

  const userRef = db.collection('users').doc(auth.uid)
  const existingUser = await userRef.get()
  if (existingUser.exists) {
    throw new HttpsError('already-exists', 'This account has already been provisioned.')
  }

  const now = Date.now()
  const trialEndsAtIso = new Date(now + 14 * 24 * 60 * 60 * 1000).toISOString()
  const email = auth.token.email
  if (typeof email !== 'string' || !email.trim()) {
    throw new HttpsError('failed-precondition', 'The signed-in account does not have an email address.')
  }

  if (inviteCode) {
    const inviteSnap = await getInviteByCode(inviteCode)
    if (!inviteSnap) {
      throw new HttpsError('not-found', 'Invite code not found.')
    }

    const invite = inviteSnap.data() as InviteRecord
    assertInviteUsable(invite)
    if (!invite.dealershipId || !invite.role) {
      throw new HttpsError('failed-precondition', 'The invite record is incomplete.')
    }
    const dealershipId = invite.dealershipId
    const role = invite.role

    if (invite.email?.trim().toLowerCase() !== email.trim().toLowerCase()) {
      throw new HttpsError(
        'permission-denied',
        'This invite was created for a different email address.',
      )
    }

    const membershipRef = db
      .collection('memberships')
      .doc(membershipDocId(auth.uid, dealershipId))

    await db.runTransaction(async (transaction) => {
      const dealershipRef = db.collection('dealerships').doc(dealershipId)
      const dealershipSnap = await transaction.get(dealershipRef)
      if (!dealershipSnap.exists) {
        throw new HttpsError('not-found', 'The invited dealership no longer exists.')
      }

      transaction.set(userRef, {
        email: email.trim().toLowerCase(),
        name: fullName,
        status: 'active',
        currentDealershipId: dealershipId,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
      transaction.set(membershipRef, {
        userId: auth.uid,
        dealershipId,
        role,
        isActive: true,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
      transaction.update(inviteSnap.ref, {
        status: 'accepted',
        acceptedAt: FieldValue.serverTimestamp(),
        acceptedBy: auth.uid,
        updatedAt: FieldValue.serverTimestamp(),
      })
    })

    return { ok: true }
  }

  const dealershipRef = db.collection('dealerships').doc()
  const membershipRef = db
    .collection('memberships')
    .doc(membershipDocId(auth.uid, dealershipRef.id))

  await db.runTransaction(async (transaction) => {
    transaction.set(dealershipRef, {
      name: dealershipName,
      status: 'active',
      subscriptionStatus: 'trialing',
      billingCycle: 'monthly',
      subscriptionGraceUntil: trialEndsAtIso,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      stripePriceId: null,
      subscriptionPlan: 'starter',
      seatLimit: 15,
      subscriptionCurrentPeriodEnd: trialEndsAtIso,
      cancelAtPeriodEnd: false,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(userRef, {
      email: email.trim().toLowerCase(),
      name: fullName,
      status: 'active',
      currentDealershipId: dealershipRef.id,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(membershipRef, {
      userId: auth.uid,
      dealershipId: dealershipRef.id,
      role: 'admin',
      isActive: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
  })

  return { ok: true }
})
