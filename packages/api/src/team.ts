import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore'
import { httpsCallable, type Functions } from 'firebase/functions'
import type { DashboardMetrics, PendingInvite, Role, TeamMember } from '@vinie/types'

export interface CreatedInvite {
  code: string
  token?: string
}

export async function listTeamMembers(
  db: Firestore,
  dealershipId: string,
): Promise<TeamMember[]> {
  const snaps = await getDocs(
    query(collection(db, 'memberships'), where('dealershipId', '==', dealershipId)),
  )
  const members = await Promise.all(
    snaps.docs.map(async (membershipDoc) => {
      const data = membershipDoc.data()
      const userSnap = await getDoc(doc(db, 'users', data.userId as string))
      const userData = userSnap.exists()
        ? userSnap.data()
        : { name: 'Unknown', email: 'Unknown' }
      return {
        membershipId: membershipDoc.id,
        userId: data.userId,
        name: userData.name,
        email: userData.email,
        role: data.role,
        isActive: data.isActive,
      } as TeamMember
    }),
  )
  return members.sort((a, b) => a.name.localeCompare(b.name))
}

export async function listPendingInvites(
  db: Firestore,
  dealershipId: string,
): Promise<PendingInvite[]> {
  const snaps = await getDocs(
    query(
      collection(db, 'invites'),
      where('dealershipId', '==', dealershipId),
      where('status', '==', 'pending'),
    ),
  )
  const invites = snaps.docs.map((d) => {
    const data = d.data()
    return {
      id: d.id,
      code: data.code ?? '',
      email: data.email,
      role: data.role,
      status: data.status,
      expiresAt: data.expiresAt?.toDate?.() ?? null,
      createdAt: data.createdAt?.toDate?.() ?? null,
    } as PendingInvite
  })
  return invites.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
}

export async function createInviteLink(
  functions: Functions,
  email: string,
  role: Role,
): Promise<CreatedInvite> {
  const callable = httpsCallable<
    { email: string; role: Role },
    { ok: boolean; code: string; token?: string }
  >(
    functions,
    'createInviteLink',
  )
  const result = await callable({ email: email.trim().toLowerCase(), role })
  return {
    code: result.data.code,
    token: result.data.token,
  }
}

export async function resendInviteLink(
  functions: Functions,
  inviteId: string,
): Promise<CreatedInvite> {
  const callable = httpsCallable<
    { inviteId: string },
    { ok: boolean; code: string; token?: string }
  >(
    functions,
    'resendInviteLink',
  )
  const result = await callable({ inviteId })
  return {
    code: result.data.code,
    token: result.data.token,
  }
}

export async function redeemInviteLink(
  functions: Functions,
  token: string,
): Promise<string> {
  const callable = httpsCallable<{ token: string }, { customToken: string }>(
    functions,
    'redeemInviteLink',
  )
  const result = await callable({ token })
  return result.data.customToken
}

export async function setMembershipActive(
  functions: Functions,
  membershipId: string,
  isActive: boolean,
): Promise<void> {
  const callable = httpsCallable<
    { membershipId: string; isActive: boolean },
    { ok: boolean }
  >(functions, 'setMembershipAccessState')
  await callable({ membershipId, isActive })
}

export async function cancelInvite(db: Firestore, inviteId: string): Promise<void> {
  await updateDoc(doc(db, 'invites', inviteId), {
    status: 'canceled',
    updatedAt: serverTimestamp(),
  })
}

export async function getDashboardMetrics(
  db: Firestore,
  dealershipId: string,
): Promise<DashboardMetrics> {
  const [members, invites] = await Promise.all([
    listTeamMembers(db, dealershipId),
    listPendingInvites(db, dealershipId),
  ])
  const activeMembers = members.filter((m) => m.isActive).length
  const admins = members.filter((m) => m.role === 'admin').length
  const salespeople = members.filter((m) => m.role === 'salesperson').length
  return {
    totalMembers: members.length,
    activeMembers,
    inactiveMembers: members.length - activeMembers,
    pendingInvites: invites.length,
    managers: admins,
    salespeople,
  }
}
