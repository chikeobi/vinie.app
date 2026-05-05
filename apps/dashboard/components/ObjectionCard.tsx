import { ObjectionCard as SharedObjectionCard } from '@vinie/ui'
import { dashboardUiTheme } from './uiTheme'

interface Props {
  objection: string
  response: string
}

export default function ObjectionCard({ objection, response }: Props) {
  return (
    <SharedObjectionCard
      objection={objection}
      response={response}
      theme={dashboardUiTheme}
    />
  )
}
