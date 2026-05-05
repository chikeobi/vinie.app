import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { View, Text, StyleSheet, ScrollView, Image, ActivityIndicator, TouchableOpacity, Pressable, Modal, FlatList, Dimensions, StatusBar } from 'react-native';
import { useEffect, useState, useRef, useCallback } from 'react';
import { getCarDetails, getMarketStatsForVin, CarDetails, hasDecodedVehicleIdentity, hasMeaningfulCarDetails } from '@/services/vinService';
import { getInventoryVehicleByVin, getSalesContent } from '@vinie/api';
import type { InventoryVehicle, SalesContent } from '@vinie/types';
import { requireDb, requireFunctions } from '@/services/firebaseConfig';
import { useAuth } from '@/context/AuthContext';
import { Colors } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/context/ThemeContext';
import { CheckCircle, ChevronLeft, ChevronDown, Pin } from 'lucide-react-native';
import { getMockResultById } from '@/mocks/mockResults';
import { getScannedCarByVin, upsertCarDetails, isVinPinned, togglePinnedVin, getSalesContentByVin, saveSalesContentByVin } from '@/services/scannedCarsStorage';

function inventoryToCarDetails(v: InventoryVehicle): CarDetails {
    return {
        featureDataVersion: 0,
        vin: v.vin,
        year: v.year,
        make: v.make,
        model: v.model,
        trim: v.trim ?? '',
        mileage: v.mileage > 0 ? String(v.mileage) : undefined,
        engine: v.engine ?? 'N/A',
        horsepower: v.horsepower ?? 'N/A',
        torque: v.torque ?? 'N/A',
        transmission: v.transmission ?? 'N/A',
        drivetrain: v.drivetrain ?? 'N/A',
        wheelSize: v.wheelSize ?? 'N/A',
        extColor: v.extColor ?? 'N/A',
        intColor: v.intColor ?? 'N/A',
        warranty: v.warranty ?? 'N/A',
        engineType: '',
        tankSize: '',
        fuelGrade: '',
        mpg: v.mpg ?? 'N/A',
        marketPrice: v.price > 0 ? '$' + v.price.toLocaleString() : 'N/A',
        daysInStock: v.daysOnLot ?? 0,
        similarInStock: 0,
        similarInArea: 0,
        imageUrl: v.imageUrl ?? '',
        features: v.features ?? [],
        featureCategories: v.featureCategories,
        similarCars: v.similarCars,
        marketStats: v.marketStats,
    };
}

function getSalesAngle(
    listingPrice: number,
    medianPrice: number,
    activeCount: number,
    daysInStock: number,
    hasListing: boolean,
): string {
    if (!hasListing || listingPrice <= 0) {
        if (activeCount > 0 && activeCount < 15) return `Only ${activeCount} similar vehicles on the market — scarcity is your leverage.`;
        return 'Compare this vehicle to market median before quoting price.';
    }
    const diff = Math.round(medianPrice - listingPrice);
    const below = diff > 0;
    const scarce = activeCount > 0 && activeCount < 20;
    const fresh = daysInStock > 0 && daysInStock < 14;
    const stale = daysInStock > 45;
    if (below && scarce) return `Priced $${diff.toLocaleString()} below market with only ${activeCount} similar vehicles available — open with the price.`;
    if (below && fresh) return `$${diff.toLocaleString()} under market median and just ${daysInStock} days in stock — strong opening value story.`;
    if (below && stale) return `Priced $${diff.toLocaleString()} below median — use the price gap to re-engage hesitant buyers.`;
    if (below) return `Priced $${diff.toLocaleString()} below the market median — lead with that number.`;
    if (!below && scarce) return `Above median but only ${activeCount} similar vehicles available — lean on scarcity over price.`;
    if (!below && stale) return `$${Math.abs(diff).toLocaleString()} above median with ${daysInStock} days in stock — a price adjustment may help close.`;
    if (!below) return `Priced $${Math.abs(diff).toLocaleString()} above median — anchor on condition, features, and availability.`;
    return `Priced in line with the $${medianPrice.toLocaleString()} market median.`;
}

function getCompellingFeatures(car: CarDetails): string[] {
    const rawFeatures = Array.isArray(car.features) ? car.features : [];
    const seen = new Set<string>();
    const candidates: { label: string; score: number }[] = [];

    const lowValuePatterns = [
        /^exterior:/i,
        /^interior:/i,
        /^premium unleaded$/i,
        /^regular unleaded$/i,
        /^gasoline$/i,
        /^hybrid$/i,
        /^electric$/i,
        /^diesel$/i,
        /^suv$/i,
        /^sedan$/i,
        /^coupe$/i,
        /^wagon$/i,
        /^pickup$/i,
        /^van$/i,
        /gallon tank/i,
    ];

    const scoreFeature = (feature: string): number => {
        const value = feature.toLowerCase();
        if (lowValuePatterns.some((pattern) => pattern.test(value))) return -1;

        if (/apple carplay|android auto|wireless charging|heads?-?up|blind spot|surround view|360|adaptive cruise|lane keep|lane departure|collision|parking assist|park assist|heated seats|ventilated seats|cooled seats|massage seats|memory seats|premium audio|bose|burmester|harman|bang & olufsen|panoramic|sunroof|moonroof|third row|captain'?s chairs|air suspension|tow package|towing package/i.test(feature)) {
            return 100;
        }
        if (/navigation|nav|leather|nappa|awd|4wd|4x4|remote start|keyless|power liftgate|hands-free liftgate|backup camera|camera|parking sensors|blind-spot/i.test(feature)) {
            return 80;
        }
        if (/wheels|turbo|supercharged|performance|sport|premium package|technology package|driver assistance/i.test(feature)) {
            return 55;
        }
        return 20;
    };

    const addCandidate = (label?: string, baseScore = 0) => {
        if (!label) return;
        const normalized = label.trim();
        if (!normalized) return;
        const key = normalized.toLowerCase();
        if (seen.has(key)) return;
        const score = baseScore || scoreFeature(normalized);
        if (score < 0) return;
        seen.add(key);
        candidates.push({ label: normalized, score });
    };

    rawFeatures.forEach((feature) => addCandidate(feature));

    if (car.drivetrain && car.drivetrain !== 'N/A' && /awd|4wd|4x4/i.test(car.drivetrain)) {
        addCandidate(car.drivetrain, 82);
    }
    if (car.wheelSize && car.wheelSize !== 'N/A') {
        addCandidate(`${car.wheelSize} Wheels`, 48);
    }
    if (car.engine && car.engine !== 'N/A' && /turbo|hybrid|electric|v8|v6|v12|performance/i.test(car.engine)) {
        addCandidate(car.engine, 52);
    }

    return candidates
        .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label))
        .slice(0, 6)
        .map((item) => item.label);
}

