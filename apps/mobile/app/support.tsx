import { useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import Constants from 'expo-constants';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/Button';
import { openSupportEmail, SupportCategory } from '@/services/supportService';

const CATEGORIES: SupportCategory[] = [
    'Account Deletion Request',
    'Billing Question',
    'Bug Report',
    'Feature Request',
    'General Support',
];

export default function SupportScreen() {
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const router = useRouter();
    const { accessBundle, user } = useAuth();
    const backButton = () => (
        <TouchableOpacity onPress={() => router.back()} style={{ paddingRight: 8 }}>
            <ChevronLeft size={24} color={theme.text} />
        </TouchableOpacity>
    );

    const [category, setCategory] = useState<SupportCategory>('General Support');
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);

    const appVersion = useMemo(() => {
        const configVersion = Constants.expoConfig?.version;
        return configVersion ?? 'unknown';
    }, []);

    const sendRequest = async () => {
        try {
            setSending(true);
            await openSupportEmail({
                category,
                userEmail: user?.email ?? undefined,
                dealershipName: accessBundle?.dealership.name,
                role: accessBundle?.membership.role,
                appVersion,
                platform: Platform.OS,
                message,
            });
        } catch (error) {
            const details = error instanceof Error ? error.message : 'Could not open your email app.';
            Alert.alert('Support request failed', details);
        } finally {
            setSending(false);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <Stack.Screen options={{ headerShown: true, title: 'Support Request', headerLeft: backButton, headerStyle: { backgroundColor: theme.background }, headerTitleStyle: { color: theme.text, fontWeight: '700', fontSize: 20 }, headerTintColor: theme.text }} />
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={[styles.title, { color: theme.text }]}>Need help?</Text>
                <Text style={[styles.subtitle, { color: theme.icon }]}>Send support with your app and account context attached.</Text>

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Category</Text>
                    <View style={styles.categoryWrap}>
                        {CATEGORIES.map((item) => (
                            <TouchableOpacity
                                key={item}
                                style={[
                                    styles.categoryChip,
                                    {
                                        borderColor: category === item ? theme.tint : theme.border,
                                        backgroundColor: category === item ? theme.background : 'transparent',
                                    },
                                ]}
                                onPress={() => setCategory(item)}
                            >
                                <Text style={{ color: category === item ? theme.text : theme.icon, fontSize: 12 }}>{item}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Message</Text>
                    <TextInput
                        value={message}
                        onChangeText={setMessage}
                        multiline
                        style={[
                            styles.input,
                            {
                                color: theme.text,
                                borderColor: theme.border,
                                backgroundColor: theme.background,
                            },
                        ]}
                        placeholder="Describe your issue or request"
                        placeholderTextColor={theme.icon}
                    />
                    <Text style={[styles.contextText, { color: theme.icon }]}>Account context included automatically: email, dealership, role, platform, app version.</Text>
                    <Button title="Send via Email" onPress={sendRequest} loading={sending} />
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
    },
    card: {
        borderWidth: 1,
        borderRadius: 14,
        padding: 14,
        gap: 12,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
    },
    categoryWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    categoryChip: {
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 8,
    },
    input: {
        minHeight: 130,
        borderWidth: 1,
        borderRadius: 10,
        padding: 10,
        textAlignVertical: 'top',
    },
    contextText: {
        fontSize: 12,
    },
});
