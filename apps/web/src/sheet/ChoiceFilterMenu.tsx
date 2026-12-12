import type { ReactNode } from 'react'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { Check } from 'lucide-react'

export function ChoiceFilterMenu({ id, label, anchor, onClose, children, doneLabel }: {
  id: string; label?: string; anchor?: HTMLElement | null; onClose: () => void; children: ReactNode; doneLabel?: string
}) {
  return <Menu open={Boolean(anchor)} anchorEl={anchor} onClose={onClose} marginThreshold={8} disableScrollLock
    slotProps={{ paper: { className: 'choice-popup' }, list: { id, 'aria-label': label } }}>
    {children}
    {doneLabel && <MenuItem className="choice-filter-done" onClick={onClose}>{doneLabel}</MenuItem>}
  </Menu>
}

export function ChoiceFilterOption({ checked, onClick, icon, count, children, ...props }: {
  checked: boolean; onClick: () => void; icon?: ReactNode; count?: number; children: ReactNode
}) {
  return <MenuItem {...props} className="choice-filter-option" role="menuitemcheckbox" aria-checked={checked} onClick={onClick}>
    <span className="choice-filter-check" aria-hidden="true">{checked && <Check size={14} />}</span>
    <span className="choice-filter-label">{icon}{children}</span>
    {count !== undefined && <small className="choice-filter-count">{count}</small>}
  </MenuItem>
}
