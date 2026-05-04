import { Stack } from 'expo-router';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';

export default function HistoryLayout() {
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];

    return (
        <Stack
            initialRouteName="index"
            screenOptions={{
                headerStyle: { backgroundColor: theme.card },
                headerTitleStyle: { color: theme.text, fontWeight: '700', fontSize: 20 },
                headerShadowVisible: true,
                headerTintColor: theme.text,
                headerBackTitle: '',
            }}
        >
            <Stack.Screen name="index" options={{ title: 'Results' }} />
        </Stack>
    );
}
