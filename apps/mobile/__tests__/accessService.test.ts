import assert from 'node:assert/strict';
import test from 'node:test';

import {
    buildSeatSummary,
    getDealershipSeatLimit,
    getSubscriptionPlanLabel,
    hasActiveSubscription,
} from '../../../packages/logic/src/access.ts';

type Dealership = {
    id: string;
    name: string;
    status: 'active' | 'inactive';
    subscriptionStatus: 'trialing' | 'active' | 'past_due' | 'canceled';
    billingCycle: 'monthly' | 'yearly';
    subscriptionGraceUntil: string | null;
    subscriptionPlan?: 'starter' | 'pro' | 'performance' | null;
    seatLimit?: number | null;
};

type TeamMember = {
    membershipId: string;
    userId: string;
    name: string;
    email: string;
    role: 'admin' | 'manager' | 'salesperson';
    isActive: boolean;
};

type PendingInvite = {
    id: string;
    code: string;
    email: string;
    role: 'admin' | 'manager' | 'salesperson';
    status: 'pending' | 'accepted' | 'canceled';
    expiresAt: Date | null;
    createdAt: Date | null;
};

function dealership(overrides: Partial<Dealership> = {}): Dealership {
    return {
        id: 'dealer_1',
        name: 'Vinie Motors',
        status: 'active',
        subscriptionStatus: 'active',
        billingCycle: 'monthly',
        subscriptionGraceUntil: null,
        subscriptionPlan: 'starter',
        seatLimit: null,
        ...overrides,
    };
}

function member(overrides: Partial<TeamMember> = {}): TeamMember {
    return {
        membershipId: 'membership_1',
        userId: 'user_1',
        name: 'Alex Dealer',
        email: 'alex@example.com',
        role: 'salesperson',
        isActive: true,
        ...overrides,
    };
}

function invite(overrides: Partial<PendingInvite> = {}): PendingInvite {
    return {
        id: 'invite_1',
        code: 'ABC123',
        email: 'newhire@example.com',
        role: 'salesperson',
        status: 'pending',
        expiresAt: null,
        createdAt: null,
        ...overrides,
    };
}

test('uses explicit dealership seat limit when present', () => {
    assert.equal(getDealershipSeatLimit(dealership({ seatLimit: 22 })), 22);
});

test('falls back to subscription plan seat limit when explicit limit is missing', () => {
    assert.equal(getDealershipSeatLimit(dealership({ subscriptionPlan: 'pro', seatLimit: null })), 40);
    assert.equal(getDealershipSeatLimit(dealership({ subscriptionPlan: 'performance', seatLimit: null })), 100);
});

test('labels subscription plans consistently for UI', () => {
    assert.equal(getSubscriptionPlanLabel('starter'), 'Base');
    assert.equal(getSubscriptionPlanLabel('pro'), 'Pro');
    assert.equal(getSubscriptionPlanLabel('performance'), 'Prime');
    assert.equal(getSubscriptionPlanLabel(null), 'Base');
});

test('treats active and trialing dealerships as entitled', () => {
    assert.equal(hasActiveSubscription(dealership({ subscriptionStatus: 'active' })), true);
    assert.equal(hasActiveSubscription(dealership({ subscriptionStatus: 'trialing' })), true);
    assert.equal(hasActiveSubscription(dealership({ subscriptionStatus: 'past_due' })), false);
    assert.equal(hasActiveSubscription(dealership({ subscriptionStatus: 'canceled' })), false);
});

test('builds seat summary from active members and pending invites', () => {
    const summary = buildSeatSummary(
        dealership({ subscriptionPlan: 'starter', seatLimit: null }),
        [
            member({ membershipId: 'm1', isActive: true }),
            member({ membershipId: 'm2', isActive: true }),
            member({ membershipId: 'm3', isActive: false }),
        ],
        [
            invite({ id: 'i1', status: 'pending' }),
            invite({ id: 'i2', status: 'accepted' }),
        ],
    );

    assert.deepEqual(summary, {
        seatLimit: 15,
        activeMembers: 2,
        pendingInvites: 1,
        allocatedSeats: 3,
        remainingSeats: 12,
    });
});

test('never reports negative remaining seats', () => {
    const summary = buildSeatSummary(
        dealership({ seatLimit: 1, subscriptionPlan: 'starter' }),
        [
            member({ membershipId: 'm1', isActive: true }),
            member({ membershipId: 'm2', isActive: true }),
        ],
        [
            invite({ id: 'i1', status: 'pending' }),
        ],
    );

    assert.equal(summary.remainingSeats, 0);
});
