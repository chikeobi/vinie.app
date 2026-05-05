import { httpsCallable, type Functions } from 'firebase/functions'
import type { Vehicle, SalesContent, MarketStats } from '@vinie/types'

interface RemoteCarDetails {
  vin: string
  year: number
  make: string
  model: string
  trim?: string
  mileage?: string | number
  engine?: string
  horsepower?: string
  torque?: string
  transmission?: string
  drivetrain?: string
  wheelSize?: string
  extColor?: string
  intColor?: string
  warranty?: string
  mpg?: string
  marketPrice?: string | number
  daysInStock?: number
  imageUrl?: string
  features?: string[]
  featureCategories?: Vehicle['featureCategories']
  marketStats?: MarketStats
  similarCars?: Vehicle['similarCars']
}

function parseNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const normalized = value.replace(/[^0-9.-]/g, '')
    const parsed = Number(normalized)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function toVehicle(details: RemoteCarDetails): Vehicle {
  return {
    id: details.vin,
    vin: details.vin.trim().toUpperCase(),
    year: details.year || 0,
    make: details.make || 'N/A',
    model: details.model || 'N/A',
    trim: details.trim,
    mileage: parseNumber(details.mileage),
    price: parseNumber(details.marketPrice),
    daysOnLot: details.daysInStock || 0,
    imageUrl: details.imageUrl,
    dealershipId: 'market',
    engine: details.engine,
    horsepower: details.horsepower,
    torque: details.torque,
    transmission: details.transmission,
    drivetrain: details.drivetrain,
    mpg: details.mpg,
    warranty: details.warranty,
    extColor: details.extColor,
    intColor: details.intColor,
    wheelSize: details.wheelSize,
    features: details.features || [],
    featureCategories: details.featureCategories,
    marketStats: details.marketStats,
    similarCars: details.similarCars,
  }
}

export async function getCarDetails(
  functions: Functions,
  vin: string,
  radiusMiles?: number,
): Promise<Vehicle> {
  const normalizedVin = vin.trim().toUpperCase()
  const callable = httpsCallable<
    { vin: string; radiusMiles?: number },
    { car: RemoteCarDetails }
  >(functions, 'getCachedCarDetails')
  const result = await callable({
    vin: normalizedVin,
    ...(radiusMiles ? { radiusMiles } : {}),
  })
  return toVehicle(result.data.car)
}

export async function getSalesContent(
  functions: Functions,
  vin: string,
  vehicle: Partial<Vehicle>,
): Promise<SalesContent> {
  const callable = httpsCallable<
    { vin: string; vehicle: Partial<Vehicle> },
    { salesContent: SalesContent }
  >(functions, 'getCachedSalesContent')
  const result = await callable({ vin: vin.trim().toUpperCase(), vehicle })
  return result.data.salesContent
}

export async function getMarketStats(
  functions: Functions,
  vin: string,
): Promise<MarketStats | undefined> {
  const callable = httpsCallable<{ vin: string }, { marketStats?: MarketStats }>(
    functions,
    'getCachedMarketStats',
  )
  const result = await callable({ vin: vin.trim().toUpperCase() })
  return result.data.marketStats
}
