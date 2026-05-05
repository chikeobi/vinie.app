import { Text, View } from 'react-native'
import type { UiTheme } from './theme'

export interface ObjectionCardProps {
  objection: string
  response: string
  theme: UiTheme
}

export default function ObjectionCard({
  objection,
  response,
  theme,
}: ObjectionCardProps) {
  return (
    <View
      className="rounded-[14px] p-4"
      style={{
        backgroundColor: theme.surface,
        shadowColor: theme.shadowColor ?? '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 24,
        elevation: 2,
      }}
    >
      <Text
        className="text-[17px] font-bold leading-snug"
        style={{ color: theme.text }}
      >
        {objection}
      </Text>
      <Text
        className="mt-1.5 text-[14px] leading-relaxed"
        style={{ color: theme.textMuted }}
      >
        {response}
      </Text>
    </View>
  )
}
