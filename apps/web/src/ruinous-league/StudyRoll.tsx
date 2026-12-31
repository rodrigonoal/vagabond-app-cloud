import Button from '@mui/material/Button'
import { useT } from '../sheet/language'
import type { PartyHero } from './party-save'

export function StudyRoll({ hero, edge, cost, roll }: {
  hero?: PartyHero; edge: number; cost?: string; roll: () => void
}) {
  const t = useT()
  const count = hero?.choices.tracking?.counters?.study
  if (!count || edge > 0 || edge < -1) return null
  return <Button onClick={roll}>
    {edge < 0 ? t('Cancelar Desvantagem', 'Cancel Hinder') : t('Obter Vantagem', 'Gain Favor')}
    {cost && ` · ${cost}`} · {t(`1 Dado de Estudo (de ${count})`, `1 Studied Die (of ${count})`)}
  </Button>
}
