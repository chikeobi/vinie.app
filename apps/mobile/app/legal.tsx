import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { ChevronLeft } from 'lucide-react-native';

const LEGAL_LINKS = [
    {
        id: 'privacy',
        label: 'Privacy Policy',
        description: 'How Vinie collects and uses data.',
        url: 'https://chikeobi.com/vinie/privacy',
    },
    {
        id: 'terms',
        label: 'Terms of Service',
        description: 'Rules for using the Vinie platform.',
        url: 'https://chikeobi.com/vinie/terms',
    },
    {
        id: 'support',
        label: 'Support',
        description: 'Contact support for billing, account, and product help.',
        url: 'mailto:support@vinieapp.com',
    },
];

export default function LegalScreen() {
    const router = useRouter();
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];

    const backButton = () => (
        <Pressable onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ paddingHorizontal: 4 }}>
            <ChevronLeft size={24} color={theme.text} />
        </Pressable>
    );

    const openLink = async (url: string) => {
        try {
            const supported = await Linking.canOpenURL(url);
            if (!supported) {
                throw new Error('This link could not be opened on your device.');
            }

            await Linking.openURL(url);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'This link could not be opened right now.';
            Alert.alert('Link unavailable', message);
        }
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <Stack.Screen options={{ headerShown: true, title: 'Legal & Support', headerLeft: backButton, headerStyle: { backgroundColor: theme.background }, headerTitleStyle: { color: theme.text, fontWeight: '700', fontSize: 20 }, headerTintColor: theme.text }} />
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={[styles.title, { color: theme.text }]}>Legal & Support</Text>
                <Text style={[styles.subtitle, { color: theme.icon }]}>Privacy, terms, and support resources for your account.</Text>

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    {LEGAL_LINKS.map((item, index) => (
                        <TouchableOpacity
                            key={item.id}
                            style={[
                                styles.row,
                                index > 0 ? { borderTopWidth: 1, borderTopColor: theme.border } : null,
                            ]}
                            onPress={() => openLink(item.url)}
                        >
                            <Text style={[styles.rowLabel, { color: theme.text }]}>{item.label}</Text>
                            <Text style={[styles.rowDescription, { color: theme.icon }]}>{item.description}</Text>
                            <Text style={[styles.rowLink, { color: theme.tint }]}>{item.url}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.sectionTitle, { color: theme.text }]}>Account Deletion Policy</Text>
                    <Text style={[styles.sectionText, { color: theme.icon }]}>Users can delete their account from Settings inside the app.</Text>
                    <TouchableOpacity
                        style={[styles.inlineButton, { borderColor: theme.border }]}
                        onPress={() => router.push('/support')}
                    >
                        <Text style={{ color: theme.text }}>Open Support Request Form</Text>
                    </TouchableOpacity>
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
        overflow: 'hidden',
    },
    row: {
        paddingHorizontal: 14,
        paddingVertical: 12,
        gap: 4,
    },
    rowLabel: {
        fontSize: 15,
        fontWeight: '600',
    },
    rowDescription: {
        fontSize: 12,
    },
    rowLink: {
        fontSize: 12,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        paddingHorizontal: 14,
        paddingTop: 12,
    },
    sectionText: {
        fontSize: 13,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    inlineButton: {
        marginHorizontal: 14,
        marginBottom: 14,
        borderWidth: 1,
        borderRadius: 10,
        paddingVertical: 10,
        alignItems: 'center',
    },
});
