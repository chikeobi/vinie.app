import { httpsCallable } from 'firebase/functions';
import { isFirebaseConfigured, requireFunctions } from './firebaseConfig';

export interface SalesContent {
    highlights_rewritten: string[];
    market_angle: string;
    likely_objections: string[];
}

interface SalesContentRequest {
    vin: string;
    vehicle: {
        vin: string;
        year?: number;
        make?: string;
        model?: string;
        trim?: string;
        mileage?: string;
        engine?: string;
        horsepower?: string;
        torque?: string;
        transmission?: string;
        drivetrain?: string;
        mpg?: string;
        marketPrice?: string;
        daysInStock?: number;
        extColor?: string;
        intColor?: string;
        warranty?: string;
        features?: string[];
        marketStats?: {
            medianPrice: number;
            minPrice: number;
            maxPrice: number;
            avgMiles: number;
            activeCount: number;
            listingPrice: number;
        };
    };
}

export async function getSalesContent(vehicle: SalesContentRequest['vehicle']): Promise<SalesContent> {
    if (!isFirebaseConfigured) {
        throw new Error('Firebase is not configured for shared AI generation.');
    }

    if (!vehicle?.vin) {
        throw new Error('VIN is required for cached sales content.');
    }

    const callable = httpsCallable<
        SalesContentRequest,
        { salesContent: SalesContent }
    >(requireFunctions(), 'getCachedSalesContent');

    const result = await callable({
        vin: vehicle.vin,
        vehicle,
    });

    return result.data.salesContent;
}
