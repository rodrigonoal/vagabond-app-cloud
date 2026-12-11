import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import useMediaQuery from '@mui/material/useMediaQuery'
import { gmCompactQuery } from './gm-compact'
import { titleCase } from '@vagabond/rulebook/editorial-names'
import { X } from 'lucide-react'
import { useLanguage, useT } from './language'
import { ClickOnlyHelp } from './HelperText'

export function PlayDialog({ title, open, onClose, wide, keepMounted, footer, children, className, focusClose = true, describedBy, mechanic, critical }: {
  title: string; open: boolean; onClose: () => void; wide?: boolean; keepMounted?: boolean; children: ReactNode; footer?: ReactNode; className?: string
  focusClose?: boolean; describedBy?: string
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
  const [visibleViewport, setVisibleViewport] = useState<{ height: number; top: number }>()
  useEffect(() => {
    const viewport = window.visualViewport
    if (!fullScreen || !open || !viewport) return
    const measure = () => setVisibleViewport(viewport.scale === 1 && viewport.height < window.innerHeight - 1
      ? { height: viewport.height, top: viewport.offsetTop } : undefined)
    measure()
    viewport.addEventListener('resize', measure)
    viewport.addEventListener('scroll', measure)
    return () => {
      viewport.removeEventListener('resize', measure)
      viewport.removeEventListener('scroll', measure)
    }
  }, [fullScreen, open])
  return <Dialog open={open} onClose={onClose} aria-labelledby={titleId} aria-describedby={describedBy}
    fullScreen={fullScreen} fullWidth maxWidth={wide ? 'sm' : 'xs'} keepMounted={keepMounted}
    slotProps={fullScreen && visibleViewport ? { paper: { style: {
      height: visibleViewport.height, maxHeight: visibleViewport.height, marginTop: visibleViewport.top,
    } } } : undefined}
    className={className ? `play-dialog ${className}` : 'play-dialog'} data-mechanic={mechanic} data-critical={critical || undefined}>
    <DialogTitle id={`${titleId}-header`} component="div" className="play-dialog-heading">
      <h2 id={titleId}>{titleCase(title, english)}</h2>
      <button type="button" className="icon-action" aria-label={t('Fechar', 'Close')} onClick={onClose} autoFocus={focusClose}>
        <X size={20} aria-hidden="true" />
      </button>
    </DialogTitle>
    <ClickOnlyHelp enabled={false}>
      <DialogContent dividers>{children}</DialogContent>
      {footer && <DialogActions>{footer}</DialogActions>}
    </ClickOnlyHelp>
  </Dialog>
}
