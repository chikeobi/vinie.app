'use client'

import type { ReactNode } from 'react'
import { FilterChip as SharedFilterChip } from '@vinie/ui'
import { dashboardUiTheme } from './uiTheme'

interface Props {
  label: string
  icon?: ReactNode
  active: boolean
  onClick: () => void
}

export default function FilterChip({ label, icon, active, onClick }: Props) {
  return (
    <SharedFilterChip
      label={label}
      icon={icon}
      active={active}
      onPress={onClick}
      theme={dashboardUiTheme}
    />
  )
}
