import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { logger } from 'firebase-functions'
import { adminAuth, FieldValue, db } from './firebase.js'
import {
  assertAdmin,
  assertInviteUsable,
  createUniqueInviteCode,
  ensureSeatAvailable,
  generateInviteToken,
  getInviteByToken,
  membershipDocId,
  normalizeEmail,
  normalizeRole,
  requireAuth,
} from './helpers.js'

interface InvitePayload {
  email?: string
  role?: string
}

interface ResendInvitePayload {
  inviteId?: string
}

interface RedeemInvitePayload {
  token?: string
}

interface AccessPayload {
  membershipId?: string
  isActive?: boolean
}

interface InviteRecord {
  code?: string
  dealershipId?: string
  email?: string
  role?: string
  status?: string
  expiresAt?: FirebaseFirestore.Timestamp | null
  token?: string
}

interface MembershipRecord {
  dealershipId?: string
  role?: string
  isActive?: boolean
  userId?: string
}

function inviteExpiryDate(): Date {
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
}

async function createInvite(
  uid: string,
  payload: InvitePayload,
  { returnCodeOnly = false }: { returnCodeOnly?: boolean } = {},
) {
  const dealershipId = await assertAdmin(uid)
  await ensureSeatAvailable(dealershipId)

  const email = normalizeEmail(payload.email)
  const role = normalizeRole(payload.role)
  const code = await createUniqueInviteCode()
  const token = generateInviteToken()
  const expiresAt = inviteExpiryDate()

  const inviteRef = db.collection('invites').doc()
  await inviteRef.set({
    code,
    token,
    dealershipId,
    email,
    role,
    status: 'pending',
    expiresAt,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    createdBy: uid,
  })

  return returnCodeOnly ? { code } : { ok: true, code, token }
}

export const createInviteLink = onCall<InvitePayload>(async (request) => {
  const { auth } = requireAuth(request)
  return createInvite(auth.uid, request.data)
})

export const createInviteCode = onCall<InvitePayload>(async (request) => {
  const { auth } = requireAuth(request)
  return createInvite(auth.uid, request.data, { returnCodeOnly: true })
})

export const resendInviteLink = onCall<ResendInvitePayload>(async (request) => {
  const { auth } = requireAuth(request)
  const inviteId = request.data.inviteId?.trim()
  if (!inviteId) {
    throw new HttpsError('invalid-argument', 'An invite ID is required.')
  }

  const dealershipId = await assertAdmin(auth.uid)
  const inviteRef = db.collection('invites').doc(inviteId)
  const inviteSnap = await inviteRef.get()
  if (!inviteSnap.exists) {
    throw new HttpsError('not-found', 'Invite not found.')
  }

  const invite = inviteSnap.data() as InviteRecord
  assertInviteUsable(invite)
  if (invite.dealershipId !== dealershipId) {
    throw new HttpsError('permission-denied', 'You cannot manage invites for another dealership.')
  }

  await inviteRef.update({
    code: await createUniqueInviteCode(),
    token: generateInviteToken(),
    expiresAt: inviteExpiryDate(),
    updatedAt: FieldValue.serverTimestamp(),
    resentAt: FieldValue.serverTimestamp(),
  })

  const refreshedInvite = await inviteRef.get()
  const data = refreshedInvite.data() as InviteRecord
  return {
    ok: true,
    code: data.code ?? '',
    token: typeof data.token === 'string' ? data.token : undefined,
  }
})

