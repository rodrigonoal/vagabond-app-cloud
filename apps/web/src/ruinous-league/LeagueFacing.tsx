import Button from '@mui/material/Button'
import { RotateCcw, RotateCw } from 'lucide-react'
import { gmFacingLabel, gmTokenFacing } from '@vagabond/domain/gm-facing'
import type { GmToken } from '@vagabond/domain/gm-table'
import { useLanguage, useT } from '../sheet/language'

export function LeagueFacing({ marker, enabled, turn }: { marker: GmToken; enabled: boolean; turn: (direction: -1 | 1) => void }) {
  const t = useT()
  const english = useLanguage() === 'en'
  return <div className="league-party-actions" role="group" aria-label={t('Orientação do herói', 'Hero facing')}>
    <Button size="small" variant="outlined" disabled={!enabled} aria-label={t('Virar à esquerda', 'Turn left')} title={t('Virar à esquerda', 'Turn left')} onClick={() => turn(-1)}><RotateCcw size={16} aria-hidden="true" /></Button>
    <span>{gmFacingLabel(gmTokenFacing(marker), english)}</span>
    <Button size="small" variant="outlined" disabled={!enabled} aria-label={t('Virar à direita', 'Turn right')} title={t('Virar à direita', 'Turn right')} onClick={() => turn(1)}><RotateCw size={16} aria-hidden="true" /></Button>
  </div>
}
