import { ActivityIndicator, TouchableOpacity, Text } from 'react-native'
import type { UiTheme } from './theme'

export interface ButtonProps {
  title: string
  onPress: () => void
  loading?: boolean
  disabled?: boolean
  variant?: 'primary' | 'secondary' | 'outline'
  theme: UiTheme
}

export default function Button({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  theme,
}: ButtonProps) {
  const backgroundColor =
    variant === 'primary' ? theme.accent : theme.surface
  const textColor =
    variant === 'primary' ? theme.accentForeground : theme.text
  const borderColor = variant === 'outline' ? theme.border : backgroundColor

  return (
    <TouchableOpacity
      className="min-h-11 self-stretch items-center justify-center rounded-[10px] px-4 py-3"
      style={{
        backgroundColor,
        borderColor,
        borderWidth: variant === 'outline' ? 1 : 0,
        opacity: loading || disabled ? 0.7 : 1,
      }}
      activeOpacity={0.85}
      onPress={onPress}
      disabled={loading || disabled}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text
          className="text-[14px] font-semibold leading-[18px]"
          style={{ color: textColor }}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  )
}
