import { Dimensions, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useState, useCallback } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';
import { getScannedCars, getPinnedVins, removeScannedCar } from '@/services/scannedCarsStorage';
import { getDealershipInventory } from '@vinie/api';
import type { InventoryVehicle } from '@vinie/types';
import { requireDb } from '@/services/firebaseConfig';
import { CarDetails } from '@/services/vinService';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { Search, X, Sparkles, Zap, Star, TrendingDown, Clock, Trash2, Pin } from 'lucide-react-native';
import Svg, { Path, Circle } from 'react-native-svg';

const { width } = Dimensions.get('window');
const TAB_WIDTH = (width - 60) / 3;

type InventoryFilter = 'All' | 'Price drop' | 'Specials' | 'Aged' | 'Pinned' | 'Fresh';
type StoredScan = CarDetails & { source: 'scan'; scannedAt?: number };
type PipelineVehicle = InventoryVehicle | StoredScan;

const FILTERS: { key: InventoryFilter; Icon: typeof Sparkles }[] = [
    { key: 'All', Icon: Sparkles },
    { key: 'Price drop', Icon: TrendingDown },
    { key: 'Specials', Icon: Star },
    { key: 'Aged', Icon: Zap },
    { key: 'Pinned', Icon: Pin },
    { key: 'Fresh', Icon: Clock },
];

function getVehicleTimestamp(car: PipelineVehicle): number | undefined {
    return car.source === 'inventory' ? (car.updatedAt ?? car.uploadedAt) : (car as StoredScan).scannedAt;
}

function getDaysOnLot(car: PipelineVehicle): number {
    if (car.source === 'inventory') return (car as InventoryVehicle).daysOnLot ?? 0;
    return (car as StoredScan).daysInStock ?? 0;
}

function getDisplayPrice(car: PipelineVehicle): string {
    if (car.source === 'inventory') {
        const v = car as InventoryVehicle;
        return v.price > 0 ? '$' + v.price.toLocaleString() : '—';
    }
    return (car as StoredScan).marketPrice || '—';
}

function getDisplayMileage(car: PipelineVehicle): string {
    if (car.source === 'inventory') {
        const m = (car as InventoryVehicle).mileage;
        return m && m > 0 ? m.toLocaleString() + ' mi' : '';
    }
    return (car as StoredScan).mileage ?? '';
}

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