function deriveHighlights(car: CarDetails): string[] {
    const items: string[] = [];
    const seen = new Set<string>();
    const add = (s: string) => {
        const key = s.toLowerCase().trim();
        if (key && !seen.has(key)) { seen.add(key); items.push(s); }
    };

    if (car.mpg && car.mpg !== 'N/A') add(`${car.mpg} fuel economy`);

    if (car.horsepower && car.horsepower !== 'N/A') {
        add(car.engine && car.engine !== 'N/A'
            ? `${car.engine} — ${car.horsepower}`
            : `${car.horsepower} of power`);
    } else if (car.engine && car.engine !== 'N/A') {
        add(car.engine);
    }

    if (car.drivetrain && car.drivetrain !== 'N/A' && /awd|4wd|4x4/i.test(car.drivetrain)) {
        add(`${car.drivetrain} — all-weather capable`);
    }

    if (car.warranty && car.warranty !== 'N/A') add(`Warranty: ${car.warranty}`);

    for (const f of getCompellingFeatures(car)) {
        if (items.length >= 6) break;
        add(f);
    }

    return items;
}

function deriveWarrantyItems(car: CarDetails): string[] {
    const items: string[] = [];

    if (car.warranty && car.warranty !== 'N/A') items.push(car.warranty);

    if (car.year > 0) {
        const age = new Date().getFullYear() - car.year;
        if (age <= 1) {
            items.push('Likely in full factory warranty coverage window');
        } else if (age <= 4) {
            items.push(`${car.year} model — verify remaining factory coverage with dealer`);
        } else {
            items.push('Factory warranty period has likely ended');
        }
        items.push('Ask about CPO certification or extended warranty options');
    }

    if (items.length === 0) items.push('Contact dealer for current warranty status');

    return items;
}

function deriveVehicleHistory(car: CarDetails): Array<{ label: string; value: string }> {
    const history = car.featureCategories?.vehicleHistory;
    if (history && history.length > 0) return history;

    const items: Array<{ label: string; value: string }> = [];
    if (car.extColor && car.extColor !== 'N/A') items.push({ label: 'Exterior', value: car.extColor });
    if (car.intColor && car.intColor !== 'N/A') items.push({ label: 'Interior', value: car.intColor });
    if (car.daysInStock > 0) items.push({ label: 'Days on Lot', value: `${car.daysInStock} days` });
    if (car.similarInArea > 0) items.push({ label: 'Similar Nearby', value: `${car.similarInArea} vehicles` });
    if (items.length === 0) items.push({ label: 'History', value: 'Run a Carfax report for full vehicle history' });

    return items;
}

function deriveSimilarCars(car: CarDetails): Array<{ vehicle: string; detail: string; price: string }> {
    if (car.similarCars && car.similarCars.length > 0) {
        return car.similarCars.map(c => ({ vehicle: c.title, detail: c.location, price: c.price }));
    }

    if (car.marketStats && car.marketStats.activeCount > 0) {
        const fmt = (n: number) => `$${Math.round(n).toLocaleString()}`;
        return [{
            vehicle: `${car.year} ${car.make} ${car.model}`,
            detail: `${car.marketStats.activeCount} active listings nearby`,
            price: `${fmt(car.marketStats.medianPrice)} median`,
        }];
    }

    return [{ vehicle: `${car.make} ${car.model} comparables`, detail: 'Open Market Insight for data', price: '—' }];
}

