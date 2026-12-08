import { useId } from 'react'
import type { ReactNode } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { X } from 'lucide-react'
import { useLanguage, useT } from './language'

export function PlayDialog({ title, open, onClose, wide, keepMounted, footer, className, children }: {
  title: string; open: boolean; onClose: () => void; wide?: boolean; keepMounted?: boolean; className?: string; children: ReactNode; footer?: ReactNode
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const titleId = useId()
  return <Dialog open={open} onClose={onClose} aria-labelledby={titleId}
    fullWidth maxWidth={wide ? 'sm' : 'xs'} keepMounted={keepMounted} className={className ? 'play-dialog ' + className : 'play-dialog'}>
    <DialogTitle id={`${titleId}-header`} component="div" className="play-dialog-heading">
      <h2 id={titleId}>{titleCase(title, english)}</h2>
      <button type="button" className="icon-action" aria-label={t('Fechar', 'Close')} onClick={onClose} autoFocus>
        <X size={20} aria-hidden="true" />
      </button>
    </DialogTitle>
    <DialogContent dividers>{children}</DialogContent>
    {footer && <DialogActions>{footer}</DialogActions>}
  </Dialog>
}
