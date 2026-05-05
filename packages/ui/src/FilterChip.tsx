import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { UiTheme } from './theme'

export interface FilterChipProps {
  label: string
  icon?: ReactNode
  active: boolean
  onPress: () => void
  theme: UiTheme
}

export default function FilterChip({
  label,
  icon,
  active,
  onPress,
  theme,
}: FilterChipProps) {
  return (
    <Pressable
      onPress={onPress}
      className="h-10 w-full flex-row items-center justify-center gap-1.5 rounded-[14px] border px-3"
      style={{
        backgroundColor: active ? theme.surfaceActive : theme.surface,
        borderColor: active ? theme.surfaceActive : theme.border,
      }}
    >
      {icon ? <View className="h-3.5 w-3.5 items-center justify-center">{icon}</View> : null}
      <Text
        className="text-[14px] font-medium"
        style={{ color: active ? theme.surfaceActiveForeground : theme.text }}
      >
        {label}
      </Text>
    </Pressable>
  )
}
