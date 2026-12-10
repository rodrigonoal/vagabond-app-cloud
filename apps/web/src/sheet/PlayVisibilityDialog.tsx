import type { ReactNode } from 'react'
import Button from '@mui/material/Button'
import { useT } from './language'
import { PlayDialog } from './PlayDialog'

export function PlayVisibilityDialog({ title, open, onClose, items, onToggle, footer }: {
  title: string; open: boolean; onClose: () => void; footer?: ReactNode
  items: readonly { id: string; name: string; hidden: boolean }[]
  onToggle: (id: string) => void
}) {
  const t = useT()
  return <PlayDialog title={title} open={open} onClose={onClose} footer={footer}>
    <ul className="play-item-visibility">
      {items.map(({ id, name, hidden }) => <li key={id}>
        <span>{name}</span>
        <Button size="small" aria-label={hidden ? t(`Mostrar ${name}`, `Show ${name}`) : t(`Ocultar ${name}`, `Hide ${name}`)}
          onClick={() => onToggle(id)}>{hidden ? t('Mostrar', 'Show') : t('Ocultar', 'Hide')}</Button>
      </li>)}
    </ul>
  </PlayDialog>
}
