import { Linking } from 'react-native';
import * as ExpoLinking from 'expo-linking';
import { createBillingPortalSession, createCheckoutSession } from '@vinie/api';
import { auth, isFirebaseConfigured, requireFunctions } from '@/services/firebaseConfig';
import type { BillingCycle, SubscriptionPlan } from '@vinie/types';

const createReturnUrl = (checkoutState?: 'success' | 'cancelled') =>
    ExpoLinking.createURL('/subscription', {
        queryParams: checkoutState ? { checkout: checkoutState } : undefined,
    });

const ensureBillingReady = () => {
    if (!isFirebaseConfigured || !auth?.currentUser) {
        throw new Error('Billing is only available when Firebase auth is configured and you are signed in.');
    }
};

const openExternalUrl = async (url: string) => {
    const supported = await Linking.canOpenURL(url);
    if (!supported) throw new Error('Unable to open the billing page on this device.');
    await Linking.openURL(url);
};

export async function startStripeCheckout(plan: SubscriptionPlan, billingCycle: BillingCycle): Promise<void> {
    ensureBillingReady();
    try {
        const url = await createCheckoutSession(requireFunctions(), {
            plan,
            billingCycle,
            successUrl: createReturnUrl('success'),
            cancelUrl: createReturnUrl('cancelled'),
        });
        await openExternalUrl(url);
    } catch (error) {
        throw new Error(error instanceof Error && error.message ? error.message : 'Unable to start billing right now.');
    }
}

export async function openStripeBillingPortal(): Promise<void> {
    ensureBillingReady();
    try {
        const url = await createBillingPortalSession(requireFunctions(), createReturnUrl());
        await openExternalUrl(url);
    } catch (error) {
        throw new Error(error instanceof Error && error.message ? error.message : 'Unable to start billing right now.');
    }
}
