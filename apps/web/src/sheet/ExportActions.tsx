import { useId, useState } from 'react'
import Button from '@mui/material/Button'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { Clock3, Download } from 'lucide-react'
import type { SheetFormat } from '../export/sheet'
import { useT } from './language'

export function ExportActions({ ready, backupReady, onExport }: { ready: boolean; backupReady: boolean; onExport: (format: SheetFormat) => Promise<void> }) {
  const t = useT()
  const menuId = useId()
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [exporting, setExporting] = useState(false)
  const requirement = t('Conclua as pendências da ficha para exportar.', 'Complete the outstanding choices to export the sheet.')
  const chooseFormat = async (format: SheetFormat) => {
    setAnchor(null)
    setExporting(true)
    try { await onExport(format) } finally { setExporting(false) }
  }

  return <>
    <Button type="button" variant="outlined" disabled={!backupReady} aria-disabled={exporting || undefined} aria-busy={exporting || undefined}
      aria-haspopup="menu" aria-expanded={Boolean(anchor)} aria-describedby={!backupReady ? `${menuId}-requirement` : undefined}
      aria-controls={anchor ? menuId : undefined} onClick={(event) => { if (!exporting) setAnchor(event.currentTarget) }}
      startIcon={exporting ? <Clock3 size={17} aria-hidden="true" /> : <Download size={17} aria-hidden="true" />}>
      {t('Exportar ficha', 'Export sheet')}
    </Button>
    {!backupReady && <small id={`${menuId}-requirement`} className="quiet sheet-files-note">{requirement}</small>}
    <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)}
      slotProps={{ list: { id: menuId, 'aria-label': t('Formatos de exportação', 'Export formats') } }}>
      <MenuItem disabled={!ready} onClick={() => chooseFormat('pdf')}>PDF (.pdf)</MenuItem>
      <MenuItem onClick={() => chooseFormat('json')}>JSON (.json)</MenuItem>
      <MenuItem disabled={!ready} onClick={() => chooseFormat('md')}>Markdown (.md)</MenuItem>
    </Menu>
  </>
}
