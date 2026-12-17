import { useId } from 'react'
import type { ReactNode } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useDialogViewport } from './dialog-viewport'
import { gmCompactQuery } from './gm-compact'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { X } from 'lucide-react'
import { useLanguage, useT } from './language'
import { ClickOnlyHelp } from './HelperText'
import { ToastRegion } from './Toast'

export function PlayDialog({ title, open, onClose, wide, keepMounted, headingActions, footer, children, className, focusClose = true, describedBy, mechanic, critical, onEscape }: {
  title: string; open: boolean; onClose: () => void; wide?: boolean; keepMounted?: boolean; children: ReactNode; footer?: ReactNode; className?: string
  focusClose?: boolean; describedBy?: string; onEscape?: () => void
  headingActions?: ReactNode
  /** Mechanic this dialog controls, so it can share that mechanic's visual identity. */
  mechanic?: 'magic' | 'hex' | 'mark' | 'focus' | 'craft' | 'wild' | 'virtuoso'
  /** Destructive or irreversible confirmations get a localized critical treatment. */
  critical?: boolean
}) {
  const t = useT()
  const english = useLanguage() === 'en'
  const titleId = useId()
  const compact = useMediaQuery(gmCompactQuery)
  const fullScreen = compact && !!wide
  const viewportStyle = useDialogViewport(compact && open)
  return <Dialog open={open} onClose={(_, reason) => (reason === 'escapeKeyDown' && onEscape ? onEscape : onClose)()} aria-labelledby={titleId} aria-describedby={describedBy}
    fullScreen={fullScreen} fullWidth maxWidth={wide ? 'sm' : 'xs'} keepMounted={keepMounted}
    style={viewportStyle} data-compact={compact || undefined}
    className={className ? `play-dialog ${className}` : 'play-dialog'} data-mechanic={mechanic} data-critical={critical || undefined}>
    <DialogTitle id={`${titleId}-header`} component="div" className="play-dialog-heading">
      <h2 id={titleId}>{titleCase(title, english)}</h2>
      {headingActions}
      <button type="button" className="icon-action" aria-label={t('Fechar', 'Close')} onClick={onClose} autoFocus={focusClose}>
        <X size={20} aria-hidden="true" />
      </button>
    </DialogTitle>
    <ToastRegion><ClickOnlyHelp enabled={false}>
      <DialogContent dividers>{children}</DialogContent>
      {footer && <DialogActions>{footer}</DialogActions>}
    </ClickOnlyHelp></ToastRegion>
  </Dialog>
}
