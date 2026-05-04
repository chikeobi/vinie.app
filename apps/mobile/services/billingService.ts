import { Linking } from 'react-native';
import * as ExpoLinking from 'expo-linking';
import { httpsCallable, type Functions } from 'firebase/functions';
import { auth, isFirebaseConfigured, requireFunctions } from '@/services/firebaseConfig';
import type { BillingCycle, SubscriptionPlan } from '@/services/accessService';

interface CheckoutSessionResponse {
    url: string;
}

interface PortalSessionResponse {
    url: string;
}

const createReturnUrl = (checkoutState?: 'success' | 'cancelled') =>
    ExpoLinking.createURL('/subscription', {
        queryParams: checkoutState ? { checkout: checkoutState } : undefined,
    });

const getErrorMessage = (error: unknown) => {
    if (error instanceof Error && error.message) {
        return error.message;
    }

    return 'Unable to start billing right now.';
};

const ensureBillingReady = () => {
    if (!isFirebaseConfigured || !auth?.currentUser) {
        throw new Error('Billing is only available when Firebase auth is configured and you are signed in.');
    }
};

const getFirebaseFunctions = (): Functions => {
    ensureBillingReady();
    return requireFunctions();
};

const openExternalUrl = async (url: string) => {
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
        throw new Error('Unable to open the billing page on this device.');
    }

    await Linking.openURL(url);
};

export async function startStripeCheckout(plan: SubscriptionPlan, billingCycle: BillingCycle): Promise<void> {
    const firebaseFunctions = getFirebaseFunctions();

    const callable = httpsCallable<
        { plan: SubscriptionPlan; billingCycle: BillingCycle; successUrl: string; cancelUrl: string },
        CheckoutSessionResponse
    >(firebaseFunctions, 'createCheckoutSession');

    try {
        const result = await callable({
            plan,
            billingCycle,
            successUrl: createReturnUrl('success'),
            cancelUrl: createReturnUrl('cancelled'),
        });

        if (!result.data?.url) {
            throw new Error('Stripe checkout URL was not returned.');
        }

        await openExternalUrl(result.data.url);
    } catch (error) {
        throw new Error(getErrorMessage(error));
    }
}

export async function openStripeBillingPortal(): Promise<void> {
    const firebaseFunctions = getFirebaseFunctions();

    const callable = httpsCallable<{ returnUrl: string }, PortalSessionResponse>(firebaseFunctions, 'createBillingPortalSession');

    try {
        const result = await callable({ returnUrl: createReturnUrl() });

        if (!result.data?.url) {
            throw new Error('Stripe billing portal URL was not returned.');
        }

        await openExternalUrl(result.data.url);
    } catch (error) {
        throw new Error(getErrorMessage(error));
    }
}
