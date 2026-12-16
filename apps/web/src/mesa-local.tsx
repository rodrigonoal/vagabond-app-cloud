import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/grenze/latin-600.css'
import '@fontsource/source-sans-3/latin-400.css'
import '@fontsource/source-sans-3/latin-600.css'
import '@fontsource/source-sans-3/latin-700.css'
import './index.css'
import './sheet/redesign.css'
import './sheet/night-rpg.css'
import './sheet/editorial.css'
import { SheetTheme } from './sheet/theme'
import { colorMode } from './sheet/color-mode'
import { nightRpgLightPalette, nightRpgPalette } from './sheet/theme-colors'
import { LanguageContext } from './sheet/language'
import GmWorkspace from './sheet/GmWorkspace'

function LocalTable() {
  const [english, setEnglish] = useState(location.hash === '#en')
  const mode = colorMode()
  return (
    <SheetTheme mode={mode} palette={mode === 'dark' ? nightRpgPalette : nightRpgLightPalette}>
      <LanguageContext.Provider value={english ? 'en' : 'pt'}>
        <header className="masthead">
          <a href="/#gm">Vagabond Codex</a>
          <strong>{english ? 'Local table · saved on this device' : 'Mesa local · salva neste dispositivo'}</strong>
          <button type="button" className="gm-button" onClick={() => setEnglish(!english)}>
            {english ? 'PT' : 'EN'}
          </button>
        </header>
        <GmWorkspace view="gm" />
      </LanguageContext.Provider>
    </SheetTheme>
  )
}

createRoot(document.getElementById('root')!).render(
  localStorage.getItem('gm-local-installed') ? (
    <LocalTable />
  ) : (
    <main className="library-page">
      <a href="/#gm">Instale a mesa local pelo gerador de encontros.</a>
    </main>
  ),
)
