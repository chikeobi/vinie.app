import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useRouter, Link } from 'expo-router';
import { useState } from 'react';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import Input from '@/components/Input';
import Button from '@/components/Button';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';

export default function SignupScreen() {
    const router = useRouter();
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const { signup } = useAuth();
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [dealershipName, setDealershipName] = useState('');
    const [inviteCode, setInviteCode] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSignup = async () => {
        if (!fullName.trim() || !email.trim() || !password.trim()) {
            Alert.alert('Missing fields', 'Name, email, and password are required.');
            return;
        }

        if (!inviteCode.trim() && !dealershipName.trim()) {
            Alert.alert('Missing dealership', 'Enter a dealership name, or use an invite code.');
            return;
        }

        if (password.length < 6) {
            Alert.alert('Weak password', 'Use at least 6 characters.');
            return;
        }

        try {
            setLoading(true);
            await signup({
                fullName,
                email,
                password,
                dealershipName,
                inviteCode,
            });
            setLoading(false);
            router.replace('/(tabs)');
        } catch (error) {
            setLoading(false);
            const message = error instanceof Error ? error.message : 'Unable to create account right now.';
            Alert.alert('Signup failed', message);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={styles.content}>
                <Text style={[styles.title, { color: theme.text }]}>Create Account</Text>
                <Text style={[styles.subtitle, { color: theme.icon }]}>Start your dealership account or join with an invite</Text>

                <Input
                    placeholder="Full name"
                    value={fullName}
                    onChangeText={setFullName}
                    label="Your Name"
                />

                <Input
                    placeholder="Email"
                    value={email}
                    onChangeText={setEmail}
                    label="Email Address"
                />
                <Input
                    placeholder="Password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    label="Password"
                />
                <Input
                    placeholder="Dealership Name"
                    value={dealershipName}
                    onChangeText={setDealershipName}
                    label="Dealership Name (new account)"
                />
                <Input
                    placeholder="ABC123"
                    value={inviteCode}
                    onChangeText={setInviteCode}
                    label="Invite Code (if manager invited you)"
                />

                <Button title="Sign Up" onPress={handleSignup} loading={loading} />

                <View style={styles.footer}>
                    <Text style={[styles.footerText, { color: theme.icon }]}>Already have an account? </Text>
                    <Link href="/(auth)/login" asChild>
                        <TouchableOpacity>
                            <Text style={[styles.link, { color: theme.tint }]}>Sign In</Text>
                        </TouchableOpacity>
                    </Link>
                </View>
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
        padding: 24,
        justifyContent: 'center',
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        marginBottom: 32,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 24,
    },
    footerText: {
        // color will be applied dynamically
    },
    link: {
        fontWeight: '600',
    },
});
