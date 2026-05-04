import { View, Text, StyleSheet, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, TextInput } from 'react-native';
import { useRouter, Link } from 'expo-router';
import { useState, useRef } from 'react';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import Input from '@/components/Input';
import Button from '@/components/Button';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';

export default function LoginScreen() {
    const router = useRouter();
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const { login } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [loading, setLoading] = useState(false);
    const passwordRef = useRef<TextInput>(null);

    const handleLogin = async () => {
        if (!email.trim() || !password.trim()) {
            Alert.alert('Missing fields', 'Enter your email and password.');
            return;
        }

        try {
            setLoading(true);
            await login(email, password, rememberMe);
            setLoading(false);
            router.replace('/(tabs)');
        } catch (error) {
            setLoading(false);
            const message = error instanceof Error ? error.message : 'Unable to sign in right now.';
            Alert.alert('Sign in failed', message);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                    <View style={styles.content}>
                        <Text style={[styles.title, { color: theme.text }]}>Welcome Back</Text>
                        <Text style={[styles.subtitle, { color: theme.icon }]}>Sign in to continue</Text>

                        <Input
                            placeholder="Email"
                            value={email}
                            onChangeText={setEmail}
                            label="Email Address"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            returnKeyType="next"
                            onSubmitEditing={() => passwordRef.current?.focus()}
                        />
                        <Input
                            ref={passwordRef}
                            placeholder="Password"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry
                            label="Password"
                            returnKeyType="done"
                            onSubmitEditing={handleLogin}
                        />

                        <TouchableOpacity
                            style={styles.forgotRow}
                            onPress={() => router.push('/(auth)/forgot-password')}
                            activeOpacity={0.7}
                        >
                            <Text style={[styles.forgotText, { color: theme.tint }]}>Forgot password?</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.rememberRow}
                            onPress={() => setRememberMe(v => !v)}
                            activeOpacity={0.7}
                        >
                            <View style={[
                                styles.checkbox,
                                { borderColor: rememberMe ? theme.tint : theme.icon },
                                rememberMe && { backgroundColor: theme.tint },
                            ]}>
                                {rememberMe && <Text style={styles.checkmark}>✓</Text>}
                            </View>
                            <Text style={[styles.rememberLabel, { color: theme.icon }]}>
                                Remember me on this device
                            </Text>
                        </TouchableOpacity>

                        <Button title="Sign In" onPress={handleLogin} loading={loading} />

                        <View style={styles.footer}>
                            <Text style={[styles.footerText, { color: theme.icon }]}>Don't have an account? </Text>
                            <Link href="/(auth)/signup" asChild>
                                <TouchableOpacity>
                                    <Text style={[styles.link, { color: theme.tint }]}>Sign Up</Text>
                                </TouchableOpacity>
                            </Link>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </KeyboardAvoidingView>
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
    forgotRow: {
        alignSelf: 'flex-end',
        marginTop: 4,
        marginBottom: 8,
    },
    forgotText: {
        fontSize: 14,
        fontWeight: '500',
    },
    rememberRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginTop: 4,
        marginBottom: 20,
    },
    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 5,
        borderWidth: 1.5,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkmark: {
        color: '#FFFFFF',
        fontSize: 12,
        fontWeight: '700',
        lineHeight: 16,
    },
    rememberLabel: {
        fontSize: 14,
        lineHeight: 19,
        fontWeight: '400',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 24,
    },
    footerText: {
    },
    link: {
        fontWeight: '600',
    },
});
