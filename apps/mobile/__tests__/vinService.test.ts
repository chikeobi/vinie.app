import assert from 'node:assert/strict';
import test from 'node:test';

import { decodeVinSummary } from '../services/nhtsaApi.ts';
import { getCarDetails, hasDecodedVehicleIdentity, hasMeaningfulCarDetails, isValidVin, isVinFormatValid } from '../services/vinService.ts';

test('validates correct VIN strings', () => {
    assert.equal(isValidVin('1HGCM82633A004352'), true);
    assert.equal(isValidVin('5GZCZ43D13S812715'), true);
});

test('rejects invalid VIN strings', () => {
    assert.equal(isValidVin('INVALIDVIN123456'), false);
    assert.equal(isValidVin('1HGCM82633A00435X'), false);
    assert.equal(isValidVin(''), false);
    assert.equal(isValidVin('1HGCM82633A00435'), false);
});

test('accepts formatted VIN strings even when checksum fails', () => {
    assert.equal(isVinFormatValid('1HGCM82633A00435X'), true);
    assert.equal(isValidVin('1HGCM82633A00435X'), false);
});

test('throws for invalid VIN in getCarDetails', async () => {
    await assert.rejects(() => getCarDetails('INVALIDVIN123456'), /Invalid VIN/);
});

test('retries VIN decode with model year when the first NHTSA decode is incomplete', async () => {
    const originalFetch = global.fetch;
    const calls: string[] = [];

    global.fetch = (async (input: RequestInfo | URL) => {
        const url = String(input);
        calls.push(url);

        const isYearSpecific = url.includes('modelyear=2023');
        return {
            ok: true,
            status: 200,
            json: async () => ({
                Results: isYearSpecific
                    ? [
                        { Variable: 'Make', Value: 'TESLA' },
                        { Variable: 'Model', Value: 'Model X' },
                        { Variable: 'ModelYear', Value: '2023' },
                    ]
                    : [
                        { Variable: 'Make', Value: 'TESLA' },
                    ],
            }),
        } as Response;
    }) as typeof fetch;

    try {
        const summary = await decodeVinSummary('7SAXCBE61PF430732');
        assert.equal(summary.make, 'TESLA');
        assert.equal(summary.model, 'Model X');
        assert.equal(summary.year, 2023);
        assert.equal(calls.length, 2);
        assert.match(calls[1], /modelyear=2023/);
    } finally {
        global.fetch = originalFetch;
    }
});

test('recognizes incomplete versus meaningful car details', () => {
    assert.equal(hasDecodedVehicleIdentity({
        vin: '7SAXCBE61PF430732',
        year: 2023,
        make: 'TESLA',
        model: 'N/A',
    } as any), false);

    assert.equal(hasMeaningfulCarDetails({
        vin: '7SAXCBE61PF430732',
        year: 2023,
        make: 'TESLA',
        model: 'Model X',
        trim: 'Plaid',
        features: [],
    } as any), true);
});