export default function DetailsScreen() {
    const { vin, mockId } = useLocalSearchParams<{ vin?: string; mockId?: string }>();
    const { accessBundle } = useAuth();
    const [car, setCar] = useState<CarDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [imageError, setImageError] = useState(false);
    const [salesContent, setSalesContent] = useState<SalesContent | null>(null);
    const [salesLoading, setSalesLoading] = useState(false);
    const [pinned, setPinned] = useState(false);
    const [coachMode, setCoachMode] = useState(false);
    const [marketInsightLoading, setMarketInsightLoading] = useState(false);
    const [marketInsightFailed, setMarketInsightFailed] = useState(false);
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const isDark = actualTheme === 'dark';
    const mutedSurface = isDark ? '#151718' : '#F2F2F7';
    const successColor = '#34C759';
    const warningColor = '#FF9500';
    const mockResult = getMockResultById(mockId);

    useEffect(() => {
        setImageError(false);
        setSalesContent(null);
        setMarketInsightLoading(false);
        setMarketInsightFailed(false);

        if (mockResult) {
            setCar(mockResult.car);
            setLoading(false);
            return;
        }

        const normalized = vin?.trim().toUpperCase();
        if (!normalized) {
            setCar(null);
            setLoading(false);
            return;
        }

        (async () => {
            try {
                const dealershipId = accessBundle?.dealership?.id;

                // 1. Dealership inventory (own lot — no MarketCheck cost)
                const inventoryVehicle = dealershipId
                    ? await getInventoryVehicleByVin(requireDb(), dealershipId, normalized).catch(() => null)
                    : null;
                if (inventoryVehicle && Array.isArray(inventoryVehicle.features)) {
                    setCar(inventoryToCarDetails(inventoryVehicle));
                    const isPinned = await isVinPinned(normalized);
                    setPinned(isPinned);
                    return;
                }

                // 2. Local device cache (previously scanned vehicles)
                const cached = await getScannedCarByVin(normalized);
                if (cached && hasDecodedVehicleIdentity(cached)) {
                    setCar(cached);
                    const isPinned = await isVinPinned(normalized);
                    setPinned(isPinned);
                    return;
                }

                // 3. MarketCheck via Firebase (market intelligence for vehicles not on lot)
                const details = await getCarDetails(normalized);
                await upsertCarDetails(details);
                setCar(details);
                const isPinned = await isVinPinned(normalized);
                setPinned(isPinned);
            } catch {
                setCar(null);
            } finally {
                setLoading(false);
            }
        })();
    }, [mockResult, vin, accessBundle]);

    useEffect(() => {
        if (!car) return;
        // Mock results have static data — no AI needed
        if (mockResult) return;
        if (!hasMeaningfulCarDetails(car)) return;

        (async () => {
            // Check device cache first — never spend AI tokens twice for the same VIN
            const cached = await getSalesContentByVin(car.vin);
            if (cached) {
                setSalesContent(cached);
                return;
            }

            // Nothing cached — call AI once, then save the result
            setSalesLoading(true);
            try {
                const content = await getSalesContent(requireFunctions(), car.vin, {
                    id: car.vin,
                    vin: car.vin,
                    year: car.year,
                    make: car.make,
                    model: car.model,
                    trim: car.trim,
                    mileage: 0,
                    price: 0,
                    daysOnLot: car.daysInStock,
                    dealershipId: 'market',
                    engine: car.engine,
                    horsepower: car.horsepower,
                    torque: car.torque,
                    transmission: car.transmission,
                    drivetrain: car.drivetrain,
                    mpg: car.mpg,
                    extColor: car.extColor,
                    intColor: car.intColor,
                    warranty: car.warranty,
                    features: car.features,
                    marketStats: car.marketStats,
                });
                setSalesContent(content);
                await saveSalesContentByVin(car.vin, content);
            } catch {
                // fail silently — sections show placeholder text
            } finally {
                setSalesLoading(false);
            }
        })();
    }, [car, mockResult]);

    const loadMarketInsight = async () => {
        if (!car || mockResult || car.marketStats || marketInsightLoading) return;

        setMarketInsightLoading(true);
        setMarketInsightFailed(false);

        try {
            const marketStats = await getMarketStatsForVin(car.vin);
            if (!marketStats) {
                setMarketInsightFailed(true);
                return;
            }

            const updatedCar = { ...car, marketStats };
            setCar(updatedCar);
            await upsertCarDetails(updatedCar);
        } catch {
            setMarketInsightFailed(true);
        } finally {
            setMarketInsightLoading(false);
        }
    };

    if (loading) {
        return (
            <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
                <ActivityIndicator size="large" color={theme.tint} />
            </View>
        );
    }

    if (!car) {
        return (
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <Text style={[styles.errorText, { color: theme.error }]}>Could not load car details.</Text>
            </View>
        );
    }

    const performanceItems = mockResult?.performanceItems ?? [
        { label: 'Engine', value: car.engine },
        { label: 'Horsepower', value: car.horsepower },
        { label: 'Torque', value: car.torque },
        { label: 'MPG', value: car.mpg },
        { label: 'Drivetrain', value: car.drivetrain },
        { label: 'Transmission', value: car.transmission },
    ].filter(item => item.value && item.value !== 'N/A');

    const highlights = mockResult?.highlights ?? deriveHighlights(car);
    const warrantyLeft = mockResult?.warrantyLeft ?? deriveWarrantyItems(car);
    const vehicleHistory = mockResult?.vehicleHistory ?? deriveVehicleHistory(car);
    const similarCarsRows: Array<{ vehicle: string; detail: string; price: string }> = mockResult?.similarCars
        ? mockResult.similarCars.map(c => ({ vehicle: c.name, detail: c.miles, price: c.price }))
        : deriveSimilarCars(car);

    const handlePin = async () => {
        const normalized = vin?.trim().toUpperCase();
        if (!normalized) return;
        const newState = await togglePinnedVin(normalized);
        setPinned(newState);
    };

    const hasImage = !imageError && !!car.imageUrl;
    const compellingFeatures = getCompellingFeatures(car);

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <Stack.Screen options={{ headerShown: false }} />

            {/* Custom header */}
            <View style={[styles.customHeader, { backgroundColor: theme.background, paddingTop: insets.top, borderBottomColor: theme.border }]}>
                <Pressable onPress={() => router.back()} style={styles.headerBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <ChevronLeft size={24} color={theme.text} />
                </Pressable>
                <Text style={[styles.headerTitle, { color: theme.text }]}>Details</Text>
                {salesContent && !salesLoading ? (
                    <Pressable
                        onPress={() => setCoachMode(true)}
                        style={[styles.coachModeBtn, { backgroundColor: isDark ? '#A78BFA' : '#7C3AED' }]}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                        <Text style={styles.coachModeBtnText}>Coach</Text>
                    </Pressable>
                ) : (
                    <View style={styles.headerBtn} />
                )}
            </View>

            <View style={styles.mainContainer}>
                <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}>

                    {/* Car card */}
                    <View style={[styles.imageCard, { borderColor: theme.border, backgroundColor: theme.card }]}>
                        {hasImage ? (
                            <Image
                                source={{ uri: car.imageUrl }}
                                style={styles.mainImage}
                                resizeMode="cover"
                                onError={() => setImageError(true)}
                            />
                        ) : (
                            <View style={[styles.imageFallback, { backgroundColor: mutedSurface }]}>
                                <Text style={[styles.imageFallbackText, { color: theme.icon }]}>No Image</Text>
                            </View>
                        )}
                        <View style={styles.mainInfo}>
                            {/* Row 1: Year Make Model + Pin */}
                            <View style={styles.nameRow}>
                                <Text style={[styles.title, { color: theme.text }]} numberOfLines={1} ellipsizeMode="tail">
                                    {car.year} {car.make} {car.model}
                                </Text>
                                {!mockResult && (
                                    <Pressable onPress={handlePin} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                                        <Pin size={18} color={pinned ? theme.tint : theme.icon} fill={pinned ? theme.tint : 'transparent'} />
                                    </Pressable>
                                )}
                            </View>
                            {/* Row 2: Trim (left) + VIN (right) */}
                            <View style={styles.metaRow}>
                                {car.trim && car.trim !== 'N/A' ? (
                                    <Text style={[styles.trim, { color: theme.icon }]} numberOfLines={1} ellipsizeMode="tail">
                                        {car.trim}
                                    </Text>
                                ) : <View style={{ flex: 1 }} />}
                                <Text style={[styles.vinText, { color: theme.icon }]} numberOfLines={1}>
                                    VIN {car.vin.slice(-7)}
                                </Text>
                            </View>
                            {/* Row 3: Price (left) + Mileage (right) */}
                            <View style={styles.priceRow}>
                                <Text style={[styles.price, { color: theme.text }]} numberOfLines={1}>
                                    {car.marketPrice}
                                </Text>
                                <Text style={[styles.mileageText, { color: theme.text }]} numberOfLines={1}>
                                    {car.mileage ?? '—'}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* AI Coaching card — always visible, never hidden in accordion */}
                    <CoachingCard
                        car={car}
                        salesContent={salesContent}
                        salesLoading={salesLoading}
                        theme={theme}
                        isDark={isDark}
                        onStartCoachMode={() => setCoachMode(true)}
                    />

                    <AccordionSection title="💡 Highlights" theme={theme} defaultOpen>
                        {salesLoading ? (
                            <View style={styles.claudeLoading}>
                                <ActivityIndicator size="small" color={theme.tint} />
                                <Text style={[styles.claudeLoadingText, { color: theme.icon }]}>Enhancing…</Text>
                            </View>
                        ) : salesContent?.highlights_rewritten && salesContent.highlights_rewritten.length > 0 ? (
                            salesContent.highlights_rewritten.map((item, i) => (
                                <View key={i} style={styles.highlightRow}>
                                    <CheckCircle size={16} color={successColor} style={{ marginTop: 3 }} />
                                    <Text style={[styles.highlightText, { color: theme.text }]}>{item}</Text>
                                </View>
                            ))
                        ) : (
                            highlights.map((item) => (
                                <View key={item} style={styles.highlightRow}>
                                    <CheckCircle size={16} color={successColor} style={{ marginTop: 3 }} />
                                    <Text style={[styles.highlightText, { color: theme.text }]}>{item}</Text>
                                </View>
                            ))
                        )}
                    </AccordionSection>

                    <AccordionSection title="⚡ Performance" theme={theme} defaultOpen>
                        {performanceItems.map((item) => (
                            <InfoRow key={item.label} label={item.label} value={item.value} theme={theme} />
                        ))}
                    </AccordionSection>

                    <AccordionSection title="★  Features" theme={theme}>
                        {compellingFeatures.length ? (
                            <View style={styles.featureGrid}>
                                {compellingFeatures.map((item) => (
                                    <View key={item} style={[styles.featureCard, { borderColor: theme.border, backgroundColor: theme.background }]}>
                                        <CheckCircle size={16} color={theme.tint} />
                                        <Text style={[styles.featureCardText, { color: theme.text }]}>{item}</Text>
                                    </View>
                                ))}
                            </View>
                        ) : (
                            <Text style={[styles.claudeLoadingText, { color: theme.icon }]}>
                                No feature data available for this vehicle.
                            </Text>
                        )}
                    </AccordionSection>

                    <AccordionSection title="🎯 Deal Angle" theme={theme}>
                        {salesLoading ? (
                            <View style={styles.claudeLoading}>
                                <ActivityIndicator size="small" color={theme.tint} />
                                <Text style={[styles.claudeLoadingText, { color: theme.icon }]}>Coaching…</Text>
                            </View>
                        ) : salesContent?.market_angle ? (
                            <Text style={[styles.marketAngleText, { color: theme.text }]}>{salesContent.market_angle}</Text>
                        ) : (
                            <Text style={[styles.claudeLoadingText, { color: theme.icon }]}>
                                Sales coaching is unavailable right now.
                            </Text>
                        )}
                    </AccordionSection>

                    <AccordionSection title="⚠️ Likely Objections" theme={theme}>
                        {salesLoading ? (
                            <View style={styles.claudeLoading}>
                                <ActivityIndicator size="small" color={theme.tint} />
                                <Text style={[styles.claudeLoadingText, { color: theme.icon }]}>Analyzing…</Text>
                            </View>
                        ) : salesContent?.likely_objections?.length ? (
                            <>
                                {salesContent.likely_objections.map((item, i) => (
                                    <View key={i} style={styles.highlightRow}>
                                        <Text style={[styles.objectionBullet, { color: warningColor }]}>•</Text>
                                        <Text style={[styles.highlightText, { color: theme.text }]}>{item}</Text>
                                    </View>
                                ))}
                                <Text style={[styles.supportingNote, { color: theme.icon }]}>
                                    Use the Scripts tab for the full objection-response language.
                                </Text>
                            </>
                        ) : (
                            <Text style={[styles.claudeLoadingText, { color: theme.icon }]}>
                                No likely objections available for this vehicle.
                            </Text>
                        )}
                    </AccordionSection>

                    <AccordionSection title="🛡  Warranty Left" theme={theme}>
                        {warrantyLeft.map((item) => (
                            <InfoRow key={item} label={item} value="" theme={theme} />
                        ))}
                    </AccordionSection>

                    <AccordionSection title="📋 Vehicle History" theme={theme}>
                    <View style={styles.historyGrid}>
                        {vehicleHistory.map((item) => (
                                <View key={item.label} style={[styles.historyItem, { borderColor: theme.border, backgroundColor: mutedSurface }]}>
                                    <Text style={[styles.historyLabel, { color: theme.icon }]}>{item.label}</Text>
                                    <Text style={[styles.historyValue, { color: theme.text }]}>{item.value}</Text>
                                </View>
                            ))}
                        </View>
                    </AccordionSection>

                    <AccordionSection title="📊 Market Insight" theme={theme} onOpenChange={(open) => {
                        if (open) {
                            void loadMarketInsight();
                        }
                    }}>
                        {car.marketStats ? (
                            <MarketInsightContent car={car} theme={theme} />
                        ) : marketInsightLoading ? (
                            <View style={styles.claudeLoading}>
                                <ActivityIndicator size="small" color={theme.tint} />
                                <Text style={[styles.claudeLoadingText, { color: theme.icon }]}>Refreshing market stats…</Text>
                            </View>
                        ) : marketInsightFailed ? (
                            <Text style={[styles.claudeLoadingText, { color: theme.icon }]}>
                                Market stats are unavailable right now.
                            </Text>
                        ) : (
                            <InfoRow label="Days in stock" value={car.daysInStock > 0 ? `${car.daysInStock}` : '—'} theme={theme} />
                        )}
                    </AccordionSection>

                    <AccordionSection title="🔍 Similar Vehicles Nearby" theme={theme}>
                        <View style={[styles.table, { borderColor: theme.border }]}>
                            <View style={[styles.tableHeader, { backgroundColor: theme.background }]}>
                                <Text style={[styles.tableHeaderText, { color: theme.icon }]}>Vehicle</Text>
                                <Text style={[styles.tableHeaderText, { color: theme.icon }]}>Details</Text>
                                <Text style={[styles.tableHeaderText, { color: theme.icon }]}>Price</Text>
                            </View>
                            {similarCarsRows.map((row, i) => (
                                <View key={`${row.vehicle}-${i}`} style={[styles.tableRow, { borderColor: theme.border }]}>
                                    <Text style={[styles.tableCell, { color: theme.text }]}>{row.vehicle}</Text>
                                    <Text style={[styles.tableCell, { color: theme.icon }]}>{row.detail}</Text>
                                    <Text style={[styles.tableCell, { color: theme.text }]}>{row.price}</Text>
                                </View>
                            ))}
                        </View>
                        <Text style={[styles.compareHint, { color: theme.icon }]}>Comparable listings shown for quick reference.</Text>
                    </AccordionSection>

                </ScrollView>
            </View>
            <CoachModeModal
                visible={coachMode}
                onClose={() => setCoachMode(false)}
                car={car}
                salesContent={salesContent}
            />
        </View>
    );
}

