import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { decodeYearFromVin, isValidVin } from '../../../packages/logic/src/vin.js'
import { FieldValue, db } from './firebase.js'
import { assertAdmin, requireAuth } from './helpers.js'

const MAX_UPLOAD_VINS = 100

interface InventoryUploadPayload {
  vins?: unknown
  fileName?: string
}

interface VehicleCacheRecord {
  details?: Record<string, unknown>
}

function normalizeVins(value: unknown): {
  acceptedVins: string[]
  invalidCount: number
  duplicateCount: number
} {
  if (!Array.isArray(value)) {
    throw new HttpsError('invalid-argument', 'vins must be an array.')
  }

  const seen = new Set<string>()
  const acceptedVins: string[] = []
  let invalidCount = 0
  let duplicateCount = 0

  for (const item of value) {
    if (typeof item !== 'string') {
      invalidCount += 1
      continue
    }

    const vin = item.trim().toUpperCase()
    if (!vin) {
      invalidCount += 1
      continue
    }
    if (!isValidVin(vin)) {
      invalidCount += 1
      continue
    }
    if (seen.has(vin)) {
      duplicateCount += 1
      continue
    }

    seen.add(vin)
    acceptedVins.push(vin)
  }

  return { acceptedVins, invalidCount, duplicateCount }
}

function placeholderVehicle(dealershipId: string, uploadId: string, vin: string) {
  const now = Date.now()
  return {
    vin,
    dealershipId,
    uploadId,
    source: 'inventory',
    year: decodeYearFromVin(vin),
    make: 'Unknown',
    model: 'Unknown',
    trim: '',
    mileage: 0,
    marketPrice: 0,
    daysInStock: 0,
    uploadedAt: now,
    updatedAt: now,
  }
}

function mergeCachedVehicle(
  base: ReturnType<typeof placeholderVehicle>,
  cache: VehicleCacheRecord | undefined,
) {
  const details = cache?.details
  if (!details || typeof details !== 'object') return base

  return {
    ...base,
    ...details,
    vin: typeof details.vin === 'string' ? details.vin.toUpperCase() : base.vin,
    dealershipId: base.dealershipId,
    uploadId: base.uploadId,
    source: 'inventory',
    uploadedAt: base.uploadedAt,
    updatedAt: Date.now(),
  }
}

export const submitInventoryUpload = onCall<InventoryUploadPayload>(async (request) => {
  const { auth } = requireAuth(request)
  const dealershipId = await assertAdmin(auth.uid)
  const { acceptedVins, invalidCount, duplicateCount } = normalizeVins(request.data.vins)

  if (acceptedVins.length === 0) {
    throw new HttpsError('invalid-argument', 'At least one valid VIN is required.')
  }
  if (acceptedVins.length > MAX_UPLOAD_VINS) {
    throw new HttpsError(
      'invalid-argument',
      `Uploads are limited to ${MAX_UPLOAD_VINS} unique VINs at a time.`,
    )
  }

  const uploadRef = db.collection('dealerships').doc(dealershipId).collection('inventoryUploads').doc()
  await uploadRef.set({
    fileName:
      typeof request.data.fileName === 'string' && request.data.fileName.trim()
        ? request.data.fileName.trim()
        : 'inventory-upload.csv',
    status: 'queued',
    requestedCount: Array.isArray(request.data.vins) ? request.data.vins.length : acceptedVins.length,
    acceptedCount: acceptedVins.length,
    processedCount: 0,
    successCount: 0,
    failureCount: 0,
    progressMessage: 'Upload queued.',
    vins: acceptedVins,
    errors: [],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    createdBy: auth.uid,
  })

  return {
    uploadId: uploadRef.id,
    acceptedCount: acceptedVins.length,
    invalidCount,
    duplicateCount,
  }
})

export const onInventoryUploadCreated = onDocumentCreated(
  'dealerships/{dealershipId}/inventoryUploads/{uploadId}',
  async (event) => {
    const snapshot = event.data
    if (!snapshot) return

    const data = snapshot.data()
    const vins = Array.isArray(data.vins)
      ? data.vins.filter((vin): vin is string => typeof vin === 'string')
      : []

    await snapshot.ref.update({
      status: 'processing',
      progressMessage: 'Importing inventory…',
      updatedAt: FieldValue.serverTimestamp(),
    })

    const inventoryCollection = snapshot.ref.parent.parent
      ?.collection('inventory')
    if (!inventoryCollection) {
      await snapshot.ref.update({
        status: 'failed',
        progressMessage: 'Could not resolve the target inventory collection.',
        updatedAt: FieldValue.serverTimestamp(),
      })
      return
    }

    let successCount = 0
    const errors: Array<{ vin: string; message: string }> = []

    for (const vin of vins) {
      try {
        const cachedDetailsSnap = await db.collection('vehicleCache').doc(vin).get()
        const cachedDetails = cachedDetailsSnap.exists
          ? (cachedDetailsSnap.data() as VehicleCacheRecord)
          : undefined
        const vehicle = mergeCachedVehicle(
          placeholderVehicle(event.params.dealershipId, event.params.uploadId, vin),
          cachedDetails,
        )
        await inventoryCollection.doc(vin).set(vehicle, { merge: true })
        successCount += 1
      } catch (error) {
        errors.push({
          vin,
          message: error instanceof Error ? error.message : 'Unknown inventory write failure.',
        })
      }
    }

    const failureCount = errors.length
    await snapshot.ref.update({
      status: failureCount > 0 ? 'completed_with_errors' : 'completed',
      processedCount: vins.length,
      successCount,
      failureCount,
      errors,
      progressMessage:
        failureCount > 0
          ? `Imported ${successCount} VINs with ${failureCount} error(s).`
          : `Imported ${successCount} VINs.`,
      completedAt: Date.now(),
      updatedAt: FieldValue.serverTimestamp(),
    })
  },
)
