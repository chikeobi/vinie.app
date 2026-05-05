import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Colors } from '@/constants/Colors';
import Button from '@/components/Button';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import type { BillingCycle, SubscriptionPlan } from '@vinie/types';
import { getSubscriptionPlanLabel } from '@vinie/logic';
import { useEffect, useState } from 'react';
import { AlertCircle, ChevronLeft } from 'lucide-react-native';
import { openStripeBillingPortal, startStripeCheckout } from '@/services/billingService';

type BillingAction =
    | 'starter-monthly'
    | 'starter-yearly'
    | 'pro-monthly'
    | 'pro-yearly'
    | 'performance-monthly'
    | 'performance-yearly'
    | 'portal'
    | null;

const PLAN_COPY: Record<SubscriptionPlan, {
    title: string;
    monthlyPrice: string;
    yearlyPrice: string;
    monthlyDisplay: string;
    yearlyDisplay: string;
    description: string;
    features: string[];
    buttonVariant: 'primary' | 'outline';
}> = {
    starter: {
        title: 'Base',
        monthlyPrice: '$299',
        yearlyPrice: '$2,976',
        monthlyDisplay: '/month',
        yearlyDisplay: '/year',
        description: 'For smaller dealerships getting started with sales intelligence.',
        features: [
            'Up to 15 users',
            'Unlimited VIN scans',
            'Instant vehicle sales intelligence',
            'iOS & Android app',
        ],
        buttonVariant: 'outline',
    },
    pro: {
        title: 'Pro',
        monthlyPrice: '$499',
        yearlyPrice: '$4,968',
        monthlyDisplay: '/month',
        yearlyDisplay: '/year',
        description: 'For active dealerships with larger used car inventory.',
        features: [
            'Up to 40 users',
            'Unlimited VIN scans',
            'Advanced sales insights',
            'Market comparison data',
            'Objection handling guidance',
        ],
        buttonVariant: 'primary',
    },
    performance: {
        title: 'Prime',
        monthlyPrice: '$899',
        yearlyPrice: '$8,952',
        monthlyDisplay: '/month',
        yearlyDisplay: '/year',
        description: 'For high-volume dealerships and dealer groups.',
        features: [
            'Up to 100 users',
            'Unlimited VIN scans',
            'Priority AI processing',
            'Advanced market intelligence',
            'Sales performance analytics',
            'Priority support',
        ],
        buttonVariant: 'outline',
    },
};

