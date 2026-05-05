import AsyncStorage from '@react-native-async-storage/async-storage';
import { logScanEvent, type ScanVehicleSnapshot } from '@vinie/api';
import type { RecentVehicle } from '@vinie/types';
import { requireDb } from './firebaseConfig';
import { CarDetails } from './vinService';

const STORAGE_KEY = '@scanned_cars';
const MAX_SAVED_CARS = 10;

export interface ScanSyncPayload {
    userId: string;
    dealershipId: string;
    vehicleId: string;
}

export type StoredScan = CarDetails & {
    scannedAt: number;
    pendingSync?: boolean;
    syncUserId?: string;
    syncDealershipId?: string;
    syncVehicleId?: string;
};

function isStoredScan(value: unknown): value is StoredScan {
    return Boolean(
        value &&
        typeof value === 'object' &&
        typeof (value as StoredScan).vin === 'string'
    );
}

function normalizeStoredScan(value: unknown): StoredScan | null {
    if (!isStoredScan(value)) return null;

    return {
        ...value,
        scannedAt:
            typeof value.scannedAt === 'number' && Number.isFinite(value.scannedAt)
                ? value.scannedAt
                : Date.now(),
    };
}

const parseStored = (raw: string | null): StoredScan[] => {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];

        return parsed
            .map(normalizeStoredScan)
            .filter((scan): scan is StoredScan => Boolean(scan))
            .sort((a, b) => b.scannedAt - a.scannedAt);
    } catch (e) {
        console.warn('Failed to parse scanned cars from storage', e);
        return [];
    }
};

const persist = async (cars: StoredScan[]) => {
    try {
        await AsyncStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(
                [...cars]
                    .sort((a, b) => b.scannedAt - a.scannedAt)
                    .slice(0, MAX_SAVED_CARS)
            ),
        );
    } catch (e) {
        console.warn('Failed to save scanned cars', e);
    }
};

function parseNumericString(value: string | undefined): number {
    if (!value) return 0;
    const normalized = value.replace(/[^0-9.-]/g, '');
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
}

function toScanVehicleSnapshot(car: StoredScan): ScanVehicleSnapshot | null {
    if (!car.syncDealershipId || !car.syncVehicleId) return null;

    return {
        id: car.syncVehicleId,
        vin: car.vin,
        year: car.year,
        make: car.make,
        model: car.model,
        trim: car.trim,
        mileage: parseNumericString(car.mileage),
        price: parseNumericString(car.marketPrice),
        daysOnLot: car.daysInStock ?? 0,
        imageUrl: car.imageUrl,
        dealershipId: car.syncDealershipId,
        engine: car.engine,
        horsepower: car.horsepower,
        torque: car.torque,
        transmission: car.transmission,
        drivetrain: car.drivetrain,
        mpg: car.mpg,
        warranty: car.warranty,
        extColor: car.extColor,
        intColor: car.intColor,
        wheelSize: car.wheelSize,
        features: car.features,
        featureCategories: car.featureCategories,
        marketStats: car.marketStats,
        similarCars: car.similarCars,
    };
}

async function syncStoredScan(car: StoredScan): Promise<boolean> {
    if (!car.pendingSync || !car.syncUserId || !car.syncDealershipId || !car.syncVehicleId) {
        return false;
    }

    try {
        await logScanEvent(
            requireDb(),
            car.vin,
            car.syncVehicleId,
            car.syncUserId,
            car.syncDealershipId,
            car.scannedAt,
            toScanVehicleSnapshot(car) ?? undefined,
        );
        return true;
    } catch (error) {
        console.warn('Failed to sync scan event', error);
        return false;
    }
}

function withSyncMetadata(car: CarDetails, scannedAt: number, syncPayload?: ScanSyncPayload): StoredScan {
    return {
        ...car,
        scannedAt,
        pendingSync: Boolean(syncPayload),
        syncUserId: syncPayload?.userId,
        syncDealershipId: syncPayload?.dealershipId,
        syncVehicleId: syncPayload?.vehicleId,
    };
}

function mapRecentVehicleToStoredScan(car: RecentVehicle): StoredScan {
    return {
        featureDataVersion: 0,
        vin: car.vin,
        year: car.year,
        make: car.make,
        model: car.model,
        trim: car.trim ?? '',
        mileage: car.mileage > 0 ? `${car.mileage.toLocaleString()} mi` : undefined,
        engine: car.engine ?? 'N/A',
        horsepower: car.horsepower ?? 'N/A',
        torque: car.torque ?? 'N/A',
        transmission: car.transmission ?? 'N/A',
        drivetrain: car.drivetrain ?? 'N/A',
        towingCapacity: 'N/A',
        wheelSize: car.wheelSize ?? 'N/A',
        extColor: car.extColor ?? 'N/A',
        intColor: car.intColor ?? 'N/A',
        warranty: car.warranty ?? 'N/A',
        engineType: '',
        tankSize: '',
        fuelGrade: '',
        mpg: car.mpg ?? 'N/A',
        marketPrice: car.price > 0 ? `$${car.price.toLocaleString()}` : 'N/A',
        daysInStock: car.daysOnLot ?? 0,
        similarInStock: 0,
        similarInArea: 0,
        imageUrl: car.imageUrl ?? '',
        features: car.features ?? [],
        featureCategories: car.featureCategories,
        similarCars: car.similarCars,
        marketStats: car.marketStats,
        scannedAt: car.scannedAt,
        pendingSync: false,
    };
}

