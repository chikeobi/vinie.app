'use client'

import Link from 'next/link'
import Image from 'next/image'
import { VehicleCard as SharedVehicleCard } from '@vinie/ui'
import type { Vehicle } from '@vinie/types'
import { dashboardUiTheme } from './uiTheme'

interface Props {
  vehicle: Vehicle
  scannedAt?: number
  showCustomerMode?: boolean
}

export default function VehicleCard({
  vehicle,
  scannedAt,
  showCustomerMode,
}: Props) {
  const imageSlot = vehicle.imageUrl ? (
    <div className="relative h-full w-full">
      <Image
        src={vehicle.imageUrl}
        alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
        fill
        className="object-cover"
        sizes="110px"
        unoptimized
      />
    </div>
  ) : undefined

  return (
    <Link href={`/vin/${vehicle.vin}`} className="block active:opacity-80 transition-opacity">
      <SharedVehicleCard
        vehicle={vehicle}
        scannedAt={scannedAt}
        showCustomerMode={showCustomerMode}
        imageSlot={imageSlot}
        theme={dashboardUiTheme}
      />
    </Link>
  )
}
