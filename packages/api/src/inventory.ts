import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  type Firestore,
} from 'firebase/firestore'
import type { InventoryVehicle } from '@vinie/types'
import { mapInventoryVehicle } from '@vinie/logic'

export async function getDealershipInventory(
  db: Firestore,
  dealershipId: string,
): Promise<InventoryVehicle[]> {
  if (!dealershipId) return []
  const snapshot = await getDocs(
    query(
      collection(db, 'dealerships', dealershipId, 'inventory'),
      orderBy('updatedAt', 'desc'),
      limit(150),
    ),
  )
  return snapshot.docs.map((docSnap) => mapInventoryVehicle(docSnap.id, docSnap.data()))
}

export async function getInventoryVehicleByVin(
  db: Firestore,
  dealershipId: string,
  vin: string,
): Promise<InventoryVehicle | null> {
  if (!dealershipId || !vin) return null
  const normalizedVin = vin.trim().toUpperCase()
  const snap = await getDoc(
    doc(db, 'dealerships', dealershipId, 'inventory', normalizedVin),
  )
  if (!snap.exists()) return null
  return mapInventoryVehicle(snap.id, snap.data())
}
