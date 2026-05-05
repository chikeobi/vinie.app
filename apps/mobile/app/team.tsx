import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/Button';
import Input from '@/components/Input';
import type { PendingInvite, Role, SeatSummary, TeamMember } from '@vinie/types';
import { buildSeatSummary } from '@vinie/logic';
import {
    cancelInvite,
    createInviteLink,
    listPendingInvites,
    listTeamMembers,
    resendInviteLink,
    setMembershipActive,
} from '@vinie/api';
import { requireDb, requireFunctions } from '@/services/firebaseConfig';

export default function TeamScreen() {
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const router = useRouter();
    const { accessBundle, user } = useAuth();
    const backButton = () => (
        <Pressable onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ paddingHorizontal: 4 }}>
            <ChevronLeft size={24} color={theme.text} />
        </Pressable>
    );

    const [members, setMembers] = useState<TeamMember[]>([]);
    const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
    const [loading, setLoading] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState<Role>('salesperson');
    const [searchText, setSearchText] = useState('');
    const [memberFilter, setMemberFilter] = useState<'all' | 'active' | 'inactive'>('all');
    const seatSummary = useMemo<SeatSummary | null>(() => {
        if (!accessBundle?.dealership) return null;
        return buildSeatSummary(accessBundle.dealership, members, pendingInvites);
    }, [accessBundle?.dealership, members, pendingInvites]);

    const isAdmin = useMemo(() => {
        const role = accessBundle?.membership.role;
        return role === 'admin';
    }, [accessBundle?.membership.role]);

    const loadTeamData = async () => {
        if (!accessBundle?.dealership.id) return;
        setLoading(true);
        try {
            const [rows, invites] = await Promise.all([
                listTeamMembers(requireDb(), accessBundle.dealership.id),
                listPendingInvites(requireDb(), accessBundle.dealership.id),
            ]);
            setMembers(rows);
            setPendingInvites(invites);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Failed to load team.';
            Alert.alert('Could not load team', message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadTeamData();
    }, [accessBundle?.dealership.id]);

    const filteredMembers = useMemo(() => {
        const query = searchText.trim().toLowerCase();

        return members.filter((member) => {
            if (memberFilter === 'active' && !member.isActive) return false;
            if (memberFilter === 'inactive' && member.isActive) return false;

            if (!query) return true;

            return (
                member.name.toLowerCase().includes(query)
                || member.email.toLowerCase().includes(query)
                || member.role.toLowerCase().includes(query)
            );
        });
    }, [memberFilter, members, searchText]);

    const handleInvite = async () => {
        if (!accessBundle?.dealership.id || !user?.uid) return;
        if (!inviteEmail.trim()) {
            Alert.alert('Missing email', 'Enter a salesperson email to invite.');
            return;
        }

        try {
            const invite = await createInviteLink(requireFunctions(), inviteEmail, inviteRole);
            setInviteEmail('');
            await loadTeamData();
            Alert.alert('Invite created', `Share code ${invite.code} with ${inviteEmail.trim()} until email delivery is wired.`);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unable to create invite.';
            Alert.alert('Invite failed', message);
        }
    };

    const handleToggleMember = async (member: TeamMember) => {
        if (member.userId === user?.uid) {
            Alert.alert('Not allowed', 'You cannot change your own access from this screen.');
            return;
        }

        const next = !member.isActive;
        const actionLabel = next ? 'activate' : 'deactivate';

        Alert.alert(
            `${next ? 'Activate' : 'Deactivate'} user?`,
            `Are you sure you want to ${actionLabel} ${member.name}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: next ? 'Activate' : 'Deactivate',
                    style: next ? 'default' : 'destructive',
                    onPress: async () => {
                        try {
                            await setMembershipActive(requireFunctions(), member.membershipId, next);
                            await loadTeamData();
                        } catch (error) {
                            const message = error instanceof Error ? error.message : 'Could not update this user.';
                            Alert.alert('Update failed', message);
                        }
                    },
                },
            ],
        );
    };

    const handleCancelInvite = (invite: PendingInvite) => {
        Alert.alert(
            'Cancel invite?',
            `Cancel pending invite for ${invite.email}?`,
            [
                { text: 'Keep', style: 'cancel' },
                {
                    text: 'Cancel Invite',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await cancelInvite(requireDb(), invite.id);
                            await loadTeamData();
                        } catch (error) {
                            const message = error instanceof Error ? error.message : 'Could not cancel invite.';
                            Alert.alert('Cancel failed', message);
                        }
                    },
                },
            ],
        );
    };

    const handleResendInvite = async (invite: PendingInvite) => {
        try {
            const refreshedInvite = await resendInviteLink(requireFunctions(), invite.id);
            await loadTeamData();
            Alert.alert('Invite refreshed', `New code for ${invite.email}: ${refreshedInvite.code}`);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Could not resend invite.';
            Alert.alert('Resend failed', message);
        }
    };

    const formatInviteDate = (date: Date | null) => {
        if (!date) return 'Unknown';
        return date.toLocaleDateString();
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <Stack.Screen options={{ headerShown: true, title: 'Team Access', headerLeft: backButton, headerStyle: { backgroundColor: theme.background }, headerTitleStyle: { color: theme.text, fontWeight: '700', fontSize: 20 }, headerTintColor: theme.text }} />
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={[styles.title, { color: theme.text }]}>Dealership Team</Text>
                <Text style={[styles.subtitle, { color: theme.icon }]}>
                    Invite salespeople and deactivate users who should not have access.
                </Text>

                {seatSummary ? (
                    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Seat Allocation</Text>
                        <View style={styles.seatRow}>
                            <View style={[styles.seatTile, { borderColor: theme.border }]}>
                                <Text style={[styles.seatLabel, { color: theme.icon }]}>Seats Included</Text>
                                <Text style={[styles.seatValue, { color: theme.text }]}>
                                    {seatSummary.seatLimit == null ? 'Unlimited' : seatSummary.seatLimit}
                                </Text>
                            </View>
                            <View style={[styles.seatTile, { borderColor: theme.border }]}>
                                <Text style={[styles.seatLabel, { color: theme.icon }]}>Allocated</Text>
                                <Text style={[styles.seatValue, { color: theme.text }]}>{seatSummary.allocatedSeats}</Text>
                            </View>
                            <View style={[styles.seatTile, { borderColor: theme.border }]}>
                                <Text style={[styles.seatLabel, { color: theme.icon }]}>Left</Text>
                                <Text style={[styles.seatValue, { color: theme.text }]}>
                                    {seatSummary.remainingSeats == null ? 'Unlimited' : seatSummary.remainingSeats}
                                </Text>
                            </View>
                        </View>
                        <Text style={[styles.memberMeta, { color: theme.icon }]}>
                            Active members: {seatSummary.activeMembers} • Pending invites: {seatSummary.pendingInvites}
                        </Text>
                    </View>
                ) : null}

                {!isAdmin ? (
                    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.noAccessText, { color: theme.text }]}>Only managers and admins can edit team access.</Text>
                    </View>
                ) : (
                    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Input
                            placeholder="salesperson@dealer.com"
                            value={inviteEmail}
                            onChangeText={setInviteEmail}
                            label="Invite Email"
                        />
                        <View style={styles.roleRow}>
                            {(['salesperson', 'admin'] as Role[]).map((roleOption) => (
                                <Button
                                    key={roleOption}
                                    title={roleOption === 'salesperson' ? 'Salesperson' : 'Manager'}
                                    onPress={() => setInviteRole(roleOption)}
                                    variant={inviteRole === roleOption ? 'primary' : 'outline'}
                                />
                            ))}
                        </View>
                        {seatSummary?.remainingSeats === 0 ? (
                            <Text style={[styles.memberMeta, { color: theme.error }]}>
                                No seats are left on this plan. Remove a user or upgrade before inviting someone new.
                            </Text>
                        ) : null}
                        <Button title="Create Invite Code" onPress={handleInvite} />
                    </View>
                )}

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <View style={styles.sectionHeaderRow}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Pending Invites</Text>
                        <TouchableOpacity onPress={loadTeamData} disabled={loading}>
                            <Text style={{ color: theme.tint }}>{loading ? 'Loading...' : 'Refresh'}</Text>
                        </TouchableOpacity>
                    </View>

                    {pendingInvites.length === 0 ? (
                        <Text style={[styles.memberMeta, { color: theme.icon }]}>No pending invites right now.</Text>
                    ) : (
                        pendingInvites.map((invite) => (
                            <View key={invite.id} style={[styles.memberRow, { borderTopColor: theme.border }]}>
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.memberName, { color: theme.text }]}>{invite.email}</Text>
                                    <Text style={[styles.memberMeta, { color: theme.icon }]}>Role: {invite.role}</Text>
                                    <Text style={[styles.memberMeta, { color: theme.icon }]}>Code: {invite.code}</Text>
                                    <Text style={[styles.memberMeta, { color: theme.icon }]}>Expires: {formatInviteDate(invite.expiresAt)}</Text>
                                </View>
                                {isAdmin ? (
                                    <View style={styles.inlineActions}>
                                        <TouchableOpacity
                                            style={[styles.actionChip, { borderColor: theme.border }]}
                                            onPress={() => handleResendInvite(invite)}
                                        >
                                            <Text style={{ color: theme.text }}>Resend</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            style={[styles.actionChip, { borderColor: theme.error }]}
                                            onPress={() => handleCancelInvite(invite)}
                                        >
                                            <Text style={{ color: theme.error }}>Cancel</Text>
                                        </TouchableOpacity>
                                    </View>
                                ) : null}
                            </View>
                        ))
                    )}
                </View>

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <View style={styles.sectionHeaderRow}>
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Current Members</Text>
                        <TouchableOpacity onPress={loadTeamData} disabled={loading}>
                            <Text style={{ color: theme.tint }}>{loading ? 'Loading...' : 'Refresh'}</Text>
                        </TouchableOpacity>
                    </View>

                    <Input
                        placeholder="Search name, email, role"
                        value={searchText}
                        onChangeText={setSearchText}
                        label="Find Team Member"
                    />

                    <View style={styles.filterRow}>
                        {(['all', 'active', 'inactive'] as const).map((filterOption) => (
                            <TouchableOpacity
                                key={filterOption}
                                style={[
                                    styles.filterChip,
                                    {
                                        borderColor: memberFilter === filterOption ? theme.tint : theme.border,
                                        backgroundColor: memberFilter === filterOption ? theme.background : 'transparent',
                                    },
                                ]}
                                onPress={() => setMemberFilter(filterOption)}
                            >
                                <Text style={{ color: memberFilter === filterOption ? theme.text : theme.icon }}>
                                    {filterOption.charAt(0).toUpperCase() + filterOption.slice(1)}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {filteredMembers.map((member) => {
                        const isCurrentUser = member.userId === user?.uid;
                        return (
                            <View key={member.membershipId} style={[styles.memberRow, { borderTopColor: theme.border }]}>
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.memberName, { color: theme.text }]}>{member.name}</Text>
                                    <Text style={[styles.memberMeta, { color: theme.icon }]}>{member.email}</Text>
                                    <Text style={[styles.memberMeta, { color: theme.icon }]}>Role: {member.role}</Text>
                                    <Text style={[styles.memberMeta, { color: member.isActive ? theme.success : theme.error }]}>
                                        {member.isActive ? 'Active' : 'Inactive'}
                                    </Text>
                                </View>
                                {isAdmin ? (
                                    <TouchableOpacity
                                        style={[
                                            styles.actionChip,
                                            {
                                                borderColor: member.isActive ? theme.error : theme.success,
                                            },
                                        ]}
                                        onPress={() => handleToggleMember(member)}
                                    >
                                        <Text style={{ color: member.isActive ? theme.error : theme.success }}>
                                            {member.isActive ? 'Deactivate' : 'Activate'}
                                        </Text>
                                    </TouchableOpacity>
                                ) : null}
                                {isCurrentUser ? <Text style={{ color: theme.icon, fontSize: 12 }}>You</Text> : null}
                            </View>
                        );
                    })}
                </View>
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
        marginBottom: 8,
    },
    card: {
        borderWidth: 1,
        borderRadius: 14,
        padding: 14,
        gap: 12,
    },
    roleRow: {
        flexDirection: 'row',
        gap: 8,
    },
    seatRow: {
        flexDirection: 'row',
        gap: 10,
    },
    seatTile: {
        flex: 1,
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
    },
    seatLabel: {
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 6,
    },
    seatValue: {
        fontSize: 22,
        fontWeight: '700',
    },
    filterRow: {
        flexDirection: 'row',
        gap: 8,
    },
    filterChip: {
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
    },
    memberRow: {
        borderTopWidth: 1,
        paddingTop: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    memberName: {
        fontSize: 16,
        fontWeight: '600',
    },
    memberMeta: {
        fontSize: 12,
    },
    inlineActions: {
        gap: 8,
    },
    actionChip: {
        borderWidth: 1,
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        alignItems: 'center',
    },
    noAccessText: {
        fontSize: 15,
    },
});
