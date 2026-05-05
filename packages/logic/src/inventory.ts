import type { InventoryVehicle, Vehicle } from '@vinie/types'

export function isMeaningfulValue(value: unknown): boolean {
  if (value === undefined || value === null) return false
  if (typeof value === 'number') return value > 0
  if (typeof value === 'string') {
    const normalized = value.trim()
    return Boolean(normalized && normalized !== 'N/A' && normalized !== 'Unavailable')
  }
  return false
}

export function hasDecodedVehicleIdentity(car: Partial<Vehicle> | null | undefined): boolean {
  return Boolean(
    car?.year &&
    car.year > 0 &&
    isMeaningfulValue(car?.make) &&
    isMeaningfulValue(car?.model),
  )
}

export function toMillis(value: unknown): number | undefined {
  if (!value) return undefined
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  if (typeof value === 'object') {
    const candidate = value as { toMillis?: () => number; seconds?: number }
    if (typeof candidate.toMillis === 'function') return candidate.toMillis()
    if (typeof candidate.seconds === 'number') return candidate.seconds * 1000
  }
  return undefined
}

export function asString(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  return trimmed || fallback
}

function asOptionalString(value: unknown): string | undefined {
  const s = asString(value)
  return s || undefined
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

export function mapInventoryVehicle(id: string, raw: Record<string, unknown>): InventoryVehicle {
  return {
    id,
    inventoryId: id,
    dealershipId: asString(raw.dealershipId, 'demo'),
    source: 'inventory',
    vin: asString(raw.vin, id).toUpperCase(),
    year: parseNumber(raw.year),
    make: asString(raw.make, 'N/A'),
    model: asString(raw.model, 'N/A'),
    trim: asOptionalString(raw.trim),
    mileage: parseNumber(raw.mileage),
    price: parseNumber((raw.marketPrice ?? raw.price) as unknown),
    daysOnLot: parseNumber((raw.daysInStock ?? raw.daysOnLot) as unknown),
    imageUrl: asOptionalString(raw.imageUrl),
    engine: asOptionalString(raw.engine),
    horsepower: asOptionalString(raw.horsepower),
    torque: asOptionalString(raw.torque),
    transmission: asOptionalString(raw.transmission),
    drivetrain: asOptionalString(raw.drivetrain),
    mpg: asOptionalString(raw.mpg),
    warranty: asOptionalString(raw.warranty),
    extColor: asOptionalString(raw.extColor),
    intColor: asOptionalString(raw.intColor),
    wheelSize: asOptionalString(raw.wheelSize),
    features: Array.isArray(raw.features)
      ? raw.features.filter((item): item is string => typeof item === 'string')
      : [],
    featureCategories:
      typeof raw.featureCategories === 'object' && raw.featureCategories
        ? (raw.featureCategories as Vehicle['featureCategories'])
        : undefined,
    marketStats:
      typeof raw.marketStats === 'object' && raw.marketStats
        ? (raw.marketStats as Vehicle['marketStats'])
        : undefined,
    similarCars: Array.isArray(raw.similarCars)
      ? (raw.similarCars as Vehicle['similarCars'])
      : undefined,
    salesContent:
      typeof raw.salesContent === 'object' && raw.salesContent
        ? (raw.salesContent as InventoryVehicle['salesContent'])
        : null,
    updatedAt: toMillis(raw.updatedAt),
    uploadedAt: toMillis(raw.uploadedAt),
  }
}
