import AsyncStorage from '@react-native-async-storage/async-storage';
import { CarDetails } from './vinService';

const STORAGE_KEY = '@scanned_cars';

const parseStored = (raw: string | null): CarDetails[] => {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        console.warn('Failed to parse scanned cars from storage', e);
        return [];
    }
};

const persist = async (cars: CarDetails[]) => {
    try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(cars));
    } catch (e) {
        console.warn('Failed to save scanned cars', e);
    }
};

export const getScannedCars = async (): Promise<CarDetails[]> => {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    return parseStored(stored);
};

const MAX_SAVED_CARS = 10;

export const saveScannedCar = async (car: CarDetails): Promise<{ inserted: boolean; message?: string }> => {
    const existing = await getScannedCars();
    const duplicate = existing.some(item => item.vin === car.vin);
    if (duplicate) {
        return { inserted: false, message: 'This VIN has already been scanned.' };
    }

    const updated = [{ ...car, scannedAt: Date.now() } as CarDetails, ...existing].slice(0, MAX_SAVED_CARS);
    await persist(updated);
    return { inserted: true, message: 'VIN scan saved.' };
};

export const getScannedCarByVin = async (vin: string): Promise<CarDetails | null> => {
    const cars = await getScannedCars();
    return cars.find(c => c.vin === vin) ?? null;
};

export const removeScannedCar = async (vin: string): Promise<void> => {
    const existing = await getScannedCars();
    await persist(existing.filter(item => item.vin !== vin));
};

/** Always writes the car — replaces existing entry if VIN already stored. */
export const upsertCarDetails = async (car: CarDetails): Promise<void> => {
    const existing = await getScannedCars();
    const filtered = existing.filter(item => item.vin !== car.vin);
    await persist([{ ...car, scannedAt: Date.now() } as CarDetails, ...filtered].slice(0, MAX_SAVED_CARS));
};

export const clearScannedCars = async (): Promise<void> => {
    try {
        await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (e) {
        console.warn('Failed to clear scanned cars', e);
    }
};

const PINNED_KEY = '@pinned_vins';

export const getPinnedVins = async (): Promise<string[]> => {
    try {
        const raw = await AsyncStorage.getItem(PINNED_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

export const isVinPinned = async (vin: string): Promise<boolean> => {
    const pins = await getPinnedVins();
    return pins.includes(vin);
};

/** Returns the new pinned state (true = now pinned, false = unpinned). */
export const togglePinnedVin = async (vin: string): Promise<boolean> => {
    const pins = await getPinnedVins();
    const wasPinned = pins.includes(vin);
    const next = wasPinned ? pins.filter(v => v !== vin) : [...pins, vin];
    await AsyncStorage.setItem(PINNED_KEY, JSON.stringify(next));
    return !wasPinned;
};

const SALES_CONTENT_KEY = '@sales_content';
const SALES_CONTENT_SCHEMA_VERSION = 4;

export const getSalesContentByVin = async (vin: string): Promise<any | null> => {
    try {
        const raw = await AsyncStorage.getItem(SALES_CONTENT_KEY);
        if (!raw) return null;
        const map = JSON.parse(raw) as Record<string, any>;
        const entry = map[vin];
        if (!entry || entry.__schemaVersion !== SALES_CONTENT_SCHEMA_VERSION) {
            return null;
        }
        return entry.content ?? null;
    } catch {
        return null;
    }
};

export const saveSalesContentByVin = async (vin: string, content: any): Promise<void> => {
    try {
        const raw = await AsyncStorage.getItem(SALES_CONTENT_KEY);
        const map: Record<string, any> = raw ? JSON.parse(raw) : {};
        map[vin] = {
            __schemaVersion: SALES_CONTENT_SCHEMA_VERSION,
            content,
        };
        await AsyncStorage.setItem(SALES_CONTENT_KEY, JSON.stringify(map));
    } catch (e) {
        console.warn('Failed to save sales content', e);
    }
};

// Legacy support - keeping for backward compatibility
export type ScannedCar = {
    vin: string;
    year?: number;
    make?: string;
    model?: string;
    price?: string;
    mileage?: string;
    image?: string;
    scannedAt?: number;
};

export const upsertScannedCar = async (car: ScannedCar): Promise<void> => {
    const existing = await getScannedCars();
    const filtered = existing.filter(item => item.vin !== car.vin);
    const payload: ScannedCar = {
        ...car,
        scannedAt: car.scannedAt ?? Date.now(),
    };
    await persist([payload as any, ...filtered]);
};
