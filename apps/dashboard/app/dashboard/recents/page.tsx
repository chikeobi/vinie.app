'use client'

import { useEffect, useState } from 'react'
import { getRecentScans, deleteRecentScan } from '@vinie/api'
import type { RecentVehicle } from '@vinie/types'
import { getFirebaseDb } from '@/lib/firebase'
import { useAuth } from '@/context/AuthContext'
import { useCustomerMode } from '@/context/CustomerModeContext'
import PageHeader from '@/components/PageHeader'
import VehicleCard from '@/components/VehicleCard'
import SwipeableCard from '@/components/SwipeableCard'

export default function RecentsPage() {
  const { currentDealershipId } = useAuth()
  const { customerMode } = useCustomerMode()
  const [vehicles, setVehicles] = useState<RecentVehicle[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!currentDealershipId) {
      setVehicles([])
      setLoading(false)
      return
    }

    setLoading(true)
    getRecentScans(getFirebaseDb(), currentDealershipId)
      .then((v) => {
        setVehicles(v.slice(0, 5))
      })
      .catch(() => {
        setVehicles([])
      })
      .finally(() => {
        setLoading(false)
      })
  }, [currentDealershipId])

  async function handleDelete(vin: string) {
    setVehicles((prev) => prev.filter((vehicle) => vehicle.vin !== vin))
    await deleteRecentScan(getFirebaseDb(), vin, currentDealershipId)
  }

  return (
    <div>
      <PageHeader title="Recents" />

      <div className="px-4 pt-4">
        <p
          className="text-[11px] font-semibold uppercase tracking-wider mb-3"
          style={{ color: 'var(--text-secondary)' }}
        >
          Last 5 Scanned Vehicles
        </p>

        <div className="space-y-3">
          {loading
            ? [1, 2, 3].map((i) => (
                <div key={i} className="h-[106px] rounded-[var(--radius-card)] animate-pulse" style={{ backgroundColor: 'var(--card)' }} />
              ))
            : vehicles.length === 0
              ? (
                <div className="py-16 text-center">
                  <p className="text-(--text-secondary) text-[15px]">No recent scans</p>
                  <p className="text-[13px] text-(--text-secondary) mt-1">Scan a VIN barcode to get started</p>
                </div>
              )
              : vehicles.map((v) => (
                  <SwipeableCard key={v.vin} onDelete={() => handleDelete(v.vin)}>
                    <VehicleCard vehicle={v} scannedAt={v.scannedAt} showCustomerMode={customerMode} />
                  </SwipeableCard>
                ))}
        </div>
      </div>
    </div>
  )
}
