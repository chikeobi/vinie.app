'use client'

import { BattleCard as SharedBattleCard } from '@vinie/ui'
import type { Vehicle } from '@vinie/types'
import { isAiBriefEnabled } from '@/lib/env'
import { dashboardUiTheme } from './uiTheme'

interface Props {
  vehicle: Vehicle
}

export default function BattleCard({ vehicle }: Props) {
  if (!isAiBriefEnabled) {
    return null
  }

  return (
    <SharedBattleCard
      vehicle={vehicle}
      theme={dashboardUiTheme}
      requestUrl="/api/battle-card"
      errorMessage="Unable to generate brief. Check your OpenAI API key."
      title="AI Sales Brief"
    />
  )
}
