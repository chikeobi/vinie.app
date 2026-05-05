import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useState, useCallback } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';
import { getRecentScans } from '@vinie/api';
import { requireDb } from '@/services/firebaseConfig';
import { useAuth } from '@/context/AuthContext';
import { getScannedCars, reconcileScannedCars, removeScannedCar, type StoredScan } from '@/services/scannedCarsStorage';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Trash2 } from 'lucide-react-native';
import Svg, { Path, Circle } from 'react-native-svg';

type RecentScan = StoredScan;

function timeAgo(ts: number | undefined): string {
    if (!ts) return '';
    const diff = Math.max(0, Date.now() - ts);
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    if (d < 7) return `${d}d ago`;
    const w = Math.floor(d / 7);
    if (w < 5) return `${w}w ago`;
    const mo = Math.floor(d / 30);
    return `${mo}mo ago`;
}

function CarIcon({ color }: { color: string }) {
    return (
        <Svg width={42} height={26} viewBox="0 0 42 26" fill="none">
            <Path
                d="M4 16 L4 13 C4 11.9 4.9 11 6 11 L10 11 L13 7 C13.6 6 14.8 5.5 16 5.5 L26 5.5 C27.2 5.5 28.4 6 29 7 L32 11 L36 11 C37.1 11 38 11.9 38 13 L38 16 C38 17.1 37.1 18 36 18 L34.5 18 C34.1 19.8 32.4 21 30.5 21 C28.6 21 26.9 19.8 26.5 18 L15.5 18 C15.1 19.8 13.4 21 11.5 21 C9.6 21 7.9 19.8 7.5 18 L6 18 C4.9 18 4 17.1 4 16 Z"
                stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round"
            />
            <Circle cx={11.5} cy={20} r={2.5} stroke={color} strokeWidth={1.5} />
            <Circle cx={30.5} cy={20} r={2.5} stroke={color} strokeWidth={1.5} />
        </Svg>
    );
}

