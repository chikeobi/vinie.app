import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Colors } from '@/constants/Colors';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import Button from '@/components/Button';
import { clearScannedCars } from '@/services/scannedCarsStorage';
import { useAuth } from '@/context/AuthContext';

export default function SettingsScreen() {
    const router = useRouter();
    const { theme: currentThemeMode, setTheme, actualTheme } = useTheme();
    const { logout, deleteAccount, accessBundle } = useAuth();
    const theme = Colors[actualTheme];
    const [radius, setRadius] = useState(25);
    const [signingOut, setSigningOut] = useState(false);
    const [deletingAccount, setDeletingAccount] = useState(false);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            const savedRadius = await AsyncStorage.getItem('radius');
            if (savedRadius) setRadius(parseInt(savedRadius));
        } catch (e) {
            console.error('Failed to load settings');
        }
    };

    const saveRadius = async (newRadius: number) => {
        setRadius(newRadius);
        await AsyncStorage.setItem('radius', newRadius.toString());
    };

    const handleSignOut = async () => {
        if (signingOut) return;
        setSigningOut(true);
        try {
            await logout();
            await Promise.all([
                AsyncStorage.removeItem('radius'),
                clearScannedCars(),
            ]);
            router.replace('/(auth)/login');
        } catch (e) {
            Alert.alert('Sign out failed', 'Please try again.');
        } finally {
            setSigningOut(false);
        }
    };

    const handleDeleteAccount = () => {
        if (deletingAccount) return;

        Alert.alert(
            'Delete account?',
            'This permanently removes your account and cannot be undone. If you are the last active admin for a dealership, assign another admin first.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                        Alert.alert(
                            'Final confirmation',
                            'Are you absolutely sure you want to delete your account?',
                            [
                                { text: 'No', style: 'cancel' },
                                {
                                    text: 'Yes, delete',
                                    style: 'destructive',
                                    onPress: async () => {
                                        setDeletingAccount(true);
                                        try {
                                            await deleteAccount();
                                            await Promise.all([
                                                AsyncStorage.removeItem('radius'),
                                                clearScannedCars(),
                                            ]);
                                            router.replace('/(auth)/login');
                                        } catch (error) {
                                            const message = error instanceof Error ? error.message : 'Unable to delete account right now.';
                                            Alert.alert('Delete failed', message);
                                        } finally {
                                            setDeletingAccount(false);
                                        }
                                    },
                                },
                            ],
                        );
                    },
                },
            ],
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <ScrollView contentContainerStyle={styles.content}>

                {/* Search Preferences Section */}
                <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionHeader, { color: theme.icon }]}>SEARCH RADIUS</Text>
                    <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <View style={styles.rowContent}>
                            <View style={styles.buttonGroup}>
                                {[25, 50, 100].map((r) => (
                                    <View key={r} style={styles.buttonItem}>
                                        <Button
                                            title={`${r} mi`}
                                            onPress={() => saveRadius(r)}
                                            variant={radius === r ? 'primary' : 'outline'}
                                        />
                                    </View>
                                ))}
                            </View>
                        </View>
                    </View>
                </View>

                {/* Appearance Section */}
                <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionHeader, { color: theme.icon }]}>THEME</Text>
                    <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <View style={styles.rowContent}>
                            <View style={styles.buttonGroup}>
                                {(['system', 'light', 'dark'] as const).map((t) => (
                                    <View key={t} style={styles.buttonItem}>
                                        <Button
                                            title={t === 'system' ? 'Auto' : t.charAt(0).toUpperCase() + t.slice(1)}
                                            onPress={() => setTheme(t)}
                                            variant={currentThemeMode === t ? 'primary' : 'outline'}
                                        />
                                    </View>
                                ))}
                            </View>
                        </View>
                    </View>
                </View>

                {/* Actions Section */}
                <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionHeader, { color: theme.icon }]}>DEALERSHIP</Text>
                    <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        {(accessBundle?.membership.role === 'admin' || accessBundle?.membership.role === 'manager') && (
                            <TouchableOpacity
                                style={[styles.actionItem, styles.actionItemBorder, { borderBottomColor: theme.border }]}
                                onPress={() => router.push('/team')}
                            >
                                <Text style={[styles.actionLabel, { color: theme.text }]}>Manage Team</Text>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity
                            style={[styles.actionItem, styles.actionItemBorder, { borderBottomColor: theme.border }]}
                            onPress={() => router.push('/legal')}
                        >
                            <Text style={[styles.actionLabel, { color: theme.text }]}>Legal & Support</Text>
                        </TouchableOpacity>
                        <View style={styles.rowContent}>
                            <Text style={{ color: theme.icon, fontSize: 13 }}>
                                Role: {accessBundle?.membership.role ?? 'unknown'}
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.sectionContainer}>
                    <View style={[styles.section, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <TouchableOpacity
                            style={[styles.actionItem, deletingAccount && styles.disabledAction]}
                            onPress={handleDeleteAccount}
                            disabled={deletingAccount}
                        >
                            {deletingAccount ? (
                                <ActivityIndicator color="#FF3B30" />
                            ) : (
                                <Text style={[styles.actionLabel, { color: '#FF3B30' }]}>Delete Account</Text>
                            )}
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionItem, signingOut && styles.disabledAction]}
                            onPress={handleSignOut}
                            disabled={signingOut}
                        >
                            {signingOut ? (
                                <ActivityIndicator color="#FF3B30" />
                            ) : (
                                <Text style={[styles.actionLabel, { color: '#FF3B30' }]}>Sign Out</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    navBar: {
        height: 56,
        justifyContent: 'center',
        alignItems: 'center',
        borderBottomWidth: 0,
        backgroundColor: 'transparent',
    },
    navTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#000',
    },
    content: {
        paddingTop: 16,
        paddingBottom: 120,
    },
    sectionContainer: {
        marginBottom: 16,
    },
    sectionHeader: {
        fontSize: 12,
        lineHeight: 16,
        fontWeight: '500',
        marginBottom: 8,
        marginLeft: 20,
        textTransform: 'uppercase',
        letterSpacing: 0.72,
    },
    section: {
        borderRadius: 14,
        borderWidth: 1,
        marginHorizontal: 20,
        overflow: 'hidden',
    },
    rowContent: {
        padding: 18,
    },
    buttonGroup: {
        flexDirection: 'row',
        gap: 8,
        width: '100%',
        justifyContent: 'space-between',
    },
    buttonItem: {
        flex: 1,
    },
    actionItem: {
        paddingVertical: 16,
        paddingHorizontal: 18,
        alignItems: 'flex-start',
        justifyContent: 'center',
    },
    actionItemBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    actionLabel: {
        fontSize: 16,
        lineHeight: 20,
        fontWeight: '400',
    },
    disabledAction: {
        opacity: 0.7,
    },
});
