import {
    collection,
    doc,
    getDoc,
    getDocs,
    limit,
    query,
    serverTimestamp,
    updateDoc,
    where,
    writeBatch,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { requireDb, requireFunctions } from '@/services/firebaseConfig';
import {
    buildSeatSummary,
    getDealershipSeatLimit,
    getSubscriptionPlanLabel,
    hasActiveSubscription,
    type SubscriptionPlan,
    type SubscriptionStatus,
} from '@/services/accessUtils';
export type { SubscriptionPlan, SubscriptionStatus } from '@/services/accessUtils';

export type Role = 'admin' | 'manager' | 'salesperson';
export type BillingCycle = 'monthly' | 'yearly';

export interface UserProfile {
    id: string;
    email: string;
    name: string;
    status: 'active' | 'disabled';
    currentDealershipId: string;
}

export interface Dealership {
    id: string;
    name: string;
    status: 'active' | 'inactive';
    subscriptionStatus: SubscriptionStatus;
    billingCycle: BillingCycle;
    subscriptionGraceUntil: string | null;
    stripeCustomerId?: string | null;
    stripeSubscriptionId?: string | null;
    stripePriceId?: string | null;
    subscriptionPlan?: SubscriptionPlan | null;
    seatLimit?: number | null;
    subscriptionCurrentPeriodEnd?: string | null;
    cancelAtPeriodEnd?: boolean;
}

export interface Membership {
    id: string;
    userId: string;
    dealershipId: string;
    role: Role;
    isActive: boolean;
}

export interface AccessBundle {
    userProfile: UserProfile;
    membership: Membership;
    dealership: Dealership;
}

export interface TeamMember {
    membershipId: string;
    userId: string;
    name: string;
    email: string;
    role: Role;
    isActive: boolean;
}

export interface PendingInvite {
    id: string;
    code: string;
    email: string;
    role: Role;
    status: 'pending' | 'accepted' | 'canceled';
    expiresAt: Date | null;
    createdAt: Date | null;
}

export interface DashboardMetrics {
    totalMembers: number;
    activeMembers: number;
    inactiveMembers: number;
    pendingInvites: number;
    managers: number;
    salespeople: number;
}

export interface SeatSummary {
    seatLimit: number | null;
    activeMembers: number;
    pendingInvites: number;
    allocatedSeats: number;
    remainingSeats: number | null;
}

interface AdminSignupParams {
    userId: string;
    email: string;
    fullName: string;
    dealershipName: string;
}

interface InviteSignupParams {
    userId: string;
    email: string;
    fullName: string;
    inviteCode: string;
}

interface MembershipRecord {
    dealershipId: string;
    role: Role;
    isActive: boolean;
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();
const generateInviteCode = () => Math.random().toString(36).slice(2, 8).toUpperCase();
export { buildSeatSummary, getDealershipSeatLimit, getSubscriptionPlanLabel, hasActiveSubscription };

export async function createDealershipWithAdmin({ userId, email, fullName, dealershipName }: AdminSignupParams): Promise<void> {
    const callable = httpsCallable<
        { fullName: string; dealershipName: string },
        { ok: boolean }
    >(requireFunctions(), 'completeSignup');

    await callable({
        fullName: fullName.trim(),
        dealershipName: dealershipName.trim(),
    });
}

export async function acceptInviteAndCreateMembership({ userId, email, fullName, inviteCode }: InviteSignupParams): Promise<void> {
    const callable = httpsCallable<
        { fullName: string; inviteCode: string },
        { ok: boolean }
    >(requireFunctions(), 'completeSignup');

    await callable({
        fullName: fullName.trim(),
        inviteCode: inviteCode.trim().toUpperCase(),
    });
}

export async function getAccessBundle(userId: string): Promise<AccessBundle | null> {
    const db = requireDb();
    const userSnap = await getDoc(doc(db, 'users', userId));
    if (!userSnap.exists()) {
        return null;
    }

    const userProfile = { id: userSnap.id, ...userSnap.data() } as UserProfile;
    const membershipQuery = query(
        collection(db, 'memberships'),
        where('userId', '==', userId),
        where('dealershipId', '==', userProfile.currentDealershipId),
        limit(1),
    );
    const membershipSnaps = await getDocs(membershipQuery);

    if (membershipSnaps.empty) {
        return null;
    }

    const membership = {
        id: membershipSnaps.docs[0].id,
        ...membershipSnaps.docs[0].data(),
    } as Membership;

    const dealershipSnap = await getDoc(doc(db, 'dealerships', membership.dealershipId));
    if (!dealershipSnap.exists()) {
        return null;
    }

    const dealership = { id: dealershipSnap.id, ...dealershipSnap.data() } as Dealership;
    return { userProfile, membership, dealership };
}

export async function createInvite(_dealershipId: string, email: string, role: Role, _createdByUserId: string): Promise<string> {
    const callable = httpsCallable<
        { email: string; role: Role },
        { code: string }
    >(requireFunctions(), 'createInviteCode');

    const result = await callable({
        email: normalizeEmail(email),
        role,
    });

    return result.data.code;
}

export async function listPendingInvites(dealershipId: string): Promise<PendingInvite[]> {
    const db = requireDb();
    const inviteQuery = query(
        collection(db, 'invites'),
        where('dealershipId', '==', dealershipId),
        where('status', '==', 'pending'),
    );
    const inviteSnaps = await getDocs(inviteQuery);

    const pendingInvites = inviteSnaps.docs.map((inviteDoc) => {
        const invite = inviteDoc.data();

        return {
            id: inviteDoc.id,
            code: invite.code,
            email: invite.email,
            role: invite.role,
            status: invite.status,
            expiresAt: invite.expiresAt?.toDate?.() ?? null,
            createdAt: invite.createdAt?.toDate?.() ?? null,
        } as PendingInvite;
    });

    return pendingInvites.sort((left, right) => {
        const leftTime = left.createdAt?.getTime() ?? 0;
        const rightTime = right.createdAt?.getTime() ?? 0;
        return rightTime - leftTime;
    });
}

export async function cancelInvite(inviteId: string): Promise<void> {
    const db = requireDb();
    await updateDoc(doc(db, 'invites', inviteId), {
        status: 'canceled',
        updatedAt: serverTimestamp(),
    });
}

export async function resendInvite(inviteId: string): Promise<string> {
    const db = requireDb();
    const nextCode = generateInviteCode();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await updateDoc(doc(db, 'invites', inviteId), {
        code: nextCode,
        expiresAt,
        resentAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });

    return nextCode;
}

export async function listTeamMembers(dealershipId: string): Promise<TeamMember[]> {
    const db = requireDb();
    const membershipQuery = query(collection(db, 'memberships'), where('dealershipId', '==', dealershipId));
    const membershipSnaps = await getDocs(membershipQuery);

    const members = await Promise.all(
        membershipSnaps.docs.map(async (membershipDoc) => {
            const membershipData = membershipDoc.data();
            const userSnap = await getDoc(doc(db, 'users', membershipData.userId as string));
            const userData = userSnap.exists() ? userSnap.data() : { name: 'Unknown', email: 'Unknown' };

            return {
                membershipId: membershipDoc.id,
                userId: membershipData.userId,
                name: userData.name,
                email: userData.email,
                role: membershipData.role,
                isActive: membershipData.isActive,
            } as TeamMember;
        }),
    );

    return members.sort((left, right) => left.name.localeCompare(right.name));
}

export async function setMembershipActive(membershipId: string, isActive: boolean): Promise<void> {
    const callable = httpsCallable<
        { membershipId: string; isActive: boolean },
        { ok: boolean }
    >(requireFunctions(), 'setMembershipAccessState');

    await callable({
        membershipId,
        isActive,
    });
}

export async function setSubscriptionPlan(
    dealershipId: string,
    status: SubscriptionStatus,
    billingCycle: BillingCycle,
): Promise<void> {
    const db = requireDb();
    await updateDoc(doc(db, 'dealerships', dealershipId), {
        subscriptionStatus: status,
        billingCycle,
        updatedAt: serverTimestamp(),
    });
}

export async function getDealershipDashboardMetrics(dealershipId: string): Promise<DashboardMetrics> {
    const [members, invites] = await Promise.all([
        listTeamMembers(dealershipId),
        listPendingInvites(dealershipId),
    ]);

    const activeMembers = members.filter((member) => member.isActive).length;
    const managers = members.filter((member) => member.role === 'manager' || member.role === 'admin').length;
    const salespeople = members.filter((member) => member.role === 'salesperson').length;

    return {
        totalMembers: members.length,
        activeMembers,
        inactiveMembers: members.length - activeMembers,
        pendingInvites: invites.length,
        managers,
        salespeople,
    };
}

export async function deleteUserAccountData(userId: string): Promise<void> {
    const db = requireDb();
    const userMembershipsQuery = query(collection(db, 'memberships'), where('userId', '==', userId));
    const userMembershipSnaps = await getDocs(userMembershipsQuery);

    const protectedDealerships = await Promise.all(
        userMembershipSnaps.docs.map(async (membershipDoc) => {
            const membership = membershipDoc.data() as MembershipRecord;
            if (membership.role !== 'admin' || !membership.isActive) {
                return null;
            }

            const activeAdminsQuery = query(
                collection(db, 'memberships'),
                where('dealershipId', '==', membership.dealershipId),
                where('role', '==', 'admin'),
                where('isActive', '==', true),
            );
            const activeAdminSnaps = await getDocs(activeAdminsQuery);

            if (activeAdminSnaps.size > 1) {
                return null;
            }

            const dealershipSnap = await getDoc(doc(db, 'dealerships', membership.dealershipId));
            return dealershipSnap.exists()
                ? (dealershipSnap.data().name as string) || 'this dealership'
                : 'this dealership';
        }),
    );

    const blockedDealerships = protectedDealerships.filter((name): name is string => Boolean(name));
    if (blockedDealerships.length > 0) {
        const dealershipList = blockedDealerships.join(', ');
        throw new Error(`You are the last active admin for ${dealershipList}. Assign another admin before deleting your account.`);
    }

    const userRef = doc(db, 'users', userId);
    const batch = writeBatch(db);

    userMembershipSnaps.docs.forEach((membershipDoc) => {
        batch.delete(membershipDoc.ref);
    });

    batch.delete(userRef);
    await batch.commit();
}