export default function RecentsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { actualTheme } = useTheme();
    const { user, accessBundle } = useAuth();
    const theme = Colors[actualTheme];
    const isDark = actualTheme === 'dark';

    const imagePlaceholderBg = isDark ? '#23262A' : '#F7F8FB';
    const imagePlaceholderText = isDark ? '#5F6774' : '#C9CDD6';
    const urgentText = isDark ? '#FFC670' : '#92650A';
    const freshText = isDark ? '#79E0A0' : '#1A7A36';

    const [recentScans, setRecentScans] = useState<RecentScan[]>([]);
    const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

    useFocusEffect(
        useCallback(() => {
            const load = async () => {
                const cars = await getScannedCars().catch(() => []);
                setRecentScans(cars.slice(0, 5));

                const dealershipId = accessBundle?.dealership?.id;
                if (!user?.uid || !dealershipId) return;

                const remoteCars = await getRecentScans(requireDb(), dealershipId, { userId: user.uid }).catch(() => []);
                const reconciled = await reconcileScannedCars(remoteCars).catch(() => cars);
                setRecentScans(reconciled.slice(0, 5));
            };
            void load();
        }, [accessBundle?.dealership?.id, user?.uid])
    );

    const handleDelete = async (car: RecentScan) => {
        await removeScannedCar(car.vin);
        setRecentScans(prev => prev.filter(c => c.vin !== car.vin));
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 80 }]}
            >
                <Text style={[styles.heading, { color: theme.icon }]}>Last 5 scanned vehicles</Text>

                {recentScans.length === 0 ? (
                    <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.emptyText, { color: theme.icon }]}>No recent scans yet. Tap Scan to get started.</Text>
                    </View>
                ) : (
                    <View style={styles.cardList}>
                        {recentScans.map((car) => {
                            const showImage = car.imageUrl && !imageErrors[car.vin];
                            const daysInStock = car.daysInStock ?? 0;
                            const isAging = daysInStock > 30;
                            const scannedAgo = timeAgo(car.scannedAt);

                            return (
                                <ReanimatedSwipeable
                                    key={car.vin}
                                    renderRightActions={() => (
                                        <TouchableOpacity
                                            style={styles.deleteAction}
                                            onPress={() => handleDelete(car)}
                                            activeOpacity={0.85}
                                        >
                                            <Trash2 size={20} color="#FFFFFF" />
                                        </TouchableOpacity>
                                    )}
                                    overshootRight={false}
                                    friction={2}
                                >
                                    <TouchableOpacity
                                        activeOpacity={0.92}
                                        onPress={() => router.push(`/details/${car.vin}`)}
                                        style={[styles.vehicleCard, { backgroundColor: theme.card, borderColor: theme.border, shadowColor: isDark ? '#000000' : '#1C1C1E' }]}
                                    >
                                        <View style={styles.vehicleHeader}>
                                            {showImage ? (
                                                <Image
                                                    source={{ uri: car.imageUrl }}
                                                    style={styles.carImageBox}
                                                    resizeMode="cover"
                                                    onError={() => setImageErrors(prev => ({ ...prev, [car.vin]: true }))}
                                                />
                                            ) : (
                                                <View style={[styles.carImageBox, styles.carImagePlaceholder, { backgroundColor: imagePlaceholderBg }]}>
                                                    <CarIcon color={imagePlaceholderText} />
                                                </View>
                                            )}
                                            <View style={styles.vehicleInfo}>
                                                <View style={styles.vehicleTopGroup}>
                                                    <View style={styles.titleRow}>
                                                        <Text style={[styles.vehicleTitle, { color: theme.text }]} numberOfLines={1} ellipsizeMode="tail">
                                                            {car.year > 0 ? `${car.year} ` : ''}{car.make} {car.model}
                                                        </Text>
                                                        {scannedAgo ? (
                                                            <Text style={[styles.scannedAgo, { color: theme.icon }]} numberOfLines={1}>
                                                                {scannedAgo}
                                                            </Text>
                                                        ) : null}
                                                    </View>
                                                    <Text style={[styles.vehicleMileage, { color: theme.icon }]}>
                                                        {car.mileage ?? ''}
                                                    </Text>
                                                </View>
                                                <View style={styles.metaRow}>
                                                    <Text style={[styles.vehiclePrice, { color: theme.text }]}>
                                                        {car.marketPrice || '—'}
                                                    </Text>
                                                    {daysInStock > 0 && (
                                                        <Text style={[styles.daysOnLot, { color: isAging ? urgentText : freshText }]}>
                                                            Days on lot: {daysInStock}
                                                        </Text>
                                                    )}
                                                </View>
                                            </View>
                                        </View>
                                    </TouchableOpacity>
                                </ReanimatedSwipeable>
                            );
                        })}
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    content: {
        paddingHorizontal: 20,
        paddingTop: 16,
    },
    heading: {
        fontSize: 13,
        lineHeight: 18,
        fontWeight: '600',
        marginBottom: 14,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    emptyCard: {
        borderRadius: 14,
        borderWidth: 1,
        padding: 32,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '500',
        textAlign: 'center',
    },
    cardList: {
        gap: 16,
    },
    vehicleCard: {
        borderRadius: 16,
        borderWidth: 1,
        paddingTop: 18,
        paddingHorizontal: 18,
        paddingBottom: 18,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.07,
        shadowRadius: 8,
        elevation: 3,
    },
    vehicleHeader: {
        flexDirection: 'row',
        alignItems: 'stretch',
        gap: 12,
    },
    carImageBox: {
        width: 88,
        height: 88,
        borderRadius: 10,
        flexShrink: 0,
    },
    carImagePlaceholder: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    vehicleInfo: {
        flex: 1,
        justifyContent: 'space-between',
    },
    vehicleTopGroup: {
        gap: 4,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 6,
    },
    scannedAgo: {
        fontSize: 12,
        lineHeight: 17,
        fontWeight: '500',
        flexShrink: 0,
        marginTop: 2,
    },
    daysOnLot: {
        fontSize: 13,
        lineHeight: 17,
        fontWeight: '600',
        flexShrink: 0,
    },
    vehicleTitle: {
        fontSize: 19,
        lineHeight: 24,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    vehicleMileage: {
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '500',
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    vehiclePrice: {
        fontSize: 17,
        lineHeight: 22,
        fontWeight: '800',
    },
    deleteAction: {
        backgroundColor: '#FF3B30',
        borderRadius: 16,
        width: 72,
        height: 72,
        marginLeft: 10,
        alignSelf: 'center',
        justifyContent: 'center',
        alignItems: 'center',
    },
});
