import { Alert, View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Pressable } from 'react-native';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { Stack, useRouter, useFocusEffect } from 'expo-router';
import { useState, useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getScannedCars, clearScannedCars, removeScannedCar } from '@/services/scannedCarsStorage';
import { CarDetails } from '@/services/vinService';
import { Trash2 } from 'lucide-react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

function CarIcon({ color }: { color: string }) {
    return (
        <Svg width={42} height={26} viewBox="0 0 42 26" fill="none">
            <Path
                d="M4 16 L4 13 C4 11.9 4.9 11 6 11 L10 11 L13 7 C13.6 6 14.8 5.5 16 5.5 L26 5.5 C27.2 5.5 28.4 6 29 7 L32 11 L36 11 C37.1 11 38 11.9 38 13 L38 16 C38 17.1 37.1 18 36 18 L34.5 18 C34.1 19.8 32.4 21 30.5 21 C28.6 21 26.9 19.8 26.5 18 L15.5 18 C15.1 19.8 13.4 21 11.5 21 C9.6 21 7.9 19.8 7.5 18 L6 18 C4.9 18 4 17.1 4 16 Z"
                stroke={color}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Circle cx={11.5} cy={20} r={2.5} stroke={color} strokeWidth={1.5} />
            <Circle cx={30.5} cy={20} r={2.5} stroke={color} strokeWidth={1.5} />
        </Svg>
    );
}

