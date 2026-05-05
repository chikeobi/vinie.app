import { decodeVinSummary } from "./nhtsaApi";
import { captureException } from "./monitoring";
import { isVinFormatValid, isValidVin, decodeYearFromVin } from "@vinie/logic";

export { isVinFormatValid, isValidVin, decodeYearFromVin };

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

    // Local fallback — API keys stay server-side.
    const nhtsa = await decodeVinSummary(canonicalVin).catch(() => null);
    const rawYear = nhtsa?.year ?? 0;
    const year = rawYear > 0 ? rawYear : decodeYearFromVin(canonicalVin);

    return {
        featureDataVersion: 0,
        vin: canonicalVin,
        year,
        make: nhtsa?.make ?? 'N/A',
        model: nhtsa?.model ?? 'N/A',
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