export default function SubscriptionScreen() {
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const onTint = actualTheme === 'dark' ? '#151718' : '#000000';
    const router = useRouter();
    const { accessBundle, accessReason, refreshAccess, logout } = useAuth();
    const { checkout } = useLocalSearchParams<{ checkout?: string }>();
    const backButton = () => (
        <TouchableOpacity onPress={() => router.back()} style={{ paddingRight: 8 }}>
            <ChevronLeft size={24} color={theme.text} />
        </TouchableOpacity>
    );
    const [billingAction, setBillingAction] = useState<BillingAction>(null);
    const [signingOut, setSigningOut] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const role = accessBundle?.membership.role;
    const isAdmin = role === 'admin';

    useEffect(() => {
        if (checkout === 'success') {
            void refreshAccess();
        }
    }, [checkout, refreshAccess]);

    const handleSignOut = async () => {
        setSigningOut(true);
        try { await logout(); } finally { setSigningOut(false); }
    };

    // ─── Non-admin blocked view ───────────────────────────────────────────────
    if (!isAdmin) {
        const message = accessReason === 'membership_inactive'
            ? 'Your account has been deactivated. Contact your manager to regain access.'
            : `${accessBundle?.dealership.name ?? 'Your dealership'}'s subscription is inactive. Contact your admin to resolve billing.`;

        return (
            <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
                <Stack.Screen options={{ headerShown: true, title: 'Billing & Plan', headerLeft: backButton, headerStyle: { backgroundColor: theme.background }, headerTitleStyle: { color: theme.text, fontWeight: '700', fontSize: 20 }, headerTintColor: theme.text }} />
                <View style={styles.blockedContainer}>
                    <AlertCircle size={52} color={theme.icon} />
                    <Text style={[styles.blockedTitle, { color: theme.text }]}>Access Unavailable</Text>
                    <Text style={[styles.blockedMessage, { color: theme.icon }]}>{message}</Text>
                    <Button
                        title={signingOut ? 'Signing out...' : 'Sign Out'}
                        onPress={handleSignOut}
                        variant="outline"
                        loading={signingOut}
                    />
                </View>
            </SafeAreaView>
        );
    }

    // ─── Admin billing view ───────────────────────────────────────────────────
    const subscriptionStatus = accessBundle?.dealership.subscriptionStatus ?? 'past_due';
    const billingCycle = accessBundle?.dealership.billingCycle ?? 'monthly';
    const subscriptionPlan = accessBundle?.dealership.subscriptionPlan ?? 'starter';
    const hasStripeCustomer = Boolean(accessBundle?.dealership.stripeCustomerId);

    const startCheckoutFlow = async (plan: SubscriptionPlan, nextCycle: BillingCycle) => {
        try {
            setErrorMessage(null);
            setBillingAction(`${plan}-${nextCycle}`);
            await startStripeCheckout(plan, nextCycle);
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Unable to start Stripe checkout.');
        } finally {
            setBillingAction(null);
        }
    };

    const openPortal = async () => {
        try {
            setErrorMessage(null);
            setBillingAction('portal');
            await openStripeBillingPortal();
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : 'Unable to open billing portal.');
        } finally {
            setBillingAction(null);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <Stack.Screen options={{ headerShown: true, title: 'Billing & Plan', headerLeft: backButton, headerStyle: { backgroundColor: theme.background }, headerTitleStyle: { color: theme.text, fontWeight: '700', fontSize: 20 }, headerTintColor: theme.text }} />
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={[styles.title, { color: theme.text }]}>Billing & Plan</Text>
                <Text style={[styles.subtitle, { color: theme.icon }]}>
                    {accessBundle?.dealership.name ?? 'Dealership'}
                </Text>

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.planName, { color: theme.text }]}>Current Status</Text>
                    <Text style={[styles.statusText, {
                        color: subscriptionStatus === 'active' || subscriptionStatus === 'trialing'
                            ? theme.success : theme.error,
                    }]}>
                        {subscriptionStatus.toUpperCase()}
                    </Text>
                    <Text style={[styles.helperText, { color: theme.icon }]}>Billing cycle: {billingCycle}</Text>
                    <Text style={[styles.helperText, { color: theme.icon }]}>Plan: {getSubscriptionPlanLabel(subscriptionPlan)}</Text>
                    {accessBundle?.dealership.subscriptionCurrentPeriodEnd ? (
                        <Text style={[styles.helperText, { color: theme.icon }]}>
                            Renews on: {new Date(accessBundle.dealership.subscriptionCurrentPeriodEnd).toLocaleDateString()}
                        </Text>
                    ) : null}
                </View>

                {checkout === 'success' ? (
                    <View style={[styles.noticeCard, { backgroundColor: theme.card, borderColor: theme.success }]}>
                        <Text style={[styles.noticeTitle, { color: theme.success }]}>Checkout submitted</Text>
                        <Text style={[styles.noticeBody, { color: theme.text }]}>
                            Stripe redirected back successfully. If your status has not updated yet, tap refresh after the webhook finishes.
                        </Text>
                    </View>
                ) : null}

                {checkout === 'cancelled' ? (
                    <View style={[styles.noticeCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.noticeTitle, { color: theme.text }]}>Checkout cancelled</Text>
                        <Text style={[styles.noticeBody, { color: theme.icon }]}>
                            No billing changes were made.
                        </Text>
                    </View>
                ) : null}

                {errorMessage ? (
                    <View style={[styles.noticeCard, { backgroundColor: theme.card, borderColor: theme.error }]}>
                        <Text style={[styles.noticeTitle, { color: theme.error }]}>Billing error</Text>
                        <Text style={[styles.noticeBody, { color: theme.text }]}>{errorMessage}</Text>
                    </View>
                ) : null}

                {(['starter', 'pro', 'performance'] as SubscriptionPlan[]).map((plan) => {
                    const copy = PLAN_COPY[plan];
                    const monthlyAction = `${plan}-monthly` as BillingAction;
                    const yearlyAction = `${plan}-yearly` as BillingAction;

                    return (
                        <View key={plan} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                            <Text style={[styles.planName, { color: theme.text }]}>{copy.title}</Text>
                            <Text style={[styles.planDescription, { color: theme.icon }]}>{copy.description}</Text>
                            <Text style={[styles.price, { color: theme.tint }]}>
                                {copy.monthlyPrice}<Text style={[styles.period, { color: theme.icon }]}>{copy.monthlyDisplay}</Text>
                            </Text>
                            <Text style={[styles.yearlyPrice, { color: theme.text }]}>
                                {copy.yearlyPrice}<Text style={[styles.period, { color: theme.icon }]}>{copy.yearlyDisplay}</Text>
                            </Text>
                            <Text style={[styles.saveBadge, { backgroundColor: theme.success, color: onTint }]}>Save ~17% yearly</Text>
                            <View style={styles.features}>
                                {copy.features.map((feature) => (
                                    <FeatureItem key={`${plan}-${feature}`} text={feature} color={theme.text} checkColor={theme.success} />
                                ))}
                            </View>
                            <View style={styles.planButtons}>
                                <Button
                                    title={billingAction === monthlyAction ? 'Opening checkout...' : `Choose ${copy.title} Monthly`}
                                    onPress={() => startCheckoutFlow(plan, 'monthly')}
                                    variant={copy.buttonVariant}
                                    loading={billingAction === monthlyAction}
                                />
                                <Button
                                    title={billingAction === yearlyAction ? 'Opening checkout...' : `Choose ${copy.title} Yearly`}
                                    onPress={() => startCheckoutFlow(plan, 'yearly')}
                                    variant="outline"
                                    loading={billingAction === yearlyAction}
                                />
                            </View>
                        </View>
                    );
                })}

                {hasStripeCustomer ? (
                    <Button
                        title={billingAction === 'portal' ? 'Opening billing portal...' : 'Manage Billing'}
                        onPress={openPortal}
                        variant="secondary"
                        loading={billingAction === 'portal'}
                    />
                ) : null}

                <Button
                    title="Refresh Billing Status"
                    onPress={() => {
                        setErrorMessage(null);
                        void refreshAccess();
                    }}
                    variant="outline"
                />

                <Button
                    title={signingOut ? 'Signing out...' : 'Sign Out'}
                    onPress={handleSignOut}
                    variant="outline"
                    loading={signingOut}
                />
            </ScrollView>
        </SafeAreaView>
    );
}

