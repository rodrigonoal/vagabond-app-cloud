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
import { BrandMark } from '../sheet/BrandMark'
import { colorMode, subscribeColorMode } from '../sheet/color-mode'
import { loadDraft } from '../sheet/draft'
import { LanguageContext, translate } from '../sheet/language'
import type { Language } from '../sheet/language'
import { SheetTheme } from '../sheet/theme'
import { nightRpgLightPalette, nightRpgPalette } from '../sheet/theme-colors'
import { ThemeToggle } from '../sheet/ThemeToggle'
import { leagueSheetPath, RuinousLeague } from './RuinousLeague'

const canCache = import.meta.env.PROD && 'serviceWorker' in navigator

function LeagueApplication() {
  const [language, setLanguage] = useState<Language>(() => new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'pt')
  const [draft] = useState(loadDraft)
  const [offline, setOffline] = useState<'pending' | 'ready' | 'unavailable'>('pending')
  const mode = useSyncExternalStore(subscribeColorMode, colorMode)
  const t = translate(language)
  const title = t('Liga Ruinosa', 'Ruinous League')
  useEffect(() => {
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
      <header className="masthead">
        <div className="league-masthead">
          <a className="brand" href={leagueSheetPath}><BrandMark className="brand-mark" /><strong>Vagabond Codex</strong></a>
          <div className="header-actions">
            <div className="preference-switch" role="group" aria-label={t('Idioma', 'Language')}>
              <button type="button" lang="pt-BR" aria-label="PT — Português" aria-pressed={language === 'pt'} onClick={() => setLanguage('pt')}>PT</button>
              <button type="button" lang="en" aria-label="EN — English" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN</button>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <RuinousLeague draft={draft.issue ? undefined : draft.state} title={title} offline={import.meta.env.PROD ? canCache ? offline : 'unavailable' : undefined} />
    </SheetTheme>
  </LanguageContext.Provider>
}

createRoot(document.getElementById('root')!).render(<StrictMode><LeagueApplication /></StrictMode>)
