import { Pressable, Text, View } from 'react-native'
import type { UiTheme } from './theme'

interface Option<T extends string> {
  label: string
  value: T
}

export interface SegmentedControlProps<T extends string> {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  theme: UiTheme
}

export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  theme,
}: SegmentedControlProps<T>) {
  return (
    <View
      className="flex-row gap-1 rounded-xl p-1"
      style={{
        backgroundColor: theme.surface,
        shadowColor: theme.shadowColor ?? '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 24,
        elevation: 2,
      }}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            className="h-9 flex-1 items-center justify-center rounded-[9px]"
            style={{
              backgroundColor: active ? theme.surfaceActive : 'transparent',
            }}
          >
            <Text
              className="text-[14px] font-medium"
              style={{
                color: active ? theme.surfaceActiveForeground : theme.textMuted,
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