function AccordionSection({
    title,
    children,
    theme,
    defaultOpen = false,
    onOpenChange,
}: {
    title: string;
    children: React.ReactNode;
    theme: any;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
}) {
    const [open, setOpen] = useState(defaultOpen);

    const handleToggle = () => {
        const nextOpen = !open;
        setOpen(nextOpen);
        onOpenChange?.(nextOpen);
    };

    return (
        <View style={[styles.accordionCard, { borderColor: theme.border, backgroundColor: theme.card }]}>
            <TouchableOpacity
                style={styles.accordionHeader}
                onPress={handleToggle}
                activeOpacity={0.75}
            >
                <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
                <ChevronDown
                    size={18}
                    color={theme.text}
                    style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}
                />
            </TouchableOpacity>
            {open && (
                <View style={[styles.accordionContent, { borderTopColor: theme.border }]}>
                    {children}
                </View>
            )}
        </View>
    );
}

function InfoRow({ label, value, theme }: { label: string, value: string, theme: any }) {
    return (
        <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
            <Text style={[styles.infoLabel, { color: theme.text }]}>{label}</Text>
            {value ? <Text style={[styles.infoValue, { color: theme.icon }]}>{value}</Text> : null}
        </View>
    );
}

function StatCell({ label, value, sub, subColor, theme }: { label: string; value: string; sub?: string; subColor?: string; theme: any }) {
    return (
        <View style={[miStyles.statCell, { backgroundColor: theme.background, borderColor: theme.border }]}>
            <Text style={[miStyles.statLabel, { color: theme.icon }]}>{label}</Text>
            <Text style={[miStyles.statValue, { color: theme.text }]}>{value}</Text>
            {sub ? <Text style={[miStyles.statSub, { color: subColor ?? theme.icon }]}>{sub}</Text> : null}
        </View>
    );
}

