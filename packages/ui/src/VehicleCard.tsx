import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { Vehicle } from '@vinie/types'
import type { UiTheme } from './theme'

export interface VehicleCardProps {
  vehicle: Vehicle
  scannedAt?: number
  showCustomerMode?: boolean
  imageSlot?: ReactNode
  theme: UiTheme
}

function formatPrice(value: number) {
  return '$' + value.toLocaleString('en-US')
}

function formatMileage(value: number) {
  return value.toLocaleString('en-US') + ' mi'
}

function timeAgo(ts: number) {
  const diff = Date.now() - ts
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export default function VehicleCard({
  vehicle,
  scannedAt,
  showCustomerMode = false,
  imageSlot,
  theme,
}: VehicleCardProps) {
  return (
    <View
      className="flex-row gap-3 rounded-[14px] p-4"
      style={{
        backgroundColor: theme.surface,
        shadowColor: theme.shadowColor ?? '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 24,
        elevation: 2,
      }}
    >
      <View
        className="h-[82px] w-[110px] shrink-0 overflow-hidden rounded-[10px]"
        style={{ backgroundColor: theme.surfaceMuted }}
      >
        {imageSlot ? (
          imageSlot
        ) : (
          <View className="h-full w-full items-center justify-center">
            <Text className="text-xs" style={{ color: theme.textMuted }}>
              No photo
            </Text>
          </View>
        )}
      </View>

      <View className="min-w-0 flex-1 justify-between">
        <View className="flex-row items-start justify-between gap-1">
          <Text
            numberOfLines={1}
            className="flex-1 text-[17px] font-bold leading-tight"
            style={{ color: theme.text }}
          >
            {vehicle.year} {vehicle.make} {vehicle.model}
          </Text>
          {typeof scannedAt === 'number' ? (
            <Text
              className="mt-0.5 shrink-0 text-[12px]"
              style={{ color: theme.textMuted }}
            >
              {timeAgo(scannedAt)}
            </Text>
          ) : null}
        </View>

        {vehicle.mileage > 0 ? (
          <Text className="text-[14px]" style={{ color: theme.textMuted }}>
            {formatMileage(vehicle.mileage)}
          </Text>
        ) : null}

        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-[18px] font-bold" style={{ color: theme.text }}>
            {formatPrice(vehicle.price)}
          </Text>
          {!showCustomerMode ? (
            <Text
              className="text-[14px] font-semibold"
              style={{ color: theme.warning }}
            >
              {vehicle.daysOnLot}d on lot
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  )
}
