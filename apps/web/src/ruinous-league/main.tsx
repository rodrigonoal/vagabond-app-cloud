import { StrictMode, useEffect, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/grenze/latin-600.css'
import '@fontsource/source-sans-3/latin-400.css'
import '@fontsource/source-sans-3/latin-600.css'
import '@fontsource/source-sans-3/latin-700.css'
import '../index.css'
import '../sheet/redesign.css'
import '../sheet/night-rpg.css'
import '../sheet/editorial.css'
import '../sheet/play-sheet.css'
import '../sheet/manual-sheet.css'
import { initialLanguage, localLeague, routePath } from '../navigation'
import { SiteHeader, hasDeskReturn } from '../sheet/SiteHeader'
import useMediaQuery from '@mui/material/useMediaQuery'
import { Bookmark, LibraryBig, Info } from 'lucide-react'
import { referencePages } from '../sheet/reference-routes'
import { colorMode, subscribeColorMode } from '../sheet/color-mode'
import { loadDraft } from '../sheet/draft'
import { LanguageContext, translate } from '../sheet/language'
import type { Language } from '../sheet/language'
import { SheetTheme } from '../sheet/theme'
import { ToastRegion } from '../sheet/Toast'
import { nightRpgLightPalette, nightRpgPalette } from '../sheet/theme-colors'
import { RuinousLeague } from './RuinousLeague'

const canCache = import.meta.env.PROD && 'serviceWorker' in navigator

function LeagueApplication() {
  const [language, setLanguage] = useState<Language>(() => {
    const requested = new URLSearchParams(location.search).get('lang')
    return requested === 'en' || requested === 'pt' ? requested : initialLanguage()
  })
  const [menuOpen, setMenuOpen] = useState(false)
  const [deskAccess] = useState(hasDeskReturn)
  const compact = useMediaQuery('(width < 54rem)')
  useEffect(() => { if (!compact) setMenuOpen(false) }, [compact])
  const [draft] = useState(loadDraft)
  const [offline, setOffline] = useState<'pending' | 'ready' | 'unavailable'>('pending')
  const mode = useSyncExternalStore(subscribeColorMode, colorMode)
  const t = translate(language)
  const title = t('Liga Ruinosa', 'Ruinous League')
  useEffect(() => {
    try { sessionStorage.setItem('vagabond-language', language) } catch { /* Storage is optional. */ }
    const url = new URL(location.href)
    if (url.searchParams.has('lang') && url.searchParams.get('lang') !== language) {
      url.searchParams.set('lang', language)
      history.replaceState(history.state, '', url)
    }
    document.documentElement.lang = language === 'en' ? 'en' : 'pt-BR'
    document.title = `Vagabond Codex · ${title}`
  }, [language, title])
  useEffect(() => {
    if (!canCache) return
    let active = true
    let stop = () => {}
    void navigator.serviceWorker.register('./sw.js').then((registration) => {
      if (!active) return
      const worker = registration.installing ?? registration.waiting ?? registration.active
      const update = () => {
        if (registration.active?.state === 'activated') setOffline('ready')
        else if (worker?.state === 'redundant') setOffline('unavailable')
      }
      worker?.addEventListener('statechange', update)
      stop = () => worker?.removeEventListener('statechange', update)
      update()
    }, () => { if (active) setOffline('unavailable') })
    return () => { active = false; stop() }
  }, [])
  return <LanguageContext.Provider value={language}>
    <SheetTheme mode={mode} palette={mode === 'dark' ? nightRpgPalette : nightRpgLightPalette}>
      <a className="skip-link" href="#liga-ruinosa">{t('Ir para o conteúdo', 'Skip to content')}</a>
      <SiteHeader leaguePage compact={compact} open={menuOpen} onOpenChange={setMenuOpen}
        deskAccess={localLeague || deskAccess} setLanguage={setLanguage} library={<>
          <a href={routePath('guia')}><LibraryBig size={16} aria-hidden="true" />{t('Guia', 'Guide')}</a>
          <a href={routePath(referencePages.spells)}><Bookmark size={16} aria-hidden="true" />{t('Referência', 'Reference')}</a>
          <a href={routePath('sobre')}><Info size={16} aria-hidden="true" />{t('Sobre', 'About')}</a>
        </>} />
      <ToastRegion>
        <RuinousLeague draft={draft.issue ? undefined : draft.state} title={title} offline={import.meta.env.PROD ? canCache ? offline : 'unavailable' : undefined} />
      </ToastRegion>
    </SheetTheme>
  </LanguageContext.Provider>
}

createRoot(document.getElementById('root')!).render(<StrictMode><LeagueApplication /></StrictMode>)
