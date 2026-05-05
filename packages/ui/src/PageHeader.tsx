import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { UiTheme } from './theme'

export interface PageHeaderProps {
  title: string
  left?: ReactNode
  right?: ReactNode
  theme: UiTheme
  sticky?: boolean
  top?: number
  height?: number
}

export default function PageHeader({
  title,
  left,
  right,
  theme,
  sticky = true,
  top = 0,
  height = 60,
}: PageHeaderProps) {
  return (
    <View
      className="z-30 border-b"
      style={{
        height,
        backgroundColor: theme.background,
        borderColor: theme.border,
        ...(sticky ? ({ position: 'sticky', top } as any) : {}),
      }}
    >
      <View className="h-full flex-row items-center gap-3 px-4">
        <View className="w-10 shrink-0 items-start justify-center">{left}</View>
        <Text
          className="flex-1 text-center text-[17px] font-bold"
          style={{ color: theme.text }}
        >
          {title}
        </Text>
        <View className="w-10 shrink-0 items-end justify-center">{right}</View>
      </View>
    </View>
  )
}
