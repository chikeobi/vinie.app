import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { decodeYearFromVin, isValidVin } from '../../../packages/logic/src/vin.js'
import { FieldValue, db } from './firebase.js'
import { requireAuth } from './helpers.js'

interface VehicleLookupPayload {
  vin?: string
  radiusMiles?: number
}

interface SalesContentPayload {
  vin?: string
  vehicle?: Partial<{
    year: number
    make: string
    model: string
    trim?: string
    mileage?: number
    price?: number
    daysOnLot?: number
  }>
}

interface VehicleCacheRecord {
  details?: Record<string, unknown>
  marketStatsDetails?: Record<string, unknown>
  marketStats?: Record<string, unknown>
  salesContent?: {
    highlights_rewritten?: string[]
    market_angle?: string
    likely_objections?: string[]
  }
}

function normalizeVin(value: unknown): string {
  if (typeof value !== 'string') {
    throw new HttpsError('invalid-argument', 'A VIN is required.')
  }
  const vin = value.trim().toUpperCase()
  if (!isValidVin(vin)) {
    throw new HttpsError('invalid-argument', 'A valid 17-character VIN is required.')
  }
  return vin
}

function fallbackVehicle(vin: string) {
  return {
    vin,
    year: decodeYearFromVin(vin),
    make: 'Unknown',
    model: 'Unknown',
    trim: '',
    mileage: 0,
    marketPrice: 0,
    daysInStock: 0,
    imageUrl: undefined,
    features: [],
    similarCars: [],
  }
}

function buildSalesContent(
  vin: string,
  vehicle?: SalesContentPayload['vehicle'],
) {
  const title = [vehicle?.year, vehicle?.make, vehicle?.model].filter(Boolean).join(' ') || vin
  return {
    highlights_rewritten: [
      `${title} is ready for a clean, fact-first walkaround.`,
      'Use the VIN-backed details to anchor the conversation in confidence.',
      'Lead with condition, features, and the value story before discussing price.',
    ],
    market_angle:
      vehicle?.price && vehicle.price > 0
        ? `Position this vehicle around its listed price of $${vehicle.price}.`
        : 'Position this vehicle around its condition, desirability, and ready-to-sell story.',
    likely_objections: [
      'How does this compare with similar vehicles nearby?',
      'What features stand out most for the price?',
      'Has the vehicle been inspected and reconditioned?',
    ],
  }
}

export const getCachedCarDetails = onCall<VehicleLookupPayload>(async (request) => {
  requireAuth(request)
  const vin = normalizeVin(request.data.vin)

  const cacheRef = db.collection('vehicleCache').doc(vin)
  const cacheSnap = await cacheRef.get()
  const cached = cacheSnap.exists ? (cacheSnap.data() as VehicleCacheRecord) : undefined
  const details =
    cached?.details && typeof cached.details === 'object'
      ? cached.details
      : fallbackVehicle(vin)

  if (!cacheSnap.exists) {
    await cacheRef.set(
      {
        details,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
  }

  return { car: details }
})

export const getCachedMarketStats = onCall<VehicleLookupPayload>(async (request) => {
  requireAuth(request)
  const vin = normalizeVin(request.data.vin)

  const cacheSnap = await db.collection('vehicleCache').doc(vin).get()
  if (!cacheSnap.exists) {
    return { marketStats: undefined }
  }

  const cached = cacheSnap.data() as VehicleCacheRecord
  const marketStats =
    cached.marketStatsDetails && typeof cached.marketStatsDetails === 'object'
      ? cached.marketStatsDetails
      : cached.marketStats
  return { marketStats }
})

export const getCachedSalesContent = onCall<SalesContentPayload>(async (request) => {
  requireAuth(request)
  const vin = normalizeVin(request.data.vin)

  const cacheRef = db.collection('vehicleCache').doc(vin)
  const cacheSnap = await cacheRef.get()
  const cached = cacheSnap.exists ? (cacheSnap.data() as VehicleCacheRecord) : undefined
  const salesContent =
    cached?.salesContent && typeof cached.salesContent === 'object'
      ? cached.salesContent
      : buildSalesContent(vin, request.data.vehicle)

  if (!cached?.salesContent) {
    await cacheRef.set(
      {
        salesContent,
        salesContentCachedAt: Date.now(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
  }

  return { salesContent }
})
