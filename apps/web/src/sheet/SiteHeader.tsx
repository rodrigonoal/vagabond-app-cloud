import { localTable } from '../navigation'
import { useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import Drawer from '@mui/material/Drawer'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Menu, Swords, X } from 'lucide-react'
import { useLanguage, useT } from './language'
import { BrandMark } from './BrandMark'

const discoveryKey = 'vagabond-ruinous-league-discovered'

// Earlier versions unlocked on a single click.
const discoveryVersion = '2'
const maxClickGapMs = 1000

function discoveredLeague() {
  try { return localStorage.getItem(discoveryKey) === discoveryVersion } catch { return false }
}

function contentWidth(row: Element) {
  const items = [...row.children].filter((item) => item.getClientRects().length)
  const gap = Number.parseFloat(getComputedStyle(row).columnGap) || 0
  return items.reduce((width, item) => width + item.getBoundingClientRect().width, 0) + Math.max(0, items.length - 1) * gap
}

export function SiteHeader({ compact, stacked, open, onOpenChange, links, preferences }: {
  compact: boolean; stacked: boolean; open: boolean; onOpenChange: (open: boolean) => void
  links: ReactNode; preferences: ReactNode
}) {
  const t = useT()
  const language = useLanguage()
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const closeButton = useRef<HTMLButtonElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [needsStack, setNeedsStack] = useState(false)
  const logo = useRef<HTMLButtonElement>(null)
  const sequence = useRef({ count: 0, last: 0 })
  const [discovered, setDiscovered] = useState(discoveredLeague)
  const [justDiscovered, setJustDiscovered] = useState(false)
  useLayoutEffect(() => {
    const header = inner.current
    if (compact || !header) return
    const measure = () => {
      const gap = Number.parseFloat(getComputedStyle(header).columnGap) || 0
      const width = [...header.children].reduce((total, row) => total + contentWidth(row), 2 * gap)
      setNeedsStack(width > header.clientWidth)
    }
    const resize = new ResizeObserver(measure)
    const observe = () => {
      resize.observe(header)
      for (const row of header.children) for (const item of row.children) resize.observe(item)
      measure()
    }
    const content = new MutationObserver(observe)
    content.observe(header, { childList: true, subtree: true, characterData: true })
    observe()
    return () => { resize.disconnect(); content.disconnect() }
  }, [compact])
  const close = () => onOpenChange(false)
  const followLink = (event: MouseEvent<HTMLElement>) => {
    if (compact && event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
      && event.target instanceof Element && event.target.closest('a[href]')) close()
  }
  useLayoutEffect(() => {
    if (discovered) return
    const resetOutside = (event: Event) => {
      if (event.target instanceof Node && !logo.current?.contains(event.target)) sequence.current.count = 0
    }
    document.addEventListener('click', resetOutside, true)
    return () => document.removeEventListener('click', resetOutside, true)
  }, [discovered])
  const discover = () => {
    if (discovered) return
    const now = performance.now()
    const { count, last } = sequence.current
    sequence.current = { count: now - last > maxClickGapMs ? 1 : count + 1, last: now }
    if (sequence.current.count < 6) return
    setDiscovered(true)
    setJustDiscovered(true)
    try { localStorage.setItem(discoveryKey, discoveryVersion) } catch { /* The link stays available in this tab. */ }
    if (compact) onOpenChange(true)
  }
  const brand = <><BrandMark className="brand-mark" /><strong>Vagabond Codex</strong></>
  const controls = <>
    <nav id="site-navigation" className="main-nav" aria-label={t('Navegação principal', 'Main navigation')} onClick={followLink}>
      {discovered && <a className={justDiscovered ? 'league-discovered-link' : undefined}
        href={`/liga-ruinosa/index.html${language === 'en' ? '?lang=en' : ''}${localTable ? language === 'en' ? '&local=1' : '?local=1' : ''}`}>
        <Swords size={16} aria-hidden="true" />{t('Liga Ruinosa', 'Ruinous League')}
      </a>}
      {links}
    </nav>
    {preferences}
  </>
  return <>
    <header className="masthead">
      <div ref={inner} className="masthead-inner" data-compact={compact || undefined}
        data-stacked={!compact && (stacked || needsStack) || undefined}>
        <button ref={logo} className="brand masthead-brand-trigger" type="button" onClick={discover}>{brand}</button>
        {compact ? <button className="button masthead-toggle" type="button" aria-haspopup="dialog"
          aria-expanded={open} aria-controls="site-menu" aria-label={t('Abrir menu', 'Open menu')}
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true })
            onOpenChange(true)
          }}><Menu size={20} aria-hidden="true" /></button> : controls}
      </div>
    </header>
    <span className="sr-only" aria-live="polite">{justDiscovered && t('Liga Ruinosa disponível no menu principal.', 'Ruinous League is available in the main menu.')}</span>
    {compact && <Drawer anchor="right" open={open} onClose={close} elevation={0}
      transitionDuration={reduceMotion ? 0 : undefined} ModalProps={{ keepMounted: true }}
      slotProps={{
        paper: { id: 'site-menu', className: 'site-drawer', 'aria-label': t('Menu do site', 'Site menu') },
        transition: { onEntered: (panel) => { if (document.activeElement === panel) closeButton.current?.focus() } },
      }}>
      <div className="site-drawer-heading">
        <div className="brand">{brand}</div>
        <button ref={closeButton} className="button site-drawer-close" type="button"
          aria-label={t('Fechar menu', 'Close menu')} onClick={close}><X size={20} aria-hidden="true" /></button>
      </div>
      {controls}
    </Drawer>}
  </>
}
