import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import type { DashboardMetrics } from '@vinie/types';
import { getDashboardMetrics } from '@vinie/api';
import { requireDb } from '@/services/firebaseConfig';
import { getScannedCars } from '@/services/scannedCarsStorage';

export default function DashboardScreen() {
    const router = useRouter();
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const { accessBundle } = useAuth();
    const backButton = () => (
        <Pressable onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ paddingHorizontal: 4 }}>
            <ChevronLeft size={24} color={theme.text} />
        </Pressable>
    );

    const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
    const [loading, setLoading] = useState(false);
    const [scanCount, setScanCount] = useState(0);

    const canViewDashboard = useMemo(() => {
        const role = accessBundle?.membership.role;
        return role === 'admin';
    }, [accessBundle?.membership.role]);

    const loadMetrics = async () => {
        if (!accessBundle?.dealership.id || !canViewDashboard) return;

        setLoading(true);
        try {
            const [nextMetrics, scannedCars] = await Promise.all([
                getDashboardMetrics(requireDb(), accessBundle.dealership.id),
                getScannedCars(),
            ]);
            setMetrics(nextMetrics);
            setScanCount(scannedCars.length);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadMetrics();
    }, [accessBundle?.dealership.id, canViewDashboard]);

    const statCard = (label: string, value: number, accent?: string) => (
        <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.statValue, { color: accent ?? theme.text }]}>{value}</Text>
            <Text style={[styles.statLabel, { color: theme.icon }]}>{label}</Text>
        </View>
    );

    const checklistItems = useMemo(() => {
        const subscriptionReady = accessBundle?.dealership.subscriptionStatus === 'active' || accessBundle?.dealership.subscriptionStatus === 'trialing';
        const invitedThree = (metrics?.totalMembers ?? 0) >= 3;
        const managerReady = (metrics?.managers ?? 0) >= 1;
        const scannedVin = scanCount > 0;

        return [
            {
                id: 'subscription',
                title: 'Confirm dealership plan',
                description: 'Set billing to active or trialing so users keep access.',
                done: subscriptionReady,
                actionLabel: 'Open Billing',
                action: () => router.push('/subscription'),
            },
            {
                id: 'invite-three',
                title: 'Invite first 3 salespeople',
                description: 'Get the team live quickly with at least three active members.',
                done: invitedThree,
                actionLabel: 'Manage Team',
                action: () => router.push('/team'),
            },
            {
                id: 'manager',
                title: 'Ensure manager coverage',
                description: 'Keep at least one admin/manager to control access.',
                done: managerReady,
                actionLabel: 'Review Roles',
                action: () => router.push('/team'),
            },
            {
                id: 'first-scan',
                title: 'Run first VIN lookup',
                description: 'Complete one scan to validate end-to-end workflow.',
                done: scannedVin,
                actionLabel: 'Open Scanner',
                action: () => router.push('/(tabs)/scan-action'),
            },
        ];
    }, [accessBundle?.dealership.subscriptionStatus, metrics?.managers, metrics?.totalMembers, router, scanCount]);

    const completedCount = checklistItems.filter((item) => item.done).length;
    const readinessStatus = useMemo(() => {
        if (completedCount === checklistItems.length) {
            return { label: 'Ready', color: theme.success, description: 'Core team setup is complete' };
        }

        if (completedCount >= Math.ceil(checklistItems.length / 2)) {
            return { label: 'In Progress', color: '#F59E0B', description: 'Core setup is underway' };
        }

        return { label: 'Needs Attention', color: theme.error, description: 'Complete the remaining setup steps' };
    }, [checklistItems.length, completedCount, theme.error, theme.success]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <Stack.Screen options={{ headerShown: true, title: 'Admin Dashboard', headerLeft: backButton, headerStyle: { backgroundColor: theme.background }, headerTitleStyle: { color: theme.text, fontWeight: '700', fontSize: 20 }, headerTintColor: theme.text }} />

            <ScrollView contentContainerStyle={styles.content}>
                <Text style={[styles.title, { color: theme.text }]}>
                    {accessBundle?.dealership.name ?? 'Dealership'}
                </Text>
                <Text style={[styles.subtitle, { color: theme.icon }]}>Quick health check for your dealership team</Text>
                <View style={[styles.pilotBadge, { borderColor: readinessStatus.color, backgroundColor: theme.card }]}>
                    <Text style={[styles.pilotBadgeLabel, { color: readinessStatus.color }]}>
                        Team Readiness: {readinessStatus.label}
                    </Text>
                    <Text style={[styles.pilotBadgeDescription, { color: theme.icon }]}>{readinessStatus.description}</Text>
                </View>

                {!canViewDashboard ? (
                    <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.panelText, { color: theme.text }]}>Only admins and managers can view this dashboard.</Text>
                    </View>
                ) : (
                    <>
                        <View style={styles.grid}>
                            {statCard('Total Team Members', metrics?.totalMembers ?? 0)}
                            {statCard('Active Members', metrics?.activeMembers ?? 0, theme.success)}
                            {statCard('Inactive Members', metrics?.inactiveMembers ?? 0, theme.error)}
                            {statCard('Pending Invites', metrics?.pendingInvites ?? 0, theme.tint)}
                            {statCard('Managers/Admins', metrics?.managers ?? 0)}
                            {statCard('Salespeople', metrics?.salespeople ?? 0)}
                        </View>

                        <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border }]}>
                            <Text style={[styles.sectionTitle, { color: theme.text }]}>Team Setup Checklist</Text>
                            <Text style={[styles.progressText, { color: theme.icon }]}>
                                {completedCount} of {checklistItems.length} complete
                            </Text>
                            {checklistItems.map((item) => (
                                <View key={item.id} style={[styles.checklistRow, { borderTopColor: theme.border }]}>
                                    <View style={styles.checklistCopy}>
                                        <Text style={[styles.checklistTitle, { color: theme.text }]}>{item.title}</Text>
                                        <Text style={[styles.checklistDescription, { color: theme.icon }]}>{item.description}</Text>
                                    </View>
                                    <View style={styles.checklistActions}>
                                        <Text style={{ color: item.done ? theme.success : theme.error, fontSize: 12, fontWeight: '600' }}>
                                            {item.done ? 'Complete' : 'Pending'}
                                        </Text>
                                        {!item.done ? (
                                            <TouchableOpacity
                                                style={[styles.inlineButton, { borderColor: theme.border }]}
                                                onPress={item.action}
                                            >
                                                <Text style={{ color: theme.text, fontSize: 12 }}>{item.actionLabel}</Text>
                                            </TouchableOpacity>
                                        ) : null}
                                    </View>
                                </View>
                            ))}
                        </View>

                        <View style={[styles.panel, { backgroundColor: theme.card, borderColor: theme.border }]}>
                            <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Actions</Text>
                            <TouchableOpacity
                                style={[styles.actionItem, { borderTopColor: theme.border }]}
                                onPress={() => router.push('/team')}
                            >
                                <Text style={{ color: theme.text }}>Manage Team Access</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.actionItem, { borderTopColor: theme.border }]}
                                onPress={() => router.push('/subscription')}
                            >
                                <Text style={{ color: theme.text }}>Review Billing & Plan</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.actionItem, { borderTopColor: theme.border }]}
                                onPress={loadMetrics}
                            >
                                <Text style={{ color: theme.text }}>{loading ? 'Refreshing...' : 'Refresh Dashboard'}</Text>
                            </TouchableOpacity>
                        </View>
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        padding: 16,
        gap: 16,
    },
    title: {
        fontSize: 28,
        fontWeight: '700',
    },
    subtitle: {
        fontSize: 14,
    },
    pilotBadge: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        gap: 4,
    },
    pilotBadgeLabel: {
        fontSize: 14,
        fontWeight: '700',
    },
    pilotBadgeDescription: {
        fontSize: 12,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    statCard: {
        borderWidth: 1,
        borderRadius: 14,
        padding: 14,
        width: '48%',
    },
    statValue: {
        fontSize: 24,
        fontWeight: '700',
    },
    statLabel: {
        fontSize: 12,
        marginTop: 6,
    },
    panel: {
        borderWidth: 1,
        borderRadius: 14,
        overflow: 'hidden',
    },
    panelText: {
        padding: 14,
        fontSize: 15,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    progressText: {
        fontSize: 12,
        paddingHorizontal: 14,
        paddingBottom: 6,
    },
    checklistRow: {
        borderTopWidth: 1,
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: 'row',
        gap: 10,
    },
    checklistCopy: {
        flex: 1,
        gap: 4,
    },
    checklistTitle: {
        fontSize: 14,
        fontWeight: '600',
    },
    checklistDescription: {
        fontSize: 12,
    },
    checklistActions: {
        alignItems: 'flex-end',
        gap: 8,
    },
    inlineButton: {
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 6,
    },
    actionItem: {
        borderTopWidth: 1,
        paddingHorizontal: 14,
        paddingVertical: 14,
    },
});
