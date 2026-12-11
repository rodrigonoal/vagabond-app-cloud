import { useRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import Drawer from '@mui/material/Drawer'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Menu, X } from 'lucide-react'
import { useT } from './language'
import { BrandMark } from './BrandMark'

export function SiteHeader({ compact, stacked, open, onOpenChange, links, preferences }: {
  compact: boolean; stacked: boolean; open: boolean; onOpenChange: (open: boolean) => void
  links: ReactNode; preferences: ReactNode
}) {
  const t = useT()
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const closeButton = useRef<HTMLButtonElement>(null)
  const close = () => onOpenChange(false)
  const followLink = (event: MouseEvent<HTMLElement>) => {
    if (compact && event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
      && event.target instanceof Element && event.target.closest('a[href]')) close()
  }
  const brand = <div className="brand"><BrandMark className="brand-mark" /><strong>Vagabond Codex</strong></div>
  const controls = <>
    <nav id="site-navigation" className="main-nav" aria-label={t('Navegação principal', 'Main navigation')} onClick={followLink}>{links}</nav>
    {preferences}
  </>
  return <>
    <header className="masthead">
      <div className="masthead-inner" data-compact={compact || undefined} data-stacked={stacked || undefined}>
        {brand}
        {compact ? <button className="button masthead-toggle" type="button" aria-haspopup="dialog"
          aria-expanded={open} aria-controls="site-menu" aria-label={t('Abrir menu', 'Open menu')}
          onClick={() => onOpenChange(true)}><Menu size={20} aria-hidden="true" /></button> : controls}
      </div>
    </header>
    {compact && <Drawer anchor="right" open={open} onClose={close} elevation={0}
      transitionDuration={reduceMotion ? 0 : undefined} ModalProps={{ keepMounted: true }}
      slotProps={{
        paper: { id: 'site-menu', className: 'site-drawer', 'aria-label': t('Menu do site', 'Site menu') },
        transition: { onEntered: (panel) => { if (document.activeElement === panel) closeButton.current?.focus() } },
      }}>
      <div className="site-drawer-heading">
        {brand}
        <button ref={closeButton} className="button site-drawer-close" type="button"
          aria-label={t('Fechar menu', 'Close menu')} onClick={close}><X size={20} aria-hidden="true" /></button>
      </div>
      {controls}
    </Drawer>}
  </>
}
