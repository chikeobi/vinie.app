import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { httpsCallable, type Functions } from 'firebase/functions'
import type { AccessBundle, Dealership, Membership, UserProfile } from '@vinie/types'

export interface SignupPayload {
  fullName: string
  dealershipName?: string
  inviteCode?: string
}

export async function getAccessBundle(
  db: Firestore,
  uid: string,
): Promise<AccessBundle | null> {
  const userSnap = await getDoc(doc(db, 'users', uid))
  if (!userSnap.exists()) return null

  const userProfile = { id: userSnap.id, ...userSnap.data() } as UserProfile

  const membershipSnaps = await getDocs(
    query(
      collection(db, 'memberships'),
      where('userId', '==', uid),
      where('dealershipId', '==', userProfile.currentDealershipId),
      limit(1),
    ),
  )
  if (membershipSnaps.empty) return null

  const membership = {
    id: membershipSnaps.docs[0].id,
    ...membershipSnaps.docs[0].data(),
  } as Membership

  const dealershipSnap = await getDoc(doc(db, 'dealerships', membership.dealershipId))
  if (!dealershipSnap.exists()) return null

  const dealership = { id: dealershipSnap.id, ...dealershipSnap.data() } as Dealership
  return { userProfile, membership, dealership }
}

export async function completeSignup(
  functions: Functions,
  payload: SignupPayload,
): Promise<void> {
  const callable = httpsCallable<SignupPayload, { ok: boolean }>(
    functions,
    'completeSignup',
  )
  await callable({
    fullName: payload.fullName.trim(),
    ...(payload.dealershipName ? { dealershipName: payload.dealershipName.trim() } : {}),
    ...(payload.inviteCode ? { inviteCode: payload.inviteCode.trim().toUpperCase() } : {}),
  })
}

interface MembershipRecord {
  dealershipId: string
  role: string
  isActive: boolean
}

export async function deleteUserAccountData(db: Firestore, userId: string): Promise<void> {
  const userMembershipsQuery = query(
    collection(db, 'memberships'),
    where('userId', '==', userId),
  )
  const userMembershipSnaps = await getDocs(userMembershipsQuery)

  const protectedDealerships = await Promise.all(
    userMembershipSnaps.docs.map(async (membershipDoc) => {
      const membership = membershipDoc.data() as MembershipRecord
      if (membership.role !== 'admin' || !membership.isActive) return null

      const activeAdminsSnaps = await getDocs(
        query(
          collection(db, 'memberships'),
          where('dealershipId', '==', membership.dealershipId),
          where('role', '==', 'admin'),
          where('isActive', '==', true),
        ),
      )
      if (activeAdminsSnaps.size > 1) return null

      const dealershipSnap = await getDoc(doc(db, 'dealerships', membership.dealershipId))
      return dealershipSnap.exists()
        ? (dealershipSnap.data().name as string) || 'this dealership'
        : 'this dealership'
    }),
  )

  const blocked = protectedDealerships.filter((name): name is string => Boolean(name))
  if (blocked.length > 0) {
    throw new Error(
      `You are the last active admin for ${blocked.join(', ')}. Assign another admin before deleting your account.`,
    )
  }

  const batch = writeBatch(db)
  userMembershipSnaps.docs.forEach((d) => batch.delete(d.ref))
  batch.delete(doc(db, 'users', userId))
  await batch.commit()
}