function MarketInsightContent({ car, theme }: { car: import('@/services/vinService').CarDetails; theme: any }) {
    const [barWidth, setBarWidth] = useState(0);
    const stats = car.marketStats!;
    const isDark = theme.background === Colors.dark.background;
    const successColor = '#34C759';
    const warningColor = '#FF9500';

    const hasListing = stats.listingPrice > 0;
    const displayPrice = hasListing ? stats.listingPrice : stats.medianPrice;
    const range = stats.maxPrice - stats.minPrice;
    const carPos = range > 0 ? Math.min(0.96, Math.max(0.04, (displayPrice - stats.minPrice) / range)) : 0.5;
    const medianPos = range > 0 ? Math.min(0.96, Math.max(0.04, (stats.medianPrice - stats.minPrice) / range)) : 0.5;
    const diff = Math.round(stats.medianPrice - displayPrice);
    const priceBelow = diff > 0;
    const accentColor = priceBelow ? successColor : warningColor;
    const salesAngle = getSalesAngle(stats.listingPrice, stats.medianPrice, stats.activeCount, car.daysInStock, hasListing);
    const fmt = (n: number) => n > 0 ? `$${Math.round(n).toLocaleString()}` : '—';
    const calloutBackground = priceBelow
        ? (isDark ? 'rgba(52,199,89,0.14)' : 'rgba(52,199,89,0.08)')
        : (isDark ? 'rgba(255,149,0,0.14)' : 'rgba(255,149,0,0.08)');

    return (
        <View style={miStyles.container}>
            {/* Sales angle callout */}
            <View style={[miStyles.angleBox, {
                backgroundColor: calloutBackground,
                borderLeftColor: accentColor,
            }]}>
                <Text style={[miStyles.angleText, { color: theme.text }]}>{salesAngle}</Text>
            </View>

            {/* Price position bar */}
            <View style={miStyles.barSection}>
                <Text style={[miStyles.barSectionLabel, { color: theme.icon }]}>Price vs. Market Range</Text>
                <View
                    style={[miStyles.barTrack, { backgroundColor: theme.border }]}
                    onLayout={e => setBarWidth(e.nativeEvent.layout.width)}
                >
                    {barWidth > 0 && (
                        <>
                            <View style={[miStyles.medianLine, { left: barWidth * medianPos - 1 }]} />
                            <View style={[miStyles.carDot, {
                                left: barWidth * carPos - 8,
                                backgroundColor: accentColor,
                                borderColor: theme.card,
                            }]} />
                        </>
                    )}
                </View>
                <View style={miStyles.barFooter}>
                    <Text style={[miStyles.barEndLabel, { color: theme.icon }]}>{fmt(stats.minPrice)}</Text>
                    <Text style={[miStyles.barMidLabel, { color: theme.icon }]}>median {fmt(stats.medianPrice)}</Text>
                    <Text style={[miStyles.barEndLabel, { color: theme.icon }]}>{fmt(stats.maxPrice)}</Text>
                </View>
                {hasListing && diff !== 0 && (
                    <Text style={[miStyles.priceGap, { color: accentColor }]}>
                        {priceBelow ? `↓ $${diff.toLocaleString()} below median` : `↑ $${Math.abs(diff).toLocaleString()} above median`}
                    </Text>
                )}
            </View>

            {/* Stats grid */}
            <View style={miStyles.grid}>
                <StatCell
                    label="This Vehicle"
                    value={hasListing ? fmt(stats.listingPrice) : '—'}
                    sub={hasListing ? undefined : 'No active listing'}
                    theme={theme}
                />
                <StatCell
                    label="Active Listings"
                    value={stats.activeCount > 0 ? String(stats.activeCount) : '—'}
                    sub={stats.activeCount > 0 ? (stats.activeCount < 20 ? 'Limited supply' : stats.activeCount > 60 ? 'High supply' : 'Moderate supply') : undefined}
                    subColor={stats.activeCount > 0 && stats.activeCount < 20 ? successColor : theme.icon}
                    theme={theme}
                />
                <StatCell
                    label="Avg Mileage"
                    value={stats.avgMiles > 0 ? `${Math.round(stats.avgMiles / 1000)}k mi` : '—'}
                    sub={car.mileage ? `This car: ${car.mileage}` : undefined}
                    theme={theme}
                />
                <StatCell
                    label="Days in Stock"
                    value={car.daysInStock > 0 ? String(car.daysInStock) : '—'}
                    sub={car.daysInStock > 0 ? (car.daysInStock < 14 ? 'Fresh inventory' : car.daysInStock > 45 ? 'Been a while' : 'Normal pace') : undefined}
                    subColor={car.daysInStock > 0 && car.daysInStock < 14 ? successColor : car.daysInStock > 45 ? warningColor : theme.icon}
                    theme={theme}
                />
            </View>
        </View>
    );
}

