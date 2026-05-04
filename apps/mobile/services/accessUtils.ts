export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled';
export type SubscriptionPlan = 'starter' | 'pro' | 'performance';

const PLAN_SEAT_LIMITS: Record<SubscriptionPlan, number> = {
    starter: 15,
    pro: 40,
    performance: 100,
};

const PLAN_LABELS: Record<SubscriptionPlan, string> = {
    starter: 'Base',
    pro: 'Pro',
    performance: 'Prime',
};

export function getDealershipSeatLimit(dealership: {
    seatLimit?: number | null;
    subscriptionPlan?: SubscriptionPlan | null;
}): number | null {
    if (typeof dealership.seatLimit === 'number' && Number.isFinite(dealership.seatLimit)) {
        return dealership.seatLimit;
    }

    if (dealership.subscriptionPlan && dealership.subscriptionPlan in PLAN_SEAT_LIMITS) {
        return PLAN_SEAT_LIMITS[dealership.subscriptionPlan];
    }

    return null;
}

export function getSubscriptionPlanLabel(plan?: SubscriptionPlan | null): string {
    if (!plan) return 'Base';
    return PLAN_LABELS[plan] ?? plan;
}

export function hasActiveSubscription(dealership: { subscriptionStatus: SubscriptionStatus }): boolean {
    return dealership.subscriptionStatus === 'active' || dealership.subscriptionStatus === 'trialing';
}

export function buildSeatSummary(
    dealership: {
        seatLimit?: number | null;
        subscriptionPlan?: SubscriptionPlan | null;
    },
    members: Array<{ isActive: boolean }>,
    invites: Array<{ status: 'pending' | 'accepted' | 'canceled' }>,
): {
    seatLimit: number | null;
    activeMembers: number;
    pendingInvites: number;
    allocatedSeats: number;
    remainingSeats: number | null;
} {
    const seatLimit = getDealershipSeatLimit(dealership);
    const activeMembers = members.filter((member) => member.isActive).length;
    const pendingInvites = invites.filter((invite) => invite.status === 'pending').length;
    const allocatedSeats = activeMembers + pendingInvites;

    return {
        seatLimit,
        activeMembers,
        pendingInvites,
        allocatedSeats,
        remainingSeats: seatLimit == null ? null : Math.max(seatLimit - allocatedSeats, 0),
    };
}