function ResultsEmptyIcon({ color }: { color: string }) {
    return (
        <Svg width={30} height={30} viewBox="0 0 30 30" fill="none">
            <Path d="M6 8H20" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M6 13H20" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
            <Path d="M6 18H15" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

const asDisplayValue = (value?: string | number | null): string | null => {
    if (value === undefined || value === null) return null;
    if (typeof value === 'number') return value > 0 ? String(value) : null;

    const normalized = value.trim();
    if (!normalized || normalized === 'N/A' || normalized === 'Unavailable') {
        return null;
    }

    return normalized;
};

export default function ResultsScreen() {
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const isDark = actualTheme === 'dark';
    const accentSurface = isDark ? '#2A2D31' : '#E9E9F2';
    const mutedSurface = isDark ? '#151718' : '#F2F2F7';
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [scannedCars, setScannedCars] = useState<CarDetails[]>([]);
    const [imageErrors, setImageErrors] = useState<{ [key: string]: boolean }>({});

    const loadScannedCars = useCallback(async () => {
        const cars = await getScannedCars();
        setScannedCars(cars.slice(0, 10));
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadScannedCars();
        }, [loadScannedCars])
    );

    const handleClearHistory = () => {
        Alert.alert(
            'Clear saved results?',
            'This removes the recent VIN results stored on this device.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: async () => {
                        await clearScannedCars();
                        setScannedCars([]);
                    },
                },
            ],
        );
    };

    const handleDeleteCar = async (vin: string) => {
        await removeScannedCar(vin);
        setScannedCars(prev => prev.filter(c => c.vin !== vin));
    };

    const handleImageError = (vin: string) => {
        setImageErrors(prev => ({ ...prev, [vin]: true }));
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <Stack.Screen options={{ headerShown: false }} />
            {/* Custom header — safe area top + 44pt content row, matching native nav bar exactly */}
            <View style={{ backgroundColor: theme.card, paddingTop: insets.top }}>
                <View style={[styles.headerContent, { borderBottomColor: theme.border, backgroundColor: theme.card }]}>
                    <Text style={[styles.headerTitle, { color: theme.text }]}>Results</Text>
                    {scannedCars.length > 0 && (
                        <Pressable style={styles.clearButton} onPress={handleClearHistory} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <Trash2 size={16} color={theme.icon} />
                            <Text style={[styles.clearButtonText, { color: theme.icon }]}>Clear</Text>
                        </Pressable>
                    )}
                </View>
            </View>
            {scannedCars.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <View style={[styles.emptyIconWrap, { backgroundColor: accentSurface }]}>
                            <ResultsEmptyIcon color={theme.text} />
                        </View>
                        <Text style={[styles.emptyTitle, { color: theme.text }]}>No Results Yet</Text>
                        <Text style={[styles.emptySubtitle, { color: theme.icon }]}>
                            Scan a VIN to pull vehicle details and saved results will appear here.
                        </Text>
                    </View>
                    <TouchableOpacity
                        style={[styles.scanButton, { backgroundColor: theme.tint }]}
                        onPress={() => router.push('/(tabs)/scan-action')}
                        activeOpacity={0.92}
                    >
                        <Text style={styles.scanButtonText}>Go to Scan VIN</Text>
                    </TouchableOpacity>
                </View>
            ) : (
            <ScrollView contentContainerStyle={styles.content}>
                {scannedCars.map((car, index) => {
                    const displayTrim = asDisplayValue(car.trim);
                    const displayPrice = asDisplayValue(car.marketPrice);
                    const specValues = [car.engine, car.drivetrain, car.mpg]
                        .map((value) => asDisplayValue(value))
                        .filter((value): value is string => typeof value === 'string' && value.length > 3);

                    return (
                        <ReanimatedSwipeable
                            key={`${car.vin}-${index}`}
                            renderRightActions={() => (
                                <TouchableOpacity
                                    style={styles.deleteAction}
                                    onPress={() => handleDeleteCar(car.vin)}
                                    activeOpacity={0.85}
                                >
                                    <Trash2 size={20} color="#FFFFFF" />
                                </TouchableOpacity>
                            )}
                            overshootRight={false}
                            friction={2}
                        >
                            <TouchableOpacity
                                style={[styles.carCard, { backgroundColor: theme.card, borderColor: theme.border }]}
                                onPress={() => router.push(`/details/${car.vin}`)}
                                activeOpacity={0.92}
                            >
                                <View style={styles.cardContent}>
                                    {imageErrors[car.vin] || !car.imageUrl ? (
                                        <View style={[styles.carImage, styles.placeholder, { backgroundColor: mutedSurface }]}>
                                            <CarIcon color={theme.icon} />
                                        </View>
                                    ) : (
                                        <Image
                                            source={{ uri: car.imageUrl }}
                                            style={styles.carImage}
                                            resizeMode="cover"
                                            onError={() => handleImageError(car.vin)}
                                        />
                                    )}
                                    <View style={styles.carInfo}>
                                        <Text style={[styles.carName, { color: theme.text }]} numberOfLines={1} ellipsizeMode="tail">
                                            {car.year > 0 ? `${car.year} ` : ''}{car.make} {car.model}{displayTrim ? ` ${displayTrim}` : ''}
                                        </Text>
                                        <Text style={[styles.carVin, { color: theme.icon }]} numberOfLines={1}>
                                            VIN {car.vin.slice(-7)}
                                        </Text>
                                        <Text style={[styles.carMileage, { color: theme.text }]} numberOfLines={1}>
                                            {asDisplayValue(car.mileage) ?? '—'}
                                        </Text>
                                        {displayPrice ? (
                                            <Text style={[styles.carPrice, { color: theme.text }]}>{displayPrice}</Text>
                                        ) : (
                                            <Text style={[styles.carSecondaryMeta, { color: theme.icon }]}>No pricing data</Text>
                                        )}
                                    </View>
                                </View>
                                {specValues.length > 0 && (
                                    <View style={[styles.cardFooter, { borderTopColor: theme.border }]}>
                                        <View style={styles.specs}>
                                            {specValues.map((value) => (
                                                <View key={`${car.vin}-${value}`} style={[styles.specPill, { backgroundColor: mutedSurface }]}>
                                                    <Text style={[styles.specText, { color: theme.text }]}>{value}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                )}
                            </TouchableOpacity>
                        </ReanimatedSwipeable>
                    );
                })}
                <View style={{ height: 20 }} />
            </ScrollView>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    headerContent: {
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
    },
    clearButton: {
        position: 'absolute',
        right: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    clearButtonText: {
        fontSize: 13,
        lineHeight: 16,
        fontWeight: '600',
    },
    content: {
        padding: 20,
        paddingTop: 14,
        paddingBottom: 116,
    },
    emptyContainer: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 116,
    },
    emptyCard: {
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 20,
        paddingVertical: 26,
        alignItems: 'center',
    },
    emptyIconWrap: {
        width: 112,
        height: 112,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 22,
    },
    emptyTitle: {
        fontSize: 16,
        lineHeight: 22,
        fontWeight: '700',
        marginBottom: 8,
        textAlign: 'center',
    },
    emptySubtitle: {
        fontSize: 14,
        textAlign: 'center',
        lineHeight: 21,
        fontWeight: '400',
    },
    scanButton: {
        width: '100%',
        borderRadius: 14,
        paddingVertical: 18,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 18,
    },
    scanButtonText: {
        color: '#FFFFFF',
        fontSize: 16,
        lineHeight: 20,
        fontWeight: '600',
    },
    carCard: {
        borderRadius: 16,
        borderWidth: 1,
        padding: 18,
        marginBottom: 16,
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 14,
        marginBottom: 14,
    },
    carImage: {
        width: 88,
        height: 88,
        borderRadius: 10,
    },
    placeholder: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    placeholderText: {
        fontSize: 12,
        lineHeight: 14,
        fontWeight: '500',
    },
    carInfo: {
        flex: 1,
        justifyContent: 'space-between',
        alignSelf: 'stretch',
    },
    carName: {
        fontSize: 19,
        lineHeight: 24,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    carMetaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
    },
    carTrim: {
        flex: 1,
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '500',
    },
    carVin: {
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '400',
        flexShrink: 0,
    },
    carPriceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    carPrice: {
        fontSize: 20,
        lineHeight: 26,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    carMileage: {
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '600',
        textAlign: 'right',
    },
    carSecondaryMeta: {
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '400',
    },
    cardFooter: {
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingTop: 12,
    },
    specs: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    specPill: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 7,
    },
    specText: {
        fontSize: 15,
        lineHeight: 19,
        fontWeight: '500',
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
