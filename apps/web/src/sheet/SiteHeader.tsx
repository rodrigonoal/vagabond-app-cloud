import { localTable, routePath, subscribeRoute } from '../navigation'
import { useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import Drawer from '@mui/material/Drawer'
import useMediaQuery from '@mui/material/useMediaQuery'
import { ChevronDown, ClipboardList, Grid2X2, LibraryBig, Menu, Swords, X } from 'lucide-react'
import { useLanguage, useT } from './language'
import { BrandMark } from './BrandMark'
import { ThemeToggle } from './ThemeToggle'
import type { Language } from './language'

const discoveryKey = 'vagabond-ruinous-league-discovered'

// Earlier versions unlocked on a single click.
const discoveryVersion = '2'
const maxClickGapMs = 1000

function discoveredLeague() {
  try { return localStorage.getItem(discoveryKey) === discoveryVersion } catch { return false }
}

// The offline module can offer a return link without contacting the account API.
// App always resolves permissions again on arrival.
const deskReturnKey = 'vagabond-league-desk-link'
export function hasDeskReturn() {
  try { return sessionStorage.getItem(deskReturnKey) === '1' } catch { return false }
}

export function SiteHeader({ compact, open, onOpenChange, links, library, libraryActive, account, setLanguage,
  deskAccess, sheetActive, deskActive, leaguePage = false }: {
  compact: boolean; open: boolean; onOpenChange: (open: boolean) => void
  links?: ReactNode; library: ReactNode; libraryActive?: boolean; account?: ReactNode; setLanguage: (language: Language) => void
  deskAccess: boolean; sheetActive?: boolean; deskActive?: boolean; leaguePage?: boolean
}) {
  const t = useT()
  const language = useLanguage()
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const closeButton = useRef<HTMLButtonElement>(null)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const libraryButton = useRef<HTMLButtonElement>(null)
  const group = useRef<HTMLDivElement>(null)
  const logo = useRef<HTMLButtonElement>(null)
  const sequence = useRef({ count: 0, last: 0 })
  const [discovered, setDiscovered] = useState(() => leaguePage || discoveredLeague())
  const [justDiscovered, setJustDiscovered] = useState(false)
  useLayoutEffect(() => {
    if (!leaguePage) return
    // A visitor who opened the public adventure must be able to return from the builder.
    try { localStorage.setItem(discoveryKey, discoveryVersion) } catch { /* Storage is optional. */ }
  }, [leaguePage])
  useLayoutEffect(() => {
    if (!libraryOpen) return
    const dismiss = (event: Event) => {
      if (!(event.target instanceof Node && group.current?.contains(event.target))) setLibraryOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLibraryOpen(false)
        libraryButton.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    const unsubscribe = subscribeRoute(() => setLibraryOpen(false))
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
      unsubscribe()
    }
  }, [libraryOpen])
  useLayoutEffect(() => { if (compact) setLibraryOpen(false) }, [compact])
  const close = () => onOpenChange(false)
  const followLink = (event: MouseEvent<HTMLElement>) => {
    if (event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey
      && event.target instanceof Element && event.target.closest('a[href]')) {
      if (compact) close()
      else setLibraryOpen(false)
    }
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
      <a href={routePath('ficha')} aria-current={sheetActive ? 'page' : undefined}>
        <ClipboardList size={16} aria-hidden="true" />{t('Ficha', 'Sheet')}
      </a>
      {deskAccess && <a href={routePath('gm')} aria-current={deskActive ? 'page' : undefined}>
        <Grid2X2 size={16} aria-hidden="true" />{t('Mesa', 'GM Table')}
      </a>}
      {discovered && <a className={justDiscovered ? 'league-discovered-link' : undefined}
        aria-current={leaguePage ? 'page' : undefined}
        onClick={() => {
          if (!leaguePage) {
            try { sessionStorage.setItem(deskReturnKey, deskAccess ? '1' : '0') } catch { /* Sheet remains available. */ }
          }
        }}
        href={leaguePage ? '#liga-ruinosa' : `/liga-ruinosa/index.html${language === 'en' ? '?lang=en' : ''}${localTable ? language === 'en' ? '&local=1' : '?local=1' : ''}`}>
        <Swords size={16} aria-hidden="true" />{t('Liga Ruinosa', 'Ruinous League')}
      </a>}
      {links}
      <div className="nav-library" ref={group}>
        {compact ? <strong>{t('Biblioteca', 'Library')}</strong> :
          <button type="button" ref={libraryButton} aria-expanded={libraryOpen} aria-controls="library-links"
            data-active={libraryActive || undefined} onClick={() => setLibraryOpen(!libraryOpen)}>
            <LibraryBig size={16} aria-hidden="true" />{t('Biblioteca', 'Library')}<ChevronDown size={14} aria-hidden="true" />
          </button>}
        <div id="library-links" hidden={!compact && !libraryOpen}>{library}</div>
      </div>
    </nav>
    <div className="header-actions" role="group" aria-label={account ? t('Preferências e conta', 'Preferences and account') : t('Preferências', 'Preferences')}>
      <div className="preference-switch" role="group" aria-label={t('Idioma', 'Language')}>
        <button type="button" lang="pt-BR" aria-label="PT — Português" aria-pressed={language === 'pt'} onClick={() => setLanguage('pt')}>PT</button>
        <button type="button" lang="en" aria-label="EN — English" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
      </div>
      <ThemeToggle />
      {account}
    </div>
  </>
  return <>
    <header className="masthead">
      <div className="masthead-inner" data-compact={compact || undefined}>
        {leaguePage ? <a className="brand masthead-brand-trigger" href={routePath('ficha')}>{brand}</a> :
          <button ref={logo} className="brand masthead-brand-trigger" type="button" onClick={discover}>{brand}</button>}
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