function CoachingCard({
    car,
    salesContent,
    salesLoading,
    theme,
    isDark,
    onStartCoachMode,
}: {
    car: CarDetails;
    salesContent: SalesContent | null;
    salesLoading: boolean;
    theme: any;
    isDark: boolean;
    onStartCoachMode?: () => void;
}) {
    const accentColor = isDark ? '#A78BFA' : '#7C3AED';
    const bgColor = isDark ? 'rgba(167,139,250,0.10)' : 'rgba(124,58,237,0.06)';

    if (salesLoading) {
        return (
            <View style={[coachStyles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={[coachStyles.stripe, { backgroundColor: accentColor }]} />
                <View style={coachStyles.body}>
                    <Text style={[coachStyles.label, { color: accentColor }]}>AI COACHING</Text>
                    <View style={coachStyles.loadingRow}>
                        <ActivityIndicator size="small" color={accentColor} />
                        <Text style={[coachStyles.loadingText, { color: theme.icon }]}>Analyzing this vehicle…</Text>
                    </View>
                </View>
            </View>
        );
    }

    const angle = salesContent?.market_angle;
    if (!angle && !car.marketStats) return null;

    const computedAngle = car.marketStats
        ? getSalesAngle(
              car.marketStats.listingPrice,
              car.marketStats.medianPrice,
              car.marketStats.activeCount,
              car.daysInStock,
              car.marketStats.listingPrice > 0,
          )
        : null;

    const displayAngle = angle || computedAngle;
    if (!displayAngle) return null;

    const hasFullDeck = salesContent && (salesContent.highlights_rewritten?.length > 0 || salesContent.likely_objections?.length > 0);

    return (
        <View style={[coachStyles.card, { backgroundColor: bgColor, borderColor: `${accentColor}40` }]}>
            <View style={[coachStyles.stripe, { backgroundColor: accentColor }]} />
            <View style={coachStyles.body}>
                <Text style={[coachStyles.label, { color: accentColor }]}>AI COACHING</Text>
                <Text style={[coachStyles.angleText, { color: theme.text }]}>{displayAngle}</Text>
                {hasFullDeck && onStartCoachMode && (
                    <TouchableOpacity
                        style={[coachStyles.deckButton, { backgroundColor: accentColor }]}
                        onPress={onStartCoachMode}
                        activeOpacity={0.88}
                    >
                        <Text style={coachStyles.deckButtonText}>Start Coach Mode</Text>
                        <Text style={coachStyles.deckButtonArrow}>›</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );
}

const coachStyles = StyleSheet.create({
    card: {
        borderRadius: 14,
        borderWidth: 1,
        flexDirection: 'row',
        overflow: 'hidden',
    },
    stripe: {
        width: 4,
        borderRadius: 0,
    },
    body: {
        flex: 1,
        padding: 14,
        gap: 6,
    },
    label: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
    },
    angleText: {
        fontSize: 14,
        lineHeight: 21,
        fontWeight: '500',
    },
    loadingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    loadingText: {
        fontSize: 13,
        lineHeight: 19,
        fontWeight: '400',
    },
    deckButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderRadius: 10,
        paddingVertical: 11,
        paddingHorizontal: 16,
        marginTop: 6,
    },
    deckButtonText: {
        color: '#FFFFFF',
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 0.1,
    },
    deckButtonArrow: {
        color: '#FFFFFF',
        fontSize: 20,
        lineHeight: 22,
        fontWeight: '300',
    },
});

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    customHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 8,
        paddingBottom: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerBtn: {
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '700',
    },
    mainContainer: {
        flex: 1,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    content: {
        padding: 20,
        paddingTop: 14,
        gap: 14,
    },
    errorText: {
        textAlign: 'center',
        marginTop: 20,
    },
    // Car card
    imageCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        borderWidth: 1,
        borderRadius: 16,
        padding: 16,
    },
    mainImage: {
        width: 92,
        height: 92,
        borderRadius: 10,
        flexShrink: 0,
    },
    imageFallback: {
        width: 92,
        height: 92,
        borderRadius: 10,
        flexShrink: 0,
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageFallbackText: {
        fontSize: 11,
        fontWeight: '500',
    },
    mainInfo: {
        flex: 1,
        gap: 5,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    title: {
        flex: 1,
        fontSize: 18,
        lineHeight: 23,
        fontWeight: '700',
        letterSpacing: -0.2,
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 8,
    },
    trim: {
        flex: 1,
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '500',
    },
    vinText: {
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '400',
        flexShrink: 0,
    },
    priceRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    price: {
        fontSize: 20,
        lineHeight: 26,
        fontWeight: '800',
        letterSpacing: -0.3,
    },
    mileageText: {
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '600',
        textAlign: 'right',
    },
    // Accordion
    accordionCard: {
        borderWidth: 1,
        borderRadius: 16,
        overflow: 'hidden',
    },
    accordionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 18,
        paddingVertical: 16,
    },
    sectionTitle: {
        fontSize: 17,
        lineHeight: 22,
        fontWeight: '700',
        letterSpacing: 0,
    },
    accordionContent: {
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingHorizontal: 18,
        paddingVertical: 12,
        gap: 4,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    infoLabel: {
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '500',
    },
    infoValue: {
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '400',
    },
    highlightRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        paddingVertical: 6,
    },
    highlightText: {
        flex: 1,
        fontSize: 16,
        lineHeight: 22,
        fontWeight: '400',
    },
    featureGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        paddingVertical: 4,
    },
    featureCard: {
        width: '48%',
        minHeight: 72,
        borderWidth: 1,
        borderRadius: 14,
        paddingHorizontal: 12,
        paddingVertical: 12,
        gap: 8,
    },
    featureCardText: {
        fontSize: 14,
        lineHeight: 19,
        fontWeight: '600',
    },
    historyGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        paddingVertical: 4,
    },
    historyItem: {
        flexBasis: '48%',
        maxWidth: '48%',
        padding: 12,
        borderRadius: 10,
        borderWidth: StyleSheet.hairlineWidth,
    },
    historyLabel: {
        fontSize: 12,
        lineHeight: 16,
        fontWeight: '600',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
    },
    historyValue: {
        fontSize: 16,
        lineHeight: 21,
        fontWeight: '700',
        marginTop: 6,
    },
    table: {
        borderRadius: 10,
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
    },
    tableHeader: {
        flexDirection: 'row',
        paddingVertical: 10,
        paddingHorizontal: 12,
    },
    tableHeaderText: {
        flex: 1,
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '700',
    },
    tableRow: {
        flexDirection: 'row',
        paddingVertical: 12,
        paddingHorizontal: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    tableCell: {
        flex: 1,
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '500',
    },
    compareHint: {
        fontSize: 13,
        lineHeight: 18,
        marginTop: 8,
    },
    claudeLoading: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 10,
    },
    claudeLoadingText: {
        fontSize: 15,
        lineHeight: 20,
        fontWeight: '400',
    },
    marketAngleText: {
        fontSize: 16,
        lineHeight: 23,
        fontWeight: '500',
        paddingVertical: 8,
    },
    objectionBullet: {
        fontSize: 18,
        lineHeight: 22,
        fontWeight: '700',
        marginTop: 1,
    },
    supportingNote: {
        fontSize: 13,
        lineHeight: 18,
        fontWeight: '400',
        paddingTop: 8,
    },
    scriptRow: {
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        gap: 4,
    },
    scriptLabel: {
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 2,
        alignSelf: 'flex-start',
        marginBottom: 6,
    },
    scriptFeature: {
        fontSize: 13,
        lineHeight: 17,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.6,
    },
    scriptSell: {
        fontSize: 15,
        lineHeight: 22,
        fontWeight: '400',
    },
    competitorCard: {
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 10,
        padding: 12,
        marginBottom: 10,
        gap: 6,
    },
    competitorName: {
        fontSize: 16,
        lineHeight: 21,
        fontWeight: '700',
        marginBottom: 4,
    },
    competitorPointRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
    },
    competitorBullet: {
        fontSize: 18,
        lineHeight: 22,
        fontWeight: '700',
    },
    competitorPoint: {
        flex: 1,
        fontSize: 15,
        lineHeight: 21,
        fontWeight: '400',
    },
    coachModeBtn: {
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 7,
        alignItems: 'center',
        justifyContent: 'center',
    },
    coachModeBtnText: {
        color: '#FFFFFF',
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
});

const miStyles = StyleSheet.create({
    container: { gap: 14, paddingVertical: 4 },
    angleBox: {
        borderLeftWidth: 3,
        borderRadius: 8,
        padding: 12,
    },
    angleText: {
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '500',
    },
    barSection: { gap: 6 },
    barSectionLabel: {
        fontSize: 11,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.7,
    },
    barTrack: {
        height: 10,
        borderRadius: 5,
        position: 'relative',
    },
    medianLine: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 2,
        backgroundColor: '#8E8E93',
        borderRadius: 1,
    },
    carDot: {
        position: 'absolute',
        top: -3,
        width: 16,
        height: 16,
        borderRadius: 8,
        borderWidth: 2.5,
        borderColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.25,
        shadowRadius: 2,
        elevation: 3,
    },
    barFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 6,
    },
    barEndLabel: { fontSize: 11, fontWeight: '500' },
    barMidLabel: { fontSize: 11, fontWeight: '500' },
    priceGap: {
        fontSize: 13,
        fontWeight: '700',
        textAlign: 'center',
        marginTop: 4,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    statCell: {
        flex: 1,
        minWidth: '45%',
        borderRadius: 10,
        borderWidth: StyleSheet.hairlineWidth,
        padding: 12,
        gap: 2,
    },
    statLabel: {
        fontSize: 11,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.6,
    },
    statValue: {
        fontSize: 20,
        fontWeight: '700',
        lineHeight: 26,
    },
    statSub: {
        fontSize: 12,
        fontWeight: '500',
        lineHeight: 16,
    },
});