export const redeemInviteLink = onCall<RedeemInvitePayload>(async (request) => {
  const token = request.data.token?.trim()
  if (!token) {
    throw new HttpsError('invalid-argument', 'An invite token is required.')
  }

  const inviteSnap = await getInviteByToken(token)
  if (!inviteSnap) {
    throw new HttpsError('not-found', 'Invite token not found.')
  }

  const invite = inviteSnap.data() as InviteRecord
  assertInviteUsable(invite)
  if (!invite.email || !invite.dealershipId || !invite.role) {
    throw new HttpsError('failed-precondition', 'The invite record is incomplete.')
  }
  const inviteEmail = invite.email
  const dealershipId = invite.dealershipId
  const role = invite.role

  let userRecord
  try {
    userRecord = await adminAuth.getUserByEmail(inviteEmail)
  } catch {
    userRecord = await adminAuth.createUser({
      email: inviteEmail,
      emailVerified: true,
      displayName: inviteEmail.split('@')[0] || 'Vinie User',
    })
  }

  const membershipRef = db
    .collection('memberships')
    .doc(membershipDocId(userRecord.uid, dealershipId))
  const userRef = db.collection('users').doc(userRecord.uid)

  await db.runTransaction(async (transaction) => {
    const existingUser = await transaction.get(userRef)
    if (!existingUser.exists) {
      transaction.set(userRef, {
        email: inviteEmail,
        name: userRecord.displayName || inviteEmail.split('@')[0] || 'Vinie User',
        status: 'active',
        currentDealershipId: dealershipId,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
    } else {
      transaction.update(userRef, {
        email: inviteEmail,
        currentDealershipId: dealershipId,
        updatedAt: FieldValue.serverTimestamp(),
      })
    }

    transaction.set(
      membershipRef,
      {
        userId: userRecord.uid,
        dealershipId,
        role,
        isActive: true,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.update(inviteSnap.ref, {
      status: 'accepted',
      acceptedAt: FieldValue.serverTimestamp(),
      acceptedBy: userRecord.uid,
      updatedAt: FieldValue.serverTimestamp(),
    })
  })

  const customToken = await adminAuth.createCustomToken(userRecord.uid)
  return { customToken }
})

export const setMembershipAccessState = onCall<AccessPayload>(async (request) => {
  const { auth } = requireAuth(request)
  const membershipId = request.data.membershipId?.trim()
  if (!membershipId) {
    throw new HttpsError('invalid-argument', 'A membership ID is required.')
  }
  if (typeof request.data.isActive !== 'boolean') {
    throw new HttpsError('invalid-argument', 'An isActive boolean is required.')
  }

  const dealershipId = await assertAdmin(auth.uid)

  await db.runTransaction(async (transaction) => {
    const membershipRef = db.collection('memberships').doc(membershipId)
    const membershipSnap = await transaction.get(membershipRef)
    if (!membershipSnap.exists) {
      throw new HttpsError('not-found', 'Membership not found.')
    }

    const membership = membershipSnap.data() as MembershipRecord
    if (membership.dealershipId !== dealershipId) {
      throw new HttpsError('permission-denied', 'You cannot edit this membership.')
    }
    if (!membership.userId || membership.userId === auth.uid) {
      throw new HttpsError('failed-precondition', 'You cannot change your own access from this screen.')
    }

    if (!request.data.isActive && membership.role === 'admin') {
      const activeAdminSnapshot = await db
        .collection('memberships')
        .where('dealershipId', '==', dealershipId)
        .where('role', '==', 'admin')
        .where('isActive', '==', true)
        .get()
      const remainingAdminCount = activeAdminSnapshot.docs.filter((docSnap) => docSnap.id !== membershipId).length
      if (remainingAdminCount === 0) {
        throw new HttpsError(
          'failed-precondition',
          'Assign another active admin before deactivating the last admin.',
        )
      }
    }

    transaction.update(membershipRef, {
      isActive: request.data.isActive,
      updatedAt: FieldValue.serverTimestamp(),
    })
  })

  return { ok: true }
})

export const onInviteCreated = onDocumentCreated('invites/{inviteId}', async (event) => {
  const invite = event.data?.data()
  if (!invite) return

  logger.info('Invite created without email delivery integration.', {
    inviteId: event.params.inviteId,
    dealershipId: invite.dealershipId,
    email: invite.email,
  })
})
