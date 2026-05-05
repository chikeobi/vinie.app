import { Text, View } from 'react-native'
import type { UiTheme } from './theme'

export interface StepCardProps {
  number: number
  title: string
  description: string
  theme: UiTheme
}

export default function StepCard({
  number,
  title,
  description,
  theme,
}: StepCardProps) {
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
        className="h-9 w-9 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: 'rgba(107,71,255,0.1)' }}
      >
        <Text
          className="text-[16px] font-bold"
          style={{ color: theme.accent }}
        >
          {number}
        </Text>
      </View>

      <View className="min-w-0 flex-1">
        <Text
          className="text-[17px] font-bold leading-snug"
          style={{ color: theme.text }}
        >
          {title}
        </Text>
        <Text
          className="mt-0.5 text-[14px] leading-relaxed"
          style={{ color: theme.textMuted }}
        >
          {description}
        </Text>
      </View>
    </View>
  )
}
