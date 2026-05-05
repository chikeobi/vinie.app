import type { Vehicle, SalesContent } from './vehicle'

export interface ScanEvent {
  id: string
  vin: string
  vehicleId: string
  scannedAt: number
  userId: string
  dealershipId: string
}

export interface RecentVehicle extends Vehicle {
  scannedAt: number
}

export interface InventoryVehicle extends Vehicle {
  inventoryId: string
  source: 'inventory'
  uploadedAt?: number
  updatedAt?: number
  salesContent?: SalesContent | null
}

export interface InventoryUploadSummary {
  id: string
  fileName: string
  status: 'queued' | 'processing' | 'completed' | 'completed_with_errors' | 'failed'
  requestedCount: number
  acceptedCount: number
  processedCount: number
  successCount: number
  failureCount: number
  createdAt?: number
  completedAt?: number
  progressMessage?: string
}