// ─── Coach Mode ───────────────────────────────────────────────────────────────

type CoachCardType = 'angle' | 'point' | 'objection' | 'close';

type CoachCardData = {
    id: string;
    type: CoachCardType;
    label: string;
    content: string;
    tip?: string;
    accent: string;
    accentBg: string;
};

function getObjectionTip(objection: string, car: CarDetails): string {
    const lower = objection.toLowerCase();
    if (lower.includes('price') || lower.includes('expensive') || lower.includes('too much') || lower.includes('high')) {
        if (car.marketStats) {
            const diff = Math.round(car.marketStats.medianPrice - (car.marketStats.listingPrice || car.marketStats.medianPrice));
            if (diff > 200) return `Lead with data: this is $${diff.toLocaleString()} below market median. Let the number do the work before you move on concessions.`;
        }
        return `Anchor on total value — condition, warranty, features — before moving on price. Don't discount until you've exhausted the value story.`;
    }
    if (lower.includes('think') || lower.includes('time') || lower.includes('not sure') || lower.includes('wait') || lower.includes('decide')) {
        return `Find the real holdback: "What specific concern do you want to think through?" Address it directly. Vague stalls die when made concrete.`;
    }
    if (lower.includes('mileage') || lower.includes('miles') || lower.includes('high miles')) {
        return `Reframe the miles: ${car.mileage ? `${car.mileage} on this one. ` : ''}Highway miles are easier on the drivetrain. Tie it to the service history and remaining warranty to neutralize the concern.`;
    }
    if (lower.includes('accident') || lower.includes('history') || lower.includes('carfax') || lower.includes('report')) {
        return `Walk through the history report together, line by line. Transparency wins faster than any pitch. Let them see it themselves.`;
    }
    if (lower.includes('financ') || lower.includes('credit') || lower.includes('payment') || lower.includes('afford')) {
        return `Don't get into payment math on the lot. Get them emotionally committed to the vehicle first — then let the finance team find a way to make the numbers work.`;
    }
    if (lower.includes('shop') || lower.includes('compar') || lower.includes('other') || lower.includes('elsewhere') || lower.includes('looking around')) {
        return `Invite the comparison: "What else are you looking at?" Then position this vehicle's specific advantages against it head-to-head and directly.`;
    }
    if (lower.includes('color') || lower.includes('different') || lower.includes('exactly') || lower.includes('looking for')) {
        return `Redirect to the core value: "If I had the perfect color, would everything else work for you today?" — then close on the package, not the color.`;
    }
    if (lower.includes('trade') || lower.includes('trade-in')) {
        return `Separate the transactions: "Let's agree on this vehicle first, then we'll make sure the trade-in number works for you. Fair?" — keeps the deal from collapsing on trade value alone.`;
    }
    return `Listen fully before responding. Acknowledge the concern, then bridge: "I understand that — here's what I can tell you about this specific vehicle…"`;
}

function buildCloseAngle(car: CarDetails, salesContent: SalesContent | null): string {
    if (car.marketStats) {
        const { listingPrice, medianPrice, activeCount } = car.marketStats;
        const diff = Math.round(medianPrice - listingPrice);
        if (diff > 500 && activeCount < 20) {
            return `You have two strong closes: price ($${diff.toLocaleString()} below median) and scarcity (only ${activeCount} similar vehicles available). Use both. Ask directly: "Given that, what would it take to make this yours today?"`;
        }
        if (diff > 500) {
            return `Lead with the price gap — $${diff.toLocaleString()} below market median. Then ask directly: "This is already the best-priced ${car.make} ${car.model} in the area. What would it take to put you in it today?"`;
        }
        if (car.daysInStock > 45) {
            return `Use month-end urgency: "We want to move this before the end of the period — I can see what the manager can do on price or terms. Want me to go find out?" Then bring a number back.`;
        }
        if (car.daysInStock < 14) {
            return `Lead with freshness: "This just came in and already has interest. I'd be doing you a disservice if I didn't tell you — decisions on fresh inventory need to happen quickly."`;
        }
    }
    const topPoint = salesContent?.highlights_rewritten?.[0];
    if (topPoint) {
        return `Summarize the single strongest value point — "${topPoint.slice(0, 80)}${topPoint.length > 80 ? '…' : ''}" — then close: "Based on that, what do we need to do to make this happen today?"`;
    }
    return `Summarize the two strongest value points you've covered, then ask directly: "Based on everything, what would make this the right car for you today?" — and stay quiet.`;
}

function buildCoachDeck(car: CarDetails, salesContent: SalesContent | null): CoachCardData[] {
    const deck: CoachCardData[] = [];

    // Card 1: Opening angle
    const angle = salesContent?.market_angle ?? (car.marketStats
        ? getSalesAngle(car.marketStats.listingPrice, car.marketStats.medianPrice, car.marketStats.activeCount, car.daysInStock, car.marketStats.listingPrice > 0)
        : null);
    if (angle) {
        deck.push({
            id: 'angle',
            type: 'angle',
            label: 'Opening Angle',
            content: angle,
            accent: '#7C3AED',
            accentBg: 'rgba(124,58,237,0.10)',
        });
    }

    // Cards 2-4: Selling points
    const points = salesContent?.highlights_rewritten ?? [];
    points.slice(0, 3).forEach((point, i) => {
        deck.push({
            id: `point-${i}`,
            type: 'point',
            label: `Selling Point ${i + 1}`,
            content: point,
            accent: '#16A34A',
            accentBg: 'rgba(22,163,74,0.09)',
        });
    });

    // Cards 5-7: Objections with handling tips
    const objections = salesContent?.likely_objections ?? [];
    objections.slice(0, 3).forEach((obj, i) => {
        deck.push({
            id: `obj-${i}`,
            type: 'objection',
            label: `Likely Objection`,
            content: obj,
            tip: getObjectionTip(obj, car),
            accent: '#D97706',
            accentBg: 'rgba(217,119,6,0.09)',
        });
    });

    // Final card: Close
    deck.push({
        id: 'close',
        type: 'close',
        label: 'The Close',
        content: buildCloseAngle(car, salesContent),
        accent: '#0284C7',
        accentBg: 'rgba(2,132,199,0.09)',
    });

    return deck;
}

const SCREEN_WIDTH = Dimensions.get('window').width;

