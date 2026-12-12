import { lazy, StrictMode, Suspense, useLayoutEffect, useSyncExternalStore } from 'react'
import type { ComponentType } from 'react'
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
import { gmPresentationId } from '@vagabond/domain/gm-presentation-route'
import { colorMode, subscribeColorMode } from './sheet/color-mode'
import { nightRpgLightPalette, nightRpgPalette } from './sheet/theme-colors'

const GmPresentation = lazy(() => import('./sheet/GmPresentation'))
const hash = () => window.location.hash
const isPresentationRoute = (route: string) => route.startsWith('#gm-apresentacao')
const loadApp = () => import('./App')
const DeferredApp = lazy(loadApp)
const subscribeHash = (change: () => void) => {
  window.addEventListener('hashchange', change)
  return () => window.removeEventListener('hashchange', change)
}

function LocalApplication({ App = DeferredApp, failed }: { App?: ComponentType; failed?: boolean }) {
  const route = useSyncExternalStore(subscribeHash, hash)
  const mode = useSyncExternalStore(subscribeColorMode, colorMode)
  const presentation = gmPresentationId(route)
  const nightRpg = !isPresentationRoute(route)
  useLayoutEffect(() => {
    const root = document.documentElement
    if (nightRpg) root.dataset.nightRpg = 'night'
    else delete root.dataset.nightRpg
  }, [nightRpg])
  const palette = nightRpg ? mode === 'dark' ? nightRpgPalette : nightRpgLightPalette : undefined
  return <SheetTheme mode={mode} palette={palette}>
    {presentation ? <Suspense fallback={<main className="gm-view-status" role="status">Carregando apresentação…</main>}>
      <GmPresentation id={presentation} />
    </Suspense> : isPresentationRoute(route) ? <main className="gm-view-status">Abra a apresentação pela Mesa do Mestre.</main>
      : failed ? <main className="library-page" role="alert">
        <p>A ficha não pôde ser carregada.</p>
        <button className="button" type="button" onClick={() => window.location.reload()}>Recarregar</button>
      </main> : <Suspense fallback={null}><App /></Suspense>}
  </SheetTheme>
}

const root = createRoot(document.getElementById('root')!)
const mount = (App?: ComponentType) => root.render(<StrictMode><LocalApplication App={App} /></StrictMode>)
if (isPresentationRoute(hash())) mount()
else void loadApp().then(({ default: App }) => mount(App), () => root.render(<LocalApplication failed />))
