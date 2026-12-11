import type { ReactNode } from 'react'
import IconButton from '@mui/material/IconButton'
import { Eye, EyeOff } from 'lucide-react'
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
      {items.map(({ id, name, hidden }) => <li key={id} data-hidden={hidden || undefined}>
        <span>{name}</span>
        <IconButton size="small" className="play-visibility-toggle"
          aria-label={hidden ? t(`Mostrar ${name}`, `Show ${name}`) : t(`Ocultar ${name}`, `Hide ${name}`)}
          onClick={() => onToggle(id)}>
          {hidden ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </IconButton>
      </li>)}
    </ul>
  </PlayDialog>
}
