import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { signInWithCustomToken } from 'firebase/auth';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { redeemInviteLink } from '@vinie/api';
import { requireAuth, requireFunctions } from '@/services/firebaseConfig';

export default function AcceptInviteScreen() {
    const router = useRouter();
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const params = useLocalSearchParams<{ token?: string | string[] }>();
    const [message, setMessage] = useState('Validating your invite…');

    useEffect(() => {
        const token = Array.isArray(params.token) ? params.token[0] : params.token;
        if (!token) {
            setMessage('This invite link is missing its token.');
            return;
        }

        let cancelled = false;

        const acceptInvite = async () => {
            try {
                const customToken = await redeemInviteLink(requireFunctions(), token);
                await signInWithCustomToken(requireAuth(), customToken);
                if (!cancelled) {
                    router.replace('/(tabs)');
                }
            } catch (error) {
                const friendlyMessage = error instanceof Error ? error.message : 'Unable to accept this invite right now.';
                if (!cancelled) {
                    setMessage(friendlyMessage);
                    Alert.alert('Invite failed', friendlyMessage);
                }
            }
        };

        void acceptInvite();

        return () => {
            cancelled = true;
        };
    }, [params.token, router]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={styles.content}>
                <ActivityIndicator size="large" color={theme.tint} />
                <Text style={[styles.title, { color: theme.text }]}>Accepting Invite</Text>
                <Text style={[styles.message, { color: theme.icon }]}>{message}</Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        marginTop: 18,
    },
    message: {
        fontSize: 15,
        textAlign: 'center',
        lineHeight: 22,
        marginTop: 10,
    },
});