function mergeVehicles(inventoryCars: InventoryVehicle[], scannedCars: CarDetails[]): PipelineVehicle[] {
    const merged = new Map<string, PipelineVehicle>();
    inventoryCars.forEach((car) => merged.set(car.vin, car));
    scannedCars.forEach((car) => {
        const existing = merged.get(car.vin);
        const scan: StoredScan = { ...car, source: 'scan' };
        if (!existing) { merged.set(car.vin, scan); return; }
        merged.set(car.vin, {
            ...scan,
            ...existing,
            imageUrl: existing.imageUrl || scan.imageUrl,
            features: existing.features?.length ? existing.features : scan.features,
            marketStats: existing.marketStats ?? scan.marketStats,
        });
    });
    return Array.from(merged.values()).sort((a, b) => (getVehicleTimestamp(b) ?? 0) - (getVehicleTimestamp(a) ?? 0));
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

export default function InventoryScreen() {
    const router = useRouter();
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const isDark = actualTheme === 'dark';
    const { accessBundle } = useAuth();

    const tabActiveBg = isDark ? '#ECEDEE' : '#1C1C1E';
    const tabActiveText = isDark ? '#151718' : '#FFFFFF';
    const imagePlaceholderBg = isDark ? '#23262A' : '#F7F8FB';
    const imagePlaceholderText = isDark ? '#5F6774' : '#C9CDD6';

    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState<InventoryFilter>('All');
    const [allCars, setAllCars] = useState<PipelineVehicle[]>([]);
    const [pinnedVins, setPinnedVins] = useState<string[]>([]);
    const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

    useFocusEffect(
        useCallback(() => {
            const load = async () => {
                const dealershipId = accessBundle?.dealership?.id;
                const [inventoryCars, scannedCars, pins] = await Promise.all([
                    dealershipId ? getDealershipInventory(requireDb(), dealershipId).catch(() => []) : Promise.resolve([]),
                    getScannedCars().catch(() => []),
                    getPinnedVins().catch(() => []),
                ]);
                setAllCars(mergeVehicles(inventoryCars, scannedCars));
                setPinnedVins(pins);
            };
            void load();
        }, [accessBundle?.dealership?.id])
    );

    const handleDelete = async (car: PipelineVehicle) => {
        if (car.source !== 'scan') return;
        await removeScannedCar(car.vin);
        setAllCars(prev => prev.filter(c => c.vin !== car.vin));
    };

    const filteredCars = allCars.filter((car) => {
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            const matches =
                car.vin.toLowerCase().includes(q) ||
                car.make.toLowerCase().includes(q) ||
                car.model.toLowerCase().includes(q) ||
                String(car.year).includes(q);
            if (!matches) return false;
        }
        switch (activeFilter) {
            case 'All': return true;
            case 'Aged': return getDaysOnLot(car) > 30;
            case 'Specials': return pinnedVins.includes(car.vin);
            case 'Pinned': return pinnedVins.includes(car.vin);
            case 'Price drop': {
                const s = car.marketStats;
                return !!s && s.listingPrice > 0 && s.medianPrice > 0 && (s.medianPrice - s.listingPrice) > 500;
            }
            case 'Fresh': { const d = getDaysOnLot(car); return d > 0 && d <= 7; }
        }
    });

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

                {/* Search */}
                <Text style={[styles.searchHeading, { color: theme.icon }]}>Search dealership inventory</Text>
                <View style={[styles.searchBar, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Search size={18} color={theme.icon} strokeWidth={2} />
                    <TextInput
                        style={[styles.searchInput, { color: theme.text }]}
                        placeholder="Search by make, model, VIN..."
                        placeholderTextColor={theme.icon}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        autoCapitalize="none"
                        autoCorrect={false}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <X size={16} color={theme.icon} strokeWidth={2} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Filter tabs */}
                <View style={styles.filtersContainer}>
                    {FILTERS.map(({ key, Icon }) => {
                        const active = key === activeFilter;
                        return (
                            <TouchableOpacity
                                key={key}
                                activeOpacity={0.9}
                                onPress={() => setActiveFilter(key)}
                                style={[
                                    styles.filterTab,
                                    active
                                        ? { backgroundColor: tabActiveBg }
                                        : { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 },
                                ]}
                            >
                                <Icon size={13} color={active ? tabActiveText : theme.icon} strokeWidth={2.2} />
                                <Text
                                    style={[styles.filterTabText, { color: active ? tabActiveText : theme.icon, fontWeight: active ? '600' : '500' }]}
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                >
                                    {key}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Vehicle list */}
                {filteredCars.length === 0 ? (
                    <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <Text style={[styles.emptyText, { color: theme.icon }]}>No vehicles match this filter.</Text>
                    </View>
                ) : (
                    <View style={styles.cardList}>
                        {filteredCars.map((car) => {
                            const showImage = car.imageUrl && !imageErrors[car.vin];
                            const daysInStock = getDaysOnLot(car);
                            const isAging = daysInStock > 30;

                            const urgentText = isDark ? '#FFC670' : '#92650A';
                            const freshText = isDark ? '#79E0A0' : '#1A7A36';

                            const scannedAgo = timeAgo(getVehicleTimestamp(car));

                            const card = (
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
                                                    {getDisplayMileage(car)}
                                                </Text>
                                            </View>
                                            <View style={styles.metaRow}>
                                                <Text style={[styles.vehiclePrice, { color: theme.text }]}>
                                                    {getDisplayPrice(car)}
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
                            );

                            if (car.source === 'inventory') {
                                return <View key={car.vin}>{card}</View>;
                            }

                            return (
                                <ReanimatedSwipeable
                                    key={car.vin}
                                    renderRightActions={() => (
                                        <TouchableOpacity style={styles.deleteAction} onPress={() => handleDelete(car)} activeOpacity={0.85}>
                                            <Trash2 size={20} color="#FFFFFF" />
                                        </TouchableOpacity>
                                    )}
                                    overshootRight={false}
                                    friction={2}
                                >
                                    {card}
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
        paddingBottom: 118,
    },
    searchHeading: {
        fontSize: 13,
        lineHeight: 18,
        fontWeight: '600',
        marginBottom: 8,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderRadius: 12,
        borderWidth: 1,
        paddingHorizontal: 14,
        height: 46,
        marginBottom: 16,
    },
    searchInput: {
        flex: 1,
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '400',
    },
    filtersContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 20,
        gap: 10,
    },
    filterTab: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 5,
        borderRadius: 14,
        paddingHorizontal: 6,
        paddingVertical: 10,
        width: TAB_WIDTH,
    },
    filterTabText: {
        fontSize: 13,
        lineHeight: 18,
    },
    emptyCard: {
        borderRadius: 14,
        borderWidth: 1,
        padding: 24,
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
