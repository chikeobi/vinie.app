import {
    Alert, Keyboard, KeyboardAvoidingView, Platform, StyleSheet,
    Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View,
} from 'react-native';
import { useState, useCallback, useRef } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, CameraView, BarcodeScanningResult } from 'expo-camera';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';
import { isValidVin, isVinFormatValid } from '@vinie/logic';
import { getCarDetails } from '@/services/vinService';
import { saveScannedCar } from '@/services/scannedCarsStorage';
import { getInventoryVehicleByVin } from '@vinie/api';
import type { InventoryVehicle } from '@vinie/types';
import { requireDb } from '@/services/firebaseConfig';
import { useAuth } from '@/context/AuthContext';
import { Flashlight, FlashlightOff, ArrowRight, X } from 'lucide-react-native';

function inventoryToCarDetails(v: InventoryVehicle) {
    return {
        featureDataVersion: 0,
        vin: v.vin,
        year: v.year,
        make: v.make,
        model: v.model,
        trim: v.trim ?? '',
        mileage: v.mileage > 0 ? `${v.mileage.toLocaleString()} mi` : undefined,
        engine: v.engine ?? 'N/A',
        horsepower: v.horsepower ?? 'N/A',
        torque: v.torque ?? 'N/A',
        transmission: v.transmission ?? 'N/A',
        drivetrain: v.drivetrain ?? 'N/A',
        towingCapacity: 'N/A',
        wheelSize: v.wheelSize ?? 'N/A',
        extColor: v.extColor ?? 'N/A',
        intColor: v.intColor ?? 'N/A',
        warranty: v.warranty ?? 'N/A',
        engineType: '',
        tankSize: '',
        fuelGrade: '',
        mpg: v.mpg ?? 'N/A',
        marketPrice: v.price > 0 ? `$${v.price.toLocaleString()}` : 'N/A',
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

export default function ScanActionScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const isDark = actualTheme === 'dark';
    const { accessBundle } = useAuth();

    const [hasPermission, setHasPermission] = useState<boolean | null>(null);
    const [scanned, setScanned] = useState(false);
    const [torchOn, setTorchOn] = useState(false);
    const [vinInput, setVinInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const requestingRef = useRef(false);

    useFocusEffect(
        useCallback(() => {
            setScanned(false);
            setTorchOn(false);
            setVinInput('');
            setErrorMessage('');
            void requestPermission();
        }, [])
    );

    const requestPermission = async () => {
        if (requestingRef.current || hasPermission === true) return;
        requestingRef.current = true;
        try {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');
        } finally {
            requestingRef.current = false;
        }
    };

    // Inventory-first: if VIN is on the dealership lot, navigate directly (no MarketCheck cost).
    // Otherwise fetch from MarketCheck and save to device cache as usual.
    const resolveAndNavigate = async (vin: string) => {
        const dealershipId = accessBundle?.dealership?.id;
        const userId = accessBundle?.userProfile.id;
        if (dealershipId) {
            const inventoryVehicle = await getInventoryVehicleByVin(requireDb(), dealershipId, vin).catch(() => null);
            if (inventoryVehicle) {
                const result = await saveScannedCar(
                    inventoryToCarDetails(inventoryVehicle),
                    userId
                        ? {
                            userId,
                            dealershipId,
                            vehicleId: inventoryVehicle.inventoryId || inventoryVehicle.id || inventoryVehicle.vin,
                        }
                        : undefined,
                );
                if (!result.inserted) {
                    return { alreadyScanned: true, vin };
                }
                router.push(`/details/${vin}`);
                return;
            }
        }
        const carDetails = await getCarDetails(vin);
        const result = await saveScannedCar(
            carDetails,
            dealershipId && userId
                ? {
                    userId,
                    dealershipId,
                    vehicleId: vin,
                }
                : undefined,
        );
        if (!result.inserted) {
            return { alreadyScanned: true, vin };
        }
        router.push(`/details/${vin}`);
        return null;
    };

    const handleBarCodeScanned = async ({ data }: BarcodeScanningResult) => {
        if (scanned) return;
        setScanned(true);
        const vin = data.trim().toUpperCase();
        if (!isValidVin(vin)) {
            setErrorMessage('Scanned code is not a valid VIN. Enter it manually above.');
            return;
        }
        setErrorMessage('');
        try {
            const outcome = await resolveAndNavigate(vin);
            if (outcome?.alreadyScanned) {
                Alert.alert('Already Scanned', 'This VIN was scanned previously.', [
                    { text: 'View', onPress: () => router.push(`/details/${vin}`) },
                    { text: 'OK', onPress: () => setScanned(false) },
                ]);
            }
        } catch (error) {
            const msg = error instanceof Error && error.message === 'NHTSA_MAINTENANCE'
                ? 'NHTSA database is temporarily down. Enter the VIN manually above.'
                : 'Could not look up VIN. Enter it manually above.';
            setErrorMessage(msg);
            setScanned(false);
        }
    };

    const handleManualVin = async () => {
        const vin = vinInput.trim().toUpperCase();
        if (!vin) return;
        if (!isVinFormatValid(vin)) {
            setErrorMessage('VIN must be 17 characters.');
            return;
        }
        Keyboard.dismiss();
        setLoading(true);
        setErrorMessage('');
        try {
            const outcome = await resolveAndNavigate(vin);
            if (outcome?.alreadyScanned) {
                Alert.alert('Already Scanned', 'This VIN was scanned previously.', [
                    { text: 'View', onPress: () => router.push(`/details/${vin}`) },
                    { text: 'OK' },
                ]);
                return;
            }
            setVinInput('');
        } catch (error) {
            const msg = error instanceof Error && error.message === 'NHTSA_MAINTENANCE'
                ? 'NHTSA database is temporarily down. Try again in a few minutes.'
                : 'Failed to look up VIN. Please try again.';
            setErrorMessage(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleClear = () => {
        setVinInput('');
        setErrorMessage('');
        setScanned(false);
    };

    const tabBarHeight = 58 + insets.bottom;

    return (
        <KeyboardAvoidingView
            style={[styles.root, { backgroundColor: theme.background }]}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={0}
        >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View style={styles.inner}>

                    {/* ── VIN input ─────────────────────────────────────────── */}
                    <View style={styles.vinSection}>
                        {errorMessage ? (
                            <Text style={styles.errorText}>{errorMessage}</Text>
                        ) : null}
                        <View style={[styles.inputRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
                            <TextInput
                                style={[styles.vinInput, { color: theme.text }]}
                                placeholder="Enter 17-digit VIN"
                                placeholderTextColor={theme.icon}
                                value={vinInput}
                                onChangeText={(t) => { setVinInput(t.toUpperCase()); setErrorMessage(''); }}
                                autoCapitalize="characters"
                                autoCorrect={false}
                                maxLength={17}
                                returnKeyType="search"
                                onSubmitEditing={() => void handleManualVin()}
                            />
                            <TouchableOpacity
                                style={[styles.submitBtn, { backgroundColor: theme.accent, opacity: (loading || vinInput.length < 17) ? 0.4 : 1 }]}
                                onPress={() => void handleManualVin()}
                                disabled={loading || vinInput.length < 17}
                                activeOpacity={0.8}
                            >
                                <ArrowRight size={20} color="#FFFFFF" strokeWidth={2.2} />
                            </TouchableOpacity>
                        </View>
                        <Text style={[styles.inputHint, { color: theme.icon }]}>
                            {loading ? 'Looking up vehicle...' : 'Pulls vehicle details automatically'}
                        </Text>
                    </View>

                    {/* ── Camera box ────────────────────────────────────────── */}
                    <View style={[styles.cameraBox, { marginBottom: tabBarHeight + 28 }]}>
                        {hasPermission === true ? (
                            <>
                                <CameraView
                                    onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                                    barcodeScannerSettings={{ barcodeTypes: ['codabar', 'code39', 'code128', 'code93', 'ean13', 'upc_a', 'upc_e', 'qr'] }}
                                    enableTorch={torchOn}
                                    style={StyleSheet.absoluteFillObject}
                                />
                                {/* Viewfinder overlay */}
                                <View style={styles.vfContainer}>
                                    <View style={styles.viewfinder}>
                                        <View style={[styles.vfCorner, styles.vfTL]} />
                                        <View style={[styles.vfCorner, styles.vfTR]} />
                                        <View style={[styles.vfCorner, styles.vfBL]} />
                                        <View style={[styles.vfCorner, styles.vfBR]} />
                                    </View>
                                    <Text style={styles.vfHint}>Point at VIN barcode or label</Text>
                                </View>
                                {/* Bottom controls */}
                                <View style={styles.controls}>
                                    <TouchableOpacity
                                        style={[styles.circleBtn, torchOn && styles.circleBtnActive]}
                                        onPress={() => setTorchOn(p => !p)}
                                        activeOpacity={0.75}
                                    >
                                        {torchOn
                                            ? <Flashlight size={22} color="#FFFFFF" strokeWidth={2} />
                                            : <FlashlightOff size={22} color="#FFFFFF" strokeWidth={2} />
                                        }
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.shutter}
                                        onPress={() => setScanned(false)}
                                        activeOpacity={0.85}
                                    >
                                        <View style={styles.shutterInner} />
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={styles.circleBtn}
                                        onPress={handleClear}
                                        activeOpacity={0.75}
                                    >
                                        <X size={22} color="#FFFFFF" strokeWidth={2.2} />
                                    </TouchableOpacity>
                                </View>
                            </>
                        ) : hasPermission === false ? (
                            <View style={styles.noCameraBox}>
                                <Text style={styles.noCameraText}>Camera access denied.{'\n'}Enable it in Settings to scan VINs.</Text>
                            </View>
                        ) : (
                            <View style={styles.noCameraBox} />
                        )}
                    </View>

                </View>
            </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    inner: { flex: 1 },

    // VIN input
    vinSection: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 12,
    },
    errorText: {
        color: '#FF3B30',
        fontSize: 13,
        fontWeight: '500',
        lineHeight: 18,
        marginBottom: 8,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 14,
        paddingVertical: 6,
        gap: 10,
    },
    vinInput: {
        flex: 1,
        fontSize: 16,
        fontWeight: '500',
        height: 46,
        letterSpacing: 0.8,
    },
    submitBtn: {
        width: 42,
        height: 42,
        borderRadius: 11,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    inputHint: {
        fontSize: 12,
        fontWeight: '400',
        lineHeight: 17,
        marginTop: 6,
        textAlign: 'center',
    },

    // Camera
    cameraBox: {
        flex: 1,
        marginHorizontal: 20,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#111',
    },
    vfContainer: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
    },
    viewfinder: {
        width: 260,
        height: 120,
        position: 'relative',
    },
    vfCorner: {
        position: 'absolute',
        width: 24,
        height: 24,
        borderColor: '#FFFFFF',
    },
    vfTL: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 4 },
    vfTR: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 4 },
    vfBL: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 4 },
    vfBR: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 4 },
    vfHint: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        fontWeight: '500',
        textAlign: 'center',
        backgroundColor: 'rgba(0,0,0,0.4)',
        paddingVertical: 6,
        paddingHorizontal: 16,
        borderRadius: 16,
    },
    controls: {
        position: 'absolute',
        bottom: 24,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 36,
    },
    circleBtn: {
        width: 54,
        height: 54,
        borderRadius: 27,
        backgroundColor: 'rgba(255,255,255,0.18)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    circleBtnActive: {
        backgroundColor: 'rgba(255,220,80,0.4)',
    },
    shutter: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: 'rgba(255,255,255,0.22)',
        borderWidth: 3,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    shutterInner: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#FFFFFF',
    },
    noCameraBox: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    noCameraText: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 14,
        fontWeight: '500',
        lineHeight: 22,
        textAlign: 'center',
    },
});
