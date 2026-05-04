import { View, Text, StyleSheet, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard } from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import Input from '@/components/Input';
import Button from '@/components/Button';
import { SafeAreaView } from 'react-native-safe-area-context';
import { requireAuth } from '@/services/firebaseConfig';

export default function ForgotPasswordScreen() {
    const router = useRouter();
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);

    const handleSend = async () => {
        const trimmed = email.trim();
        if (!trimmed) {
            Alert.alert('Enter your email', 'Type the email address on your account.');
            return;
        }

        try {
            setLoading(true);
            await sendPasswordResetEmail(requireAuth(), trimmed);
            setSent(true);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Could not send reset email.';
            Alert.alert('Error', message);
        } finally {
            setLoading(false);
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

                        {sent ? (
                            <View style={styles.sentState}>
                                <Text style={styles.sentIcon}>✉️</Text>
                                <Text style={[styles.title, { color: theme.text }]}>Check your inbox</Text>
                                <Text style={[styles.subtitle, { color: theme.icon }]}>
                                    We sent a password reset link to{'\n'}
                                    <Text style={{ fontWeight: '600', color: theme.text }}>{email.trim()}</Text>
                                </Text>
                                <TouchableOpacity
                                    style={[styles.backLink, { borderColor: theme.border }]}
                                    onPress={() => router.back()}
                                >
                                    <Text style={[styles.backLinkText, { color: theme.text }]}>Back to Sign In</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <>
                                <Text style={[styles.title, { color: theme.text }]}>Reset Password</Text>
                                <Text style={[styles.subtitle, { color: theme.icon }]}>
                                    Enter your account email and we'll send a reset link.
                                </Text>

                                <Input
                                    placeholder="Email"
                                    value={email}
                                    onChangeText={setEmail}
                                    label="Email Address"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    returnKeyType="send"
                                    onSubmitEditing={handleSend}
                                />

                                <Button title="Send Reset Link" onPress={handleSend} loading={loading} />

                                <TouchableOpacity style={styles.cancelRow} onPress={() => router.back()}>
                                    <Text style={[styles.cancelText, { color: theme.icon }]}>Back to Sign In</Text>
                                </TouchableOpacity>
                            </>
                        )}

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
        lineHeight: 24,
        marginBottom: 32,
    },
    cancelRow: {
        alignItems: 'center',
        marginTop: 20,
    },
    cancelText: {
        fontSize: 15,
        fontWeight: '500',
    },
    sentState: {
        alignItems: 'center',
    },
    sentIcon: {
        fontSize: 52,
        marginBottom: 20,
    },
    backLink: {
        marginTop: 32,
        borderWidth: 1,
        borderRadius: 14,
        paddingVertical: 16,
        paddingHorizontal: 40,
    },
    backLinkText: {
        fontSize: 16,
        fontWeight: '600',
    },
});
