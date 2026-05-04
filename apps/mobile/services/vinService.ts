import { decodeVinSummary } from "./nhtsaApi";
import { captureException } from "./monitoring";

const VIN_TRANSLITERATION: Record<string, number> = {
    A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
    J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
    S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
    "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
};

const VIN_WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

export const isVinFormatValid = (rawVin: string): boolean => {
    const vin = rawVin.trim().toUpperCase();
    if (vin.length !== 17) return false;
    if (/[^A-HJ-NPR-Z0-9]/.test(vin)) return false;
    return true;
};

export const isValidVin = (rawVin: string): boolean => {
    const vin = rawVin.trim().toUpperCase();
    if (!isVinFormatValid(vin)) return false;

    let sum = 0;
    for (let i = 0; i < vin.length; i++) {
        const value = VIN_TRANSLITERATION[vin[i]];
        if (value === undefined) return false;
        sum += value * VIN_WEIGHTS[i];
    }

    const computed = sum % 11;
    const expectedCheckDigit = vin[8];
    const computedCheckDigit = computed === 10 ? 'X' : String(computed);

    return expectedCheckDigit === computedCheckDigit;
};

export interface CarDetails {
    featureDataVersion?: number;
    vin: string;
    year: number;
    make: string;
    model: string;
    trim: string;
    mileage?: string;
    engine: string;
    horsepower: string;
    torque: string;
    transmission: string;
    drivetrain: string;
    towingCapacity?: string;
    wheelSize: string;
    extColor: string;
    intColor: string;
    warranty: string;
    engineType: string;
    tankSize: string;
    fuelGrade: string;
    mpg: string;
    marketPrice: string;
    daysInStock: number;
    similarInStock: number;
    similarInArea: number;
    imageUrl: string;
    features: string[];
    featureCategories?: {
        performance: Array<{ label: string; value: string }>;
        exterior: Array<{ label: string; value: string }>;
        safety: Array<{ label: string; value: string }>;
        convenience: Array<{ label: string; value: string }>;
        techEntertainment: Array<{ label: string; value: string }>;
        vehicleHistory: Array<{ label: string; value: string }>;
    };
    similarCars?: Array<{ title: string; location: string; price: string }>;
    topComparisons?: Array<{ name: string; advantages: string[] }>;
    marketStats?: {
        medianPrice: number;
        minPrice: number;
        maxPrice: number;
        avgMiles: number;
        activeCount: number;
        listingPrice: number;
    };
}

export interface MarketStats {
    medianPrice: number;
    minPrice: number;
    maxPrice: number;
    avgMiles: number;
    activeCount: number;
    listingPrice: number;
}

function isMeaningfulValue(value: string | number | undefined | null): boolean {
    if (value === undefined || value === null) return false;
    if (typeof value === 'number') return value > 0;

    const normalized = value.trim();
    return Boolean(normalized && normalized !== 'N/A' && normalized !== 'Unavailable');
}

export function hasDecodedVehicleIdentity(car: Partial<CarDetails> | null | undefined): boolean {
    return Boolean(
        car?.year &&
        car.year > 0 &&
        isMeaningfulValue(car?.make) &&
        isMeaningfulValue(car?.model)
    );
}

export function hasMeaningfulCarDetails(car: Partial<CarDetails> | null | undefined): boolean {
    if (!hasDecodedVehicleIdentity(car)) return false;

    if (Array.isArray(car?.features) && car.features.length > 0) {
        return true;
    }

    return [
        car?.trim,
        car?.engine,
        car?.drivetrain,
        car?.mpg,
        car?.marketPrice,
        car?.imageUrl,
        car?.mileage,
        car?.horsepower,
        car?.torque,
    ].some((value) => isMeaningfulValue(value));
}