function CoachModeModal({
    visible,
    onClose,
    car,
    salesContent,
}: {
    visible: boolean;
    onClose: () => void;
    car: CarDetails;
    salesContent: SalesContent | null;
}) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const flatListRef = useRef<FlatList<CoachCardData>>(null);
    const deck = buildCoachDeck(car, salesContent);

    const goTo = useCallback((index: number) => {
        if (index < 0 || index >= deck.length) return;
        flatListRef.current?.scrollToIndex({ index, animated: true });
        setCurrentIndex(index);
    }, [deck.length]);

    const onViewableItemsChanged = useCallback(({ viewableItems }: any) => {
        if (viewableItems.length > 0) {
            setCurrentIndex(viewableItems[0].index ?? 0);
        }
    }, []);

    const viewabilityConfig = { viewAreaCoveragePercentThreshold: 60 };

    const typeLabel: Record<CoachCardType, string> = {
        angle: 'OPENING',
        point: 'SELLING POINT',
        objection: 'OBJECTION',
        close: 'THE CLOSE',
    };

    const renderCard = ({ item, index }: { item: CoachCardData; index: number }) => (
        <View style={[cmStyles.cardOuter, { width: SCREEN_WIDTH }]}>
            <View style={[cmStyles.card, { backgroundColor: item.accentBg, borderColor: `${item.accent}30` }]}>
                {/* Type badge */}
                <View style={[cmStyles.typeBadge, { backgroundColor: item.accent }]}>
                    <Text style={cmStyles.typeBadgeText}>{typeLabel[item.type]}</Text>
                    <Text style={cmStyles.typeBadgeCount}>{index + 1}/{deck.length}</Text>
                </View>

                {/* Main content */}
                <ScrollView
                    style={cmStyles.cardScroll}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={cmStyles.cardScrollContent}
                >
                    <Text style={[cmStyles.cardContent, { color: '#1A1A2E' }]}>{item.content}</Text>

                    {item.type === 'objection' && item.tip && (
                        <View style={[cmStyles.tipBox, { backgroundColor: 'rgba(255,255,255,0.7)', borderColor: `${item.accent}40` }]}>
                            <Text style={[cmStyles.tipLabel, { color: item.accent }]}>HOW TO HANDLE</Text>
                            <Text style={[cmStyles.tipText, { color: '#2D2D44' }]}>{item.tip}</Text>
                        </View>
                    )}
                </ScrollView>
            </View>
        </View>
    );

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <StatusBar barStyle="light-content" backgroundColor="#0C0E14" />
            <View style={cmStyles.container}>
                {/* Header */}
                <View style={cmStyles.header}>
                    <View style={cmStyles.headerLeft}>
                        <Text style={cmStyles.headerMode}>COACH MODE</Text>
                        <Text style={cmStyles.headerCar} numberOfLines={1}>
                            {car.year > 0 ? `${car.year} ` : ''}{car.make} {car.model}
                        </Text>
                    </View>
                    <TouchableOpacity style={cmStyles.closeBtn} onPress={onClose} activeOpacity={0.75}>
                        <Text style={cmStyles.closeBtnText}>✕</Text>
                    </TouchableOpacity>
                </View>

                {/* Card deck */}
                <FlatList
                    ref={flatListRef}
                    data={deck}
                    renderItem={renderCard}
                    keyExtractor={item => item.id}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onViewableItemsChanged={onViewableItemsChanged}
                    viewabilityConfig={viewabilityConfig}
                    getItemLayout={(_, index) => ({ length: SCREEN_WIDTH, offset: SCREEN_WIDTH * index, index })}
                    initialNumToRender={3}
                />

                {/* Footer: dots + nav */}
                <View style={cmStyles.footer}>
                    <TouchableOpacity
                        style={[cmStyles.navBtn, { opacity: currentIndex === 0 ? 0.3 : 1 }]}
                        onPress={() => goTo(currentIndex - 1)}
                        disabled={currentIndex === 0}
                        activeOpacity={0.75}
                    >
                        <Text style={cmStyles.navBtnText}>‹</Text>
                    </TouchableOpacity>

                    <View style={cmStyles.dots}>
                        {deck.map((_, i) => (
                            <TouchableOpacity key={i} onPress={() => goTo(i)} activeOpacity={0.8}>
                                <View style={[
                                    cmStyles.dot,
                                    i === currentIndex ? cmStyles.dotActive : cmStyles.dotInactive,
                                    { backgroundColor: i === currentIndex ? deck[currentIndex]?.accent ?? '#fff' : 'rgba(255,255,255,0.3)' },
                                ]} />
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TouchableOpacity
                        style={[cmStyles.navBtn, { opacity: currentIndex === deck.length - 1 ? 0.3 : 1 }]}
                        onPress={() => goTo(currentIndex + 1)}
                        disabled={currentIndex === deck.length - 1}
                        activeOpacity={0.75}
                    >
                        <Text style={cmStyles.navBtnText}>›</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const cmStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0C0E14',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingTop: 60,
        paddingBottom: 20,
    },
    headerLeft: {
        flex: 1,
        gap: 3,
    },
    headerMode: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1.4,
        color: 'rgba(255,255,255,0.45)',
    },
    headerCar: {
        fontSize: 22,
        fontWeight: '800',
        color: '#FFFFFF',
        letterSpacing: -0.4,
    },
    closeBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.10)',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 12,
        marginTop: 18,
    },
    closeBtnText: {
        color: '#FFFFFF',
        fontSize: 16,
        fontWeight: '400',
        lineHeight: 20,
    },
    cardOuter: {
        flex: 1,
        paddingHorizontal: 20,
        paddingVertical: 8,
    },
    card: {
        flex: 1,
        borderRadius: 24,
        borderWidth: 1,
        overflow: 'hidden',
        padding: 0,
    },
    typeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 0,
    },
    typeBadgeText: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 1.2,
        color: '#FFFFFF',
        textTransform: 'uppercase',
    },
    typeBadgeCount: {
        fontSize: 11,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.75)',
        letterSpacing: 0.4,
    },
    cardScroll: {
        flex: 1,
    },
    cardScrollContent: {
        padding: 24,
        paddingTop: 20,
        gap: 20,
        flexGrow: 1,
    },
    cardContent: {
        fontSize: 22,
        lineHeight: 32,
        fontWeight: '500',
        letterSpacing: -0.2,
    },
    tipBox: {
        borderRadius: 14,
        borderWidth: 1,
        padding: 16,
        gap: 8,
    },
    tipLabel: {
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1.0,
        textTransform: 'uppercase',
    },
    tipText: {
        fontSize: 15,
        lineHeight: 22,
        fontWeight: '400',
    },
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 40,
        paddingTop: 16,
    },
    navBtn: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: 'rgba(255,255,255,0.10)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    navBtnText: {
        color: '#FFFFFF',
        fontSize: 28,
        fontWeight: '300',
        lineHeight: 32,
        marginTop: -2,
    },
    dots: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flex: 1,
        justifyContent: 'center',
    },
    dot: {
        borderRadius: 50,
        transition: 'all 0.2s',
    } as any,
    dotActive: {
        width: 20,
        height: 8,
    },
    dotInactive: {
        width: 8,
        height: 8,
    },
});
