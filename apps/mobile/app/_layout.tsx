import '../global.css';
import { Stack, useSegments, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { initMonitoring, setMonitoringTag, wrapRootComponent } from '@/services/monitoring';
import { flushPendingScans } from '@/services/scannedCarsStorage';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ActivityIndicator, AppState, View, useColorScheme, Text, TextInput, TouchableOpacity } from 'react-native';

// Prevent iOS "Large Text" accessibility setting from inflating app fonts
(Text as any).defaultProps = { ...((Text as any).defaultProps || {}), maxFontSizeMultiplier: 1.0 };
(TextInput as any).defaultProps = { ...((TextInput as any).defaultProps || {}), maxFontSizeMultiplier: 1.0 };
import { useEffect } from 'react';
import { Colors } from '@/constants/Colors';

initMonitoring();

function RootLayoutNav() {
    const { actualTheme } = useTheme();
    const { user, loading, accessReason, accessError, refreshAccess, logout } = useAuth();
    const theme = Colors[actualTheme];
    const onTint = actualTheme === 'dark' ? '#151718' : '#FFFFFF';
    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        setMonitoringTag('auth.state', user ? 'signed_in' : 'signed_out');
        setMonitoringTag('access.reason', accessReason);
        setMonitoringTag('route.segment', segments.join('/') || 'root');

        if (loading) return;
        if (accessError) return;

        const inAuthGroup = segments[0] === '(auth)';
        const onSubscriptionScreen = segments[0] === 'subscription';

        if (!user && !inAuthGroup) {
            router.replace('/(auth)/login');
            return;
        }

        if (user && accessReason !== 'ok' && !onSubscriptionScreen) {
            router.replace('/subscription');
            return;
        } else if (user && inAuthGroup) {
            router.replace('/(tabs)');
        }
    }, [loading, user, segments, router, accessReason, accessError]);

    useEffect(() => {
        if (!user || accessReason !== 'ok') return;
        void flushPendingScans();
    }, [accessReason, user]);

    useEffect(() => {
        if (!user) return;

        const subscription = AppState.addEventListener('change', (nextState) => {
            if (nextState !== 'active') return;
            void flushPendingScans();
        });

        return () => {
            subscription.remove();
        };
    }, [user]);

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background }}>
                <ActivityIndicator size="large" color={theme.tint} />
            </View>
        );
    }

    if (user && accessError) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background, paddingHorizontal: 24 }}>
                <Text style={{ color: theme.text, fontSize: 24, fontWeight: '700', textAlign: 'center', marginBottom: 10 }}>
                    Unable to load your account
                </Text>
                <Text style={{ color: theme.icon, fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 24 }}>
                    {accessError}
                </Text>
                <TouchableOpacity
                    onPress={() => void refreshAccess()}
                    style={{ backgroundColor: theme.tint, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, marginBottom: 12, minWidth: 180, alignItems: 'center' }}
                >
                    <Text style={{ color: onTint, fontWeight: '700' }}>Try Again</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    onPress={() => void logout()}
                    style={{ borderColor: theme.border, borderWidth: 1, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, minWidth: 180, alignItems: 'center' }}
                >
                    <Text style={{ color: theme.text, fontWeight: '600' }}>Sign Out</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <>
            <Stack screenOptions={{ headerShown: false, headerBackTitle: '' }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false, headerBackTitle: '' }} />
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            </Stack>
            <StatusBar style={actualTheme === 'dark' ? 'light' : 'dark'} translucent />
        </>
    );
}

function RootLayout() {
    // Use system color scheme for the outermost background (safe area zones)
    // so the edges match the theme even before ThemeProvider resolves saved preference
    const systemScheme = useColorScheme();
    const bg = Colors[systemScheme ?? 'dark'].background;

    return (
        <GestureHandlerRootView style={{ flex: 1, backgroundColor: bg }}>
            <ThemeProvider>
                <AuthProvider>
                    <RootLayoutNav />
                </AuthProvider>
            </ThemeProvider>
        </GestureHandlerRootView>
    );
}

export default wrapRootComponent(RootLayout);
