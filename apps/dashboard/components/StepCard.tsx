import { StepCard as SharedStepCard } from '@vinie/ui'
import { dashboardUiTheme } from './uiTheme'

interface Props {
  number: number
  title: string
  description: string
}

export default function StepCard({ number, title, description }: Props) {
  return (
    <SharedStepCard
      number={number}
      title={title}
      description={description}
      theme={dashboardUiTheme}
    />
  )
}
