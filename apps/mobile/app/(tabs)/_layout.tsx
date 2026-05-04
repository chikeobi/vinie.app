import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ScanLine } from 'lucide-react-native';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';

// Material Design gear paths
const GEAR_OUTER = "M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.1 7.1 0 0 0-1.62-.94L14.4 2.81a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54a7.1 7.1 0 0 0-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.49.49 0 0 0 .12.61l2.03 1.58C4.84 11.36 4.8 11.69 4.8 12s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.04.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58z";
const GEAR_HOLE = "M12 15.6a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z";

function InventoryIcon({ color, focused }: { color: string; focused: boolean }) {
    return (
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
            <Path
                d="M3 11.5V15a1 1 0 0 0 1 1h.5a2 2 0 0 0 4 0h7a2 2 0 0 0 4 0h.5a1 1 0 0 0 1-1v-3.5l-2.5-4A1.5 1.5 0 0 0 17.2 7H6.8a1.5 1.5 0 0 0-1.3.76L3 11.5Z"
                fill={focused ? color : 'none'}
                stroke={focused ? 'none' : color}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path d="M3 12h18" stroke={focused ? 'none' : color} strokeWidth={1.4} strokeLinecap="round" />
        </Svg>
    );
}

function RecentsIcon({ color, focused }: { color: string; focused: boolean }) {
    return (
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
            <Path
                d="M12 8v4l2.5 2.5"
                stroke={color}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path
                d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"
                fill={focused ? color : 'none'}
                stroke={focused ? 'none' : color}
                strokeWidth={1.8}
            />
            {focused && (
                <Path
                    d="M12 8v4l2.5 2.5"
                    stroke="white"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            )}
        </Svg>
    );
}

function ScanTabIcon({ accentColor }: { accentColor: string }) {
    return (
        <View style={[styles.scanBubble, { backgroundColor: accentColor }]}>
            <ScanLine size={24} color="#FFFFFF" strokeWidth={2} />
        </View>
    );
}

function CoachIcon({ color, focused }: { color: string; focused: boolean }) {
    return (
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
            <Path
                d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                fill={focused ? color : 'none'}
                stroke={focused ? 'none' : color}
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            {!focused && (
                <>
                    <Path d="M8 10h8" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
                    <Path d="M8 13.5h5" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
                </>
            )}
        </Svg>
    );
}

function SettingsIcon({ color, focused, holeColor }: { color: string; focused: boolean; holeColor: string }) {
    if (focused) {
        return (
            <Svg width={28} height={28} viewBox="0 0 24 24">
                <Path d={GEAR_OUTER} fill={color} />
                <Path d={GEAR_HOLE} fill={holeColor} />
            </Svg>
        );
    }
    return (
        <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
            <Path d={GEAR_OUTER} stroke={color} strokeWidth={1.1} strokeLinejoin="round" />
            <Path d={GEAR_HOLE} stroke={color} strokeWidth={1.1} />
        </Svg>
    );
}

const renderLabel = (label: string, focused: boolean, activeColor: string, inactiveColor: string) => (
    <Text style={[styles.tabLabel, { color: focused ? activeColor : inactiveColor, fontWeight: focused ? '600' : '500' }]}>
        {label}
    </Text>
);

export default function TabLayout() {
    const insets = useSafeAreaInsets();
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const chrome = {
        headerBackground: theme.card,
        border: theme.border,
        active: actualTheme === 'dark' ? '#FFFFFF' : '#1C1C1E',
        inactiveStroke: theme.icon,
        inactiveLabel: theme.icon,
    };

    return (
        <Tabs
            screenOptions={{
                headerStyle: {
                    backgroundColor: theme.background,
                    borderBottomWidth: 0,
                    shadowOpacity: 0,
                    elevation: 0,
                },
                headerTitleStyle: { color: theme.text, fontWeight: '700', fontSize: 20 },
                headerTitleAlign: 'center',
                headerTintColor: theme.text,
                headerShadowVisible: false,
                tabBarShowLabel: true,
                tabBarStyle: {
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: 58 + insets.bottom,
                    backgroundColor: chrome.headerBackground,
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: chrome.border,
                    elevation: 0,
                    shadowOpacity: 0,
                    paddingBottom: insets.bottom || 8,
                    paddingTop: 8,
                    paddingHorizontal: 4,
                    overflow: 'visible',
                },
                tabBarItemStyle: {
                    paddingVertical: 2,
                },
            }}
        >
            {/* Tab 1 — Inventory */}
            <Tabs.Screen
                name="index"
                options={{
                    headerShown: true,
                    title: 'Inventory',
                    tabBarLabel: ({ focused }) => renderLabel('Inventory', focused, chrome.active, chrome.inactiveLabel),
                    tabBarIcon: ({ focused }) => <InventoryIcon color={focused ? chrome.active : chrome.inactiveStroke} focused={focused} />,
                }}
            />

            {/* Tab 2 — Recents */}
            <Tabs.Screen
                name="recents"
                options={{
                    headerShown: true,
                    title: 'Recents',
                    tabBarLabel: ({ focused }) => renderLabel('Recents', focused, chrome.active, chrome.inactiveLabel),
                    tabBarIcon: ({ focused }) => <RecentsIcon color={focused ? chrome.active : chrome.inactiveStroke} focused={focused} />,
                }}
            />

            {/* Tab 3 — Scan (middle) */}
            <Tabs.Screen
                name="scan-action"
                options={{
                    headerShown: true,
                    title: 'Scan',
                    tabBarLabel: () => null,
                    tabBarIcon: () => <ScanTabIcon accentColor={theme.accent} />,
                    tabBarItemStyle: {
                        paddingVertical: 0,
                        marginTop: -6,
                    },
                }}
            />

            {/* Tab 4 — Coach */}
            <Tabs.Screen
                name="scripts/index"
                options={{
                    headerShown: true,
                    title: 'Coach',
                    tabBarLabel: ({ focused }) => renderLabel('Coach', focused, chrome.active, chrome.inactiveLabel),
                    tabBarIcon: ({ focused }) => <CoachIcon color={focused ? chrome.active : chrome.inactiveStroke} focused={focused} />,
                }}
            />

            {/* Tab 5 — Settings */}
            <Tabs.Screen
                name="settings"
                options={{
                    headerShown: true,
                    title: 'Settings',
                    tabBarLabel: ({ focused }) => renderLabel('Settings', focused, chrome.active, chrome.inactiveLabel),
                    tabBarIcon: ({ focused }) => <SettingsIcon color={focused ? chrome.active : chrome.inactiveStroke} focused={focused} holeColor={chrome.headerBackground} />,
                }}
            />

            {/* Hidden routes */}
            <Tabs.Screen name="results" options={{ href: null }} />
        </Tabs>
    );
}

const styles = StyleSheet.create({
    tabLabel: {
        fontSize: 11,
        lineHeight: 13,
        marginTop: 3,
    },
    scanBubble: {
        width: 52,
        height: 52,
        borderRadius: 26,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: -14,
        shadowColor: '#6C47FF',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
        elevation: 8,
    },
});
