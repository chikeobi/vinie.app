'use client'

import type { ReactNode } from 'react'
import { PageHeader as SharedPageHeader } from '@vinie/ui'
import { dashboardUiTheme } from './uiTheme'

interface Props {
  title: string
  left?: ReactNode
  right?: ReactNode
}

export default function PageHeader({ title, left, right }: Props) {
  return (
    <SharedPageHeader
      title={title}
      left={left}
      right={right}
      theme={dashboardUiTheme}
    />
  )
}