export const getScannedCars = async (): Promise<StoredScan[]> => {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    return parseStored(stored);
};

export const saveScannedCar = async (
    car: CarDetails,
    syncPayload?: ScanSyncPayload,
): Promise<{ inserted: boolean; message?: string }> => {
    const existing = await getScannedCars();
    const duplicate = existing.some(item => item.vin === car.vin);
    if (duplicate) {
        return { inserted: false, message: 'This VIN has already been scanned.' };
    }

    const scannedAt = Date.now();
    const entry = withSyncMetadata(car, scannedAt, syncPayload);
    await persist([entry, ...existing]);

    if (syncPayload) {
        void (async () => {
            const synced = await syncStoredScan(entry);
            if (!synced) return;

            const latest = await getScannedCars();
            const updated = latest.map((item) =>
                item.vin === entry.vin
                    ? {
                        ...item,
                        pendingSync: false,
                    }
                    : item
            );
            await persist(updated);
        })();
    }

    return { inserted: true, message: 'VIN scan saved.' };
};

export const getScannedCarByVin = async (vin: string): Promise<StoredScan | null> => {
    const cars = await getScannedCars();
    return cars.find(c => c.vin === vin) ?? null;
};

export const removeScannedCar = async (vin: string): Promise<void> => {
    const existing = await getScannedCars();
    await persist(existing.filter(item => item.vin !== vin));
};

export const upsertCarDetails = async (car: CarDetails): Promise<void> => {
    const existing = await getScannedCars();
    const previous = existing.find(item => item.vin === car.vin);
    const filtered = existing.filter(item => item.vin !== car.vin);
    const payload: StoredScan = {
        ...car,
        scannedAt: previous?.scannedAt ?? Date.now(),
        pendingSync: previous?.pendingSync,
        syncUserId: previous?.syncUserId,
        syncDealershipId: previous?.syncDealershipId,
        syncVehicleId: previous?.syncVehicleId,
    };
    await persist([payload, ...filtered]);
};

export const flushPendingScans = async (): Promise<void> => {
    const existing = await getScannedCars();
    let changed = false;

    const updated: StoredScan[] = [];
    for (const item of existing) {
        if (!item.pendingSync) {
            updated.push(item);
            continue;
        }

        const synced = await syncStoredScan(item);
        if (synced) {
            changed = true;
            updated.push({
                ...item,
                pendingSync: false,
            });
            continue;
        }

        updated.push(item);
    }

    if (changed) {
        await persist(updated);
    }
};

export const reconcileScannedCars = async (remoteCars: RecentVehicle[]): Promise<StoredScan[]> => {
    const localCars = await getScannedCars();
    const merged = new Map<string, StoredScan>();

    localCars.forEach((car) => merged.set(car.vin, car));
    remoteCars.forEach((car) => {
        const existing = merged.get(car.vin);
        const remote = mapRecentVehicleToStoredScan(car);

        if (!existing) {
            merged.set(car.vin, remote);
            return;
        }

        merged.set(car.vin, {
            ...remote,
            ...existing,
            imageUrl: existing.imageUrl || remote.imageUrl,
            features: existing.features?.length ? existing.features : remote.features,
            marketStats: existing.marketStats ?? remote.marketStats,
            scannedAt: Math.max(existing.scannedAt ?? 0, remote.scannedAt),
            pendingSync: existing.pendingSync,
            syncUserId: existing.syncUserId,
            syncDealershipId: existing.syncDealershipId,
            syncVehicleId: existing.syncVehicleId,
        });
    });

    const next = Array.from(merged.values())
        .sort((a, b) => b.scannedAt - a.scannedAt)
        .slice(0, MAX_SAVED_CARS);
    await persist(next);
    return next;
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
    const previous = existing.find(item => item.vin === car.vin);
    const filtered = existing.filter(item => item.vin !== car.vin);
    const payload: StoredScan = {
        ...(previous ?? {
            featureDataVersion: 0,
            year: car.year ?? 0,
            make: car.make ?? '',
            model: car.model ?? '',
            trim: '',
            engine: 'N/A',
            horsepower: 'N/A',
            torque: 'N/A',
            transmission: 'N/A',
            drivetrain: 'N/A',
            wheelSize: 'N/A',
            extColor: 'N/A',
            intColor: 'N/A',
            warranty: 'N/A',
            engineType: '',
            tankSize: '',
            fuelGrade: '',
            mpg: 'N/A',
            marketPrice: car.price ?? 'N/A',
            daysInStock: 0,
            similarInStock: 0,
            similarInArea: 0,
            imageUrl: car.image ?? '',
            features: [],
        }),
        vin: car.vin,
        year: previous?.year ?? car.year ?? 0,
        make: previous?.make ?? car.make ?? '',
        model: previous?.model ?? car.model ?? '',
        mileage: previous?.mileage ?? car.mileage,
        marketPrice: previous?.marketPrice ?? car.price ?? 'N/A',
        imageUrl: previous?.imageUrl ?? car.image ?? '',
        scannedAt: car.scannedAt ?? previous?.scannedAt ?? Date.now(),
    };
    await persist([payload, ...filtered]);
};
