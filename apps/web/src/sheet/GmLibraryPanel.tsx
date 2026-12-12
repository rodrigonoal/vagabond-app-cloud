import { useId } from 'react'
import type { ReactNode } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import useMediaQuery from '@mui/material/useMediaQuery'
import { X } from 'lucide-react'
import { useDialogViewport } from './dialog-viewport'
import { gmCompactQuery } from './gm-compact'
import { useT } from './language'

export function GmLibraryPanel({ title, close, children, catalog }: { title?: string; catalog: string; close: () => void; children: ReactNode }) {
  const t = useT()
  const heading = useId()
  const fullScreen = useMediaQuery(gmCompactQuery)
  const viewportStyle = useDialogViewport(fullScreen && Boolean(title))
  return <Dialog open={Boolean(title)} fullScreen={fullScreen} onClose={close} aria-labelledby={heading}
    style={viewportStyle} className="reference-dialog gm-library-dialog" data-editorial-catalog={catalog}>
    <DialogTitle component="div" id={`${heading}-header`} className="reference-dialog-title">
      <h2 id={heading}>{title}</h2>
      <button key={title} type="button" className="icon-action" aria-label={t('Fechar descrição', 'Close description')} autoFocus onClick={close}>
        <X size={21} aria-hidden="true" />
      </button>
    </DialogTitle>
    <DialogContent dividers key={title}>{children}</DialogContent>
  </Dialog>
}
