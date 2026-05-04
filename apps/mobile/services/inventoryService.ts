import { collection, doc, getDoc, getDocs, limit, orderBy, query } from 'firebase/firestore';
import type { SalesContent } from './claudeService';
import { isFirebaseConfigured, requireDb } from './firebaseConfig';
import type { CarDetails } from './vinService';

export interface InventoryVehicle extends CarDetails {
    inventoryId: string;
    dealershipId: string;
    source: 'inventory';
    uploadedAt?: number;
    updatedAt?: number;
    salesContent?: SalesContent | null;
}

export interface InventoryUploadSummary {
    id: string;
    fileName: string;
    status: 'queued' | 'processing' | 'completed' | 'completed_with_errors' | 'failed';
    requestedCount: number;
    acceptedCount: number;
    processedCount: number;
    successCount: number;
    failureCount: number;
    createdAt?: number;
    completedAt?: number;
    progressMessage?: string;
}

function toMillis(value: unknown): number | undefined {
    if (!value) return undefined;

    if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
    }

    if (typeof value === 'string') {
        const parsed = Date.parse(value);
        return Number.isFinite(parsed) ? parsed : undefined;
    }

    if (typeof value === 'object') {
        const candidate = value as { toMillis?: () => number; seconds?: number };
        if (typeof candidate.toMillis === 'function') {
            return candidate.toMillis();
        }
        if (typeof candidate.seconds === 'number') {
            return candidate.seconds * 1000;
        }
    }

    return undefined;
}

function asString(value: unknown, fallback = 'N/A'): string {
    if (typeof value !== 'string') {
        return fallback;
    }

    const trimmed = value.trim();
    return trimmed ? trimmed : fallback;
}

function asOptionalString(value: unknown): string | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }

    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
}

function asNumber(value: unknown, fallback = 0): number {
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function mapInventoryVehicle(id: string, raw: Record<string, unknown>): InventoryVehicle {
    return {
        featureDataVersion: asNumber(raw.featureDataVersion, 0),
        inventoryId: id,
        dealershipId: asString(raw.dealershipId, ''),
        source: 'inventory',
        vin: asString(raw.vin, id).toUpperCase(),
        year: asNumber(raw.year, 0),
        make: asString(raw.make),
        model: asString(raw.model),
        trim: asString(raw.trim),
        mileage: asOptionalString(raw.mileage),
        engine: asString(raw.engine),
        horsepower: asString(raw.horsepower),
        torque: asString(raw.torque),
        transmission: asString(raw.transmission),
        drivetrain: asString(raw.drivetrain),
        towingCapacity: asOptionalString(raw.towingCapacity),
        wheelSize: asString(raw.wheelSize),
        extColor: asString(raw.extColor),
        intColor: asString(raw.intColor),
        warranty: asString(raw.warranty),
        engineType: asString(raw.engineType),
        tankSize: asString(raw.tankSize),
        fuelGrade: asString(raw.fuelGrade),
        mpg: asString(raw.mpg),
        marketPrice: asString(raw.marketPrice),
        daysInStock: asNumber(raw.daysInStock, 0),
        similarInStock: asNumber(raw.similarInStock, 0),
        similarInArea: asNumber(raw.similarInArea, 0),
        imageUrl: asOptionalString(raw.imageUrl) ?? '',
        features: asStringArray(raw.features),
        featureCategories: typeof raw.featureCategories === 'object' && raw.featureCategories
            ? raw.featureCategories as CarDetails['featureCategories']
            : {
                performance: [],
                exterior: [],
                safety: [],
                convenience: [],
                techEntertainment: [],
                vehicleHistory: [],
            },
        similarCars: Array.isArray(raw.similarCars) ? raw.similarCars as CarDetails['similarCars'] : [],
        topComparisons: Array.isArray(raw.topComparisons) ? raw.topComparisons as CarDetails['topComparisons'] : [],
        marketStats: typeof raw.marketStats === 'object' && raw.marketStats ? raw.marketStats as CarDetails['marketStats'] : undefined,
        salesContent: typeof raw.salesContent === 'object' && raw.salesContent ? raw.salesContent as SalesContent : null,
        uploadedAt: toMillis(raw.uploadedAt),
        updatedAt: toMillis(raw.updatedAt),
    };
}

export async function getDealershipInventory(dealershipId: string): Promise<InventoryVehicle[]> {
    if (!isFirebaseConfigured || !dealershipId) {
        return [];
    }

    const db = requireDb();
    const snapshot = await getDocs(
        query(
            collection(db, 'dealerships', dealershipId, 'inventory'),
            orderBy('updatedAt', 'desc'),
            limit(150),
        ),
    );

    return snapshot.docs.map((docSnap) => mapInventoryVehicle(docSnap.id, docSnap.data()));
}

export async function getInventoryVehicleByVin(dealershipId: string, vin: string): Promise<InventoryVehicle | null> {
    if (!isFirebaseConfigured || !dealershipId || !vin) return null;

    const db = requireDb();
    const snap = await getDoc(doc(db, 'dealerships', dealershipId, 'inventory', vin.toUpperCase()));
    if (!snap.exists()) return null;

    return mapInventoryVehicle(snap.id, snap.data());
}

export async function getRecentInventoryUploads(dealershipId: string): Promise<InventoryUploadSummary[]> {
    if (!isFirebaseConfigured || !dealershipId) {
        return [];
    }

    const db = requireDb();
    const snapshot = await getDocs(
        query(
            collection(db, 'dealerships', dealershipId, 'inventoryUploads'),
            orderBy('createdAt', 'desc'),
            limit(6),
        ),
    );

    return snapshot.docs.map((docSnap) => {
        const raw = docSnap.data() as Record<string, unknown>;
        return {
            id: docSnap.id,
            fileName: asString(raw.fileName, 'Inventory Upload'),
            status: (raw.status as InventoryUploadSummary['status']) || 'queued',
            requestedCount: asNumber(raw.requestedCount, 0),
            acceptedCount: asNumber(raw.acceptedCount, 0),
            processedCount: asNumber(raw.processedCount, 0),
            successCount: asNumber(raw.successCount, 0),
            failureCount: asNumber(raw.failureCount, 0),
            createdAt: toMillis(raw.createdAt),
            completedAt: toMillis(raw.completedAt),
            progressMessage: asOptionalString(raw.progressMessage),
        };
    });
}