function FeatureItem({ text, color, checkColor }: { text: string; color: string; checkColor: string }) {
    return (
        <View style={styles.featureItem}>
            <Text style={[styles.check, { color: checkColor }]}>✓</Text>
            <Text style={[styles.featureText, { color }]}>{text}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    // ── Non-admin blocked layout
    blockedContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 36,
        gap: 16,
    },
    blockedTitle: {
        fontSize: 22,
        fontWeight: '700',
        textAlign: 'center',
    },
    blockedMessage: {
        fontSize: 15,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 8,
    },
    // ── Admin billing layout
    content: {
        padding: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        textAlign: 'center',
        marginBottom: 32,
    },
    card: {
        borderRadius: 20,
        padding: 24,
        marginBottom: 20,
        borderWidth: 1,
    },
    planName: {
        fontSize: 22,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    price: {
        fontSize: 36,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    yearlyPrice: {
        fontSize: 24,
        fontWeight: '700',
        marginBottom: 12,
    },
    period: {
        fontSize: 16,
        fontWeight: 'normal',
    },
    planDescription: {
        fontSize: 15,
        lineHeight: 22,
        marginBottom: 16,
    },
    statusText: {
        fontSize: 22,
        fontWeight: '700',
        marginBottom: 8,
    },
    helperText: {
        fontSize: 13,
        marginBottom: 4,
    },
    saveBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        alignSelf: 'flex-start',
        marginBottom: 18,
        fontWeight: 'bold',
        fontSize: 12,
    },
    features: {
        marginBottom: 24,
    },
    planButtons: {
        gap: 12,
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    noticeCard: {
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
        borderWidth: 1,
        gap: 6,
    },
    noticeTitle: {
        fontSize: 16,
        fontWeight: '700',
    },
    noticeBody: {
        fontSize: 14,
        lineHeight: 21,
    },
    check: {
        fontSize: 18,
        marginRight: 8,
    },
    featureText: {
        fontSize: 16,
    },
});