// VIN position 10 (0-indexed: 9) encodes model year.
// Used as fallback when NHTSA returns 0.
function decodeYearFromVin(vin: string): number {
    const code = vin[9]?.toUpperCase();
    if (!code) return 0;
    const table: Record<string, number> = {
        'A': 2010, 'B': 2011, 'C': 2012, 'D': 2013, 'E': 2014,
        'F': 2015, 'G': 2016, 'H': 2017, 'J': 2018, 'K': 2019,
        'L': 2020, 'M': 2021, 'N': 2022, 'P': 2023, 'R': 2024,
        'S': 2025, 'T': 2026,
        '1': 2001, '2': 2002, '3': 2003, '4': 2004, '5': 2005,
        '6': 2006, '7': 2007, '8': 2008, '9': 2009, 'Y': 2000,
    };
    return table[code] ?? 0;
}

export const getCarDetails = async (vin: string): Promise<CarDetails> => {
    const canonicalVin = vin.trim().toUpperCase();
    if (!isVinFormatValid(canonicalVin)) {
        throw new Error('Invalid VIN');
    }

    const { httpsCallable } = await import('firebase/functions');
    const { isFirebaseConfigured, requireFunctions } = await import('./firebaseConfig');

    if (isFirebaseConfigured) {
        const callable = httpsCallable<
            { vin: string },
            { car: CarDetails }
        >(requireFunctions(), 'getCachedCarDetails');

        try {
            const result = await callable({ vin: canonicalVin });
            return result.data.car;
        } catch (error) {
            captureException(error, {
                tags: {
                    area: 'vin.get_car_details',
                    vin: canonicalVin,
                },
            });
            throw error;
        }
    }

    // Secret-backed enrichment now lives on Firebase Functions only.
    // Local fallback is intentionally free-only so API keys never belong in the app bundle.
    const nhtsa = await decodeVinSummary(canonicalVin).catch(() => null);
    const rawYear = nhtsa?.year ?? 0;
    const year = rawYear > 0 ? rawYear : decodeYearFromVin(canonicalVin);
    const make = nhtsa?.make ?? 'N/A';
    const model = nhtsa?.model ?? 'N/A';

    return {
        featureDataVersion: 0,
        vin: canonicalVin,
        year,
        make,
        model,
        trim: 'N/A',
        mileage: undefined,
        engine: nhtsa?.engine ?? 'N/A',
        horsepower: 'N/A',
        torque: 'N/A',
        transmission: 'N/A',
        drivetrain: nhtsa?.driveType ?? 'N/A',
        towingCapacity: 'N/A',
        wheelSize: 'N/A',
        extColor: 'N/A',
        intColor: 'N/A',
        warranty: 'N/A',
        engineType: nhtsa?.fuelType ?? 'N/A',
        tankSize: 'N/A',
        fuelGrade: nhtsa?.fuelType ?? 'N/A',
        mpg: 'N/A',
        marketPrice: 'N/A',
        daysInStock: 0,
        similarInStock: 0,
        similarInArea: 0,
        imageUrl: '',
        features: [],
        featureCategories: {
            performance: [],
            exterior: [],
            safety: [],
            convenience: [],
            techEntertainment: [],
            vehicleHistory: [],
        },
        similarCars: [],
        topComparisons: [],
        marketStats: undefined,
    };
};

export const getMarketStatsForVin = async (vin: string): Promise<MarketStats | undefined> => {
    const canonicalVin = vin.trim().toUpperCase();
    if (!isVinFormatValid(canonicalVin)) {
        throw new Error('Invalid VIN');
    }

    const { httpsCallable } = await import('firebase/functions');
    const { isFirebaseConfigured, requireFunctions } = await import('./firebaseConfig');

    if (!isFirebaseConfigured) {
        return undefined;
    }

    const callable = httpsCallable<
        { vin: string },
        { marketStats?: MarketStats }
    >(requireFunctions(), 'getCachedMarketStats');

    try {
        const result = await callable({ vin: canonicalVin });
        return result.data.marketStats;
    } catch (error) {
        captureException(error, {
            tags: {
                area: 'vin.get_market_stats',
                vin: canonicalVin,
            },
        });
        throw error;
    }
};
