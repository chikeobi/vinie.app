'use client'

import { SegmentedControl as SharedSegmentedControl } from '@vinie/ui'
import { dashboardUiTheme } from './uiTheme'

interface Option<T extends string> {
  label: string
  value: T
}

interface Props<T extends string> {
  options: Option<T>[]
  value: T
  onChange: (v: T) => void
}

export default function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: Props<T>) {
  return (
    <SharedSegmentedControl
      options={options}
      value={value}
      onChange={onChange}
      theme={dashboardUiTheme}
    />
  )
}
