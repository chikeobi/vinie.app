const BASE_URL = 'https://vpic.nhtsa.dot.gov/api/vehicles';

export type NhtsaVariable = {
    Variable: string;
    VariableId: number;
    Value: string | null;
};

export type DecodedVinSummary = {
    vin: string;
    make?: string;
    model?: string;
    year?: number;
    bodyClass?: string;
    driveType?: string;
    engine?: string;
    fuelType?: string;
};

const variableMap: Record<string, keyof DecodedVinSummary | 'engineParts'> = {
    Make: 'make',
    Model: 'model',
    ModelYear: 'year',
    BodyClass: 'bodyClass',
    'Drive Type': 'driveType',
    FuelTypePrimary: 'fuelType',
    FuelTypeSecondary: 'fuelType',
    'Engine Model': 'engineParts',
    'Engine Manufacturer': 'engineParts',
    'Engine Displacement (L)': 'engineParts',
    'Engine Number of Cylinders': 'engineParts',
};

const MAX_RETRY_ATTEMPTS = 3;
const RETRY_DELAY_MS = 400;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function decodeYearFromVin(vin: string): number {
    const code = vin[9]?.toUpperCase();
    if (!code) return 0;

    const table: Record<string, number> = {
        A: 2010, B: 2011, C: 2012, D: 2013, E: 2014,
        F: 2015, G: 2016, H: 2017, J: 2018, K: 2019,
        L: 2020, M: 2021, N: 2022, P: 2023, R: 2024,
        S: 2025, T: 2026,
        "1": 2001, "2": 2002, "3": 2003, "4": 2004, "5": 2005,
        "6": 2006, "7": 2007, "8": 2008, "9": 2009, Y: 2000,
    };

    return table[code] ?? 0;
}

function hasDecodedIdentity(summary: Partial<DecodedVinSummary> | null | undefined): boolean {
    return Boolean(
        summary?.year &&
        summary.year > 0 &&
        summary?.make &&
        summary.make !== 'N/A' &&
        summary?.model &&
        summary.model !== 'N/A'
    );
}

function mergeDecodedSummary(
    preferred: Partial<DecodedVinSummary> | null | undefined,
    fallback: Partial<DecodedVinSummary> | null | undefined,
    vin: string,
): DecodedVinSummary {
    return {
        vin,
        year: preferred?.year ?? fallback?.year,
        make: preferred?.make ?? fallback?.make,
        model: preferred?.model ?? fallback?.model,
        bodyClass: preferred?.bodyClass ?? fallback?.bodyClass,
        driveType: preferred?.driveType ?? fallback?.driveType,
        engine: preferred?.engine ?? fallback?.engine,
        fuelType: preferred?.fuelType ?? fallback?.fuelType,
    };
}

function buildSummary(vin: string, results: NhtsaVariable[]): DecodedVinSummary {
    const summary: DecodedVinSummary = { vin };
    const engineParts: string[] = [];

    results.forEach(item => {
        const key = variableMap[item.Variable];
        if (!key) return;
        const value = item.Value ?? undefined;
        if (!value) return;

        if (key === 'engineParts') {
            engineParts.push(value);
            return;
        }

        if (key === 'year') {
            const parsed = parseInt(value, 10);
            if (!Number.isNaN(parsed)) summary.year = parsed;
            return;
        }

        summary[key] = value as any;
    });

    if (engineParts.length) {
        summary.engine = engineParts.join(' • ');
    }

    return summary;
}

export async function decodeVinRaw(vin: string, modelYear?: number): Promise<NhtsaVariable[]> {
    const url = `${BASE_URL}/DecodeVin/${encodeURIComponent(vin)}?format=json${modelYear ? `&modelyear=${modelYear}` : ''}`;

    let attempt = 0;
    while (attempt < MAX_RETRY_ATTEMPTS) {
        try {
            const resp = await fetch(url);
            if (resp.status === 503 || resp.status === 502) {
                throw new Error('NHTSA_MAINTENANCE');
            }
            if (!resp.ok) {
                throw new Error(`NHTSA decode failed with status ${resp.status}`);
            }
            const json = await resp.json();
            if (!Array.isArray(json?.Results)) {
                throw new Error('NHTSA_MAINTENANCE');
            }
            return json.Results as NhtsaVariable[];
        } catch (error) {
            attempt += 1;
            if (attempt >= MAX_RETRY_ATTEMPTS) {
                throw error;
            }
            await sleep(RETRY_DELAY_MS * attempt);
        }
    }

    throw new Error('NHTSA decode failed after retries');
}

export async function decodeVinSummary(vin: string, modelYear?: number): Promise<DecodedVinSummary> {
    const summary = buildSummary(vin, await decodeVinRaw(vin, modelYear));
    if (modelYear || hasDecodedIdentity(summary)) {
        return summary;
    }

    const fallbackYear = decodeYearFromVin(vin);
    if (!fallbackYear || fallbackYear === summary.year) {
        return summary;
    }

    try {
        const yearSpecific = buildSummary(vin, await decodeVinRaw(vin, fallbackYear));
        return mergeDecodedSummary(yearSpecific, summary, vin);
    } catch {
        return summary;
    }
}
