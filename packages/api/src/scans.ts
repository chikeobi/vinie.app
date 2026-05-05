import {
  addDoc,
  collection,
  deleteDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  type Firestore,
} from 'firebase/firestore'
import type { RecentVehicle, ScanEvent, Vehicle } from '@vinie/types'
import { getDealershipInventory } from './inventory'

interface RecentScanOptions {
  userId?: string
}

export interface ScanVehicleSnapshot {
  id: string
  vin: string
  year: number
  make: string
  model: string
  trim?: string
  mileage: number
  price: number
  daysOnLot: number
  imageUrl?: string
  dealershipId: string
  engine?: string
  horsepower?: string
  torque?: string
  transmission?: string
  drivetrain?: string
  mpg?: string
  warranty?: string
  extColor?: string
  intColor?: string
  wheelSize?: string
  features?: string[]
  featureCategories?: Vehicle['featureCategories']
  marketStats?: Vehicle['marketStats']
  similarCars?: Vehicle['similarCars']
}

interface StoredScanEvent extends ScanEvent {
  vehicle?: ScanVehicleSnapshot
}

function isScanVehicleSnapshot(value: unknown): value is ScanVehicleSnapshot {
  return Boolean(
    value &&
    typeof value === 'object' &&
    typeof (value as ScanVehicleSnapshot).id === 'string' &&
    typeof (value as ScanVehicleSnapshot).vin === 'string',
  )
}

export async function logScanEvent(
  db: Firestore,
  vin: string,
  vehicleId: string,
  userId: string,
  dealershipId: string,
  scannedAt = Date.now(),
  vehicle?: ScanVehicleSnapshot,
): Promise<void> {
  await addDoc(collection(db, 'scans'), {
    vin,
    vehicleId,
    userId,
    dealershipId,
    scannedAt,
    ...(vehicle ? { vehicle } : {}),
    createdAt: serverTimestamp(),
  })
}

export async function getRecentScans(
  db: Firestore,
  dealershipId: string,
  options?: RecentScanOptions,
): Promise<RecentVehicle[]> {
  if (!dealershipId) return []

  const constraints = [
    where('dealershipId', '==', dealershipId),
    orderBy('scannedAt', 'desc'),
    limit(50),
  ] as const
  const scanQuery = options?.userId
    ? query(
        collection(db, 'scans'),
        where('userId', '==', options.userId),
        ...constraints,
      )
    : query(collection(db, 'scans'), ...constraints)
  const scanSnaps = await getDocs(scanQuery)
  if (scanSnaps.empty) return []

  const inventory = await getDealershipInventory(db, dealershipId)
  const byVin = new Map(inventory.map((v) => [v.vin, v]))
  const seenVins = new Set<string>()

  const recents: RecentVehicle[] = []
  for (const scanDoc of scanSnaps.docs) {
    const scan = scanDoc.data() as StoredScanEvent
    if (seenVins.has(scan.vin)) continue
    const vehicle = byVin.get(scan.vin)
    if (vehicle) {
      recents.push({ ...vehicle, scannedAt: scan.scannedAt })
      seenVins.add(scan.vin)
      continue
    }

    if (isScanVehicleSnapshot(scan.vehicle)) {
      recents.push({ ...scan.vehicle, scannedAt: scan.scannedAt })
      seenVins.add(scan.vin)
    }
  }
  return recents
}

export async function deleteRecentScan(
  db: Firestore,
  vin: string,
  dealershipId: string,
  options?: RecentScanOptions,
): Promise<void> {
  if (!vin || !dealershipId) return

  const constraints = [
    where('vin', '==', vin),
    where('dealershipId', '==', dealershipId),
  ] as const
  const scanQuery = options?.userId
    ? query(collection(db, 'scans'), where('userId', '==', options.userId), ...constraints)
    : query(collection(db, 'scans'), ...constraints)
  const snaps = await getDocs(scanQuery)
  await Promise.all(snaps.docs.map((d) => deleteDoc(d.ref)))
}
