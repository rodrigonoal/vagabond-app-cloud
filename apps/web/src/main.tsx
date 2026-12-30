import { initialLanguage, installNavigation, routeName, subscribeRoute } from './navigation'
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
import { ToastRegion } from './sheet/Toast'
import { gmPresentationId } from '@vagabond/domain/gm-presentation-route'
import { colorMode, subscribeColorMode } from './sheet/color-mode'
import { nightRpgLightPalette, nightRpgPalette } from './sheet/theme-colors'

const GmPresentation = lazy(() => import('./sheet/GmPresentation'))
installNavigation()
const isPresentationRoute = (route: string) => route.startsWith('gm-apresentacao')
// A projected window must never fall back to the private workspace on a hash change.
const playerWindow = isPresentationRoute(routeName()) || /^vagabond-player-view-[a-f0-9]{24}$/.test(window.name)
const loadApp = () => import('./App')
const DeferredApp = lazy(loadApp)

function LocalApplication({ App = DeferredApp, failed }: { App?: ComponentType; failed?: boolean }) {
  const route = useSyncExternalStore(subscribeRoute, routeName)
  const mode = useSyncExternalStore(subscribeColorMode, colorMode)
  const presentation = gmPresentationId(route) ?? (route === 'gm-apresentacao' ? /^vagabond-player-view-([a-f0-9]{24})$/.exec(window.name)?.[1] : undefined)
  const english = initialLanguage() === 'en'
  const nightRpg = !playerWindow && !isPresentationRoute(route)
  useLayoutEffect(() => {
    const root = document.documentElement
    if (nightRpg) root.dataset.nightRpg = 'night'
    else delete root.dataset.nightRpg
  }, [nightRpg])
  const palette = nightRpg ? mode === 'dark' ? nightRpgPalette : nightRpgLightPalette : undefined
  return <SheetTheme mode={mode} palette={palette}>
    {presentation ? <Suspense fallback={<main className="gm-view-status" role="status" lang={english ? 'en' : 'pt-BR'}>{english ? 'Loading player map…' : 'Carregando apresentação…'}</main>}>
      <GmPresentation id={presentation} />
    </Suspense> : !nightRpg ? <main className="gm-view-status" lang={english ? 'en' : 'pt-BR'}>
      {english ? 'Open the player map from the GM Table.' : 'Abra a apresentação pela Mesa do Mestre.'}
    </main>
      : failed ? <main className="library-page" role="alert" lang={english ? 'en' : 'pt-BR'}>
        <p>{english ? 'The sheet could not be loaded.' : 'A ficha não pôde ser carregada.'}</p>
        <button className="button" type="button" onClick={() => window.location.reload()}>{english ? 'Reload' : 'Recarregar'}</button>
      </main> : <Suspense fallback={null}><ToastRegion><App /></ToastRegion></Suspense>}
  </SheetTheme>
}

const root = createRoot(document.getElementById('root')!)
const mount = (App?: ComponentType) => root.render(<StrictMode><LocalApplication App={App} /></StrictMode>)
if (playerWindow) mount()
else void loadApp().then(({ default: App }) => mount(App), () => root.render(<LocalApplication failed />))
