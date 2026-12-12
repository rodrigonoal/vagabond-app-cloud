import { ChoiceField, ChoiceOption, Selection } from './sheet/Selection'
import { lazy, StrictMode, Suspense, useState, useSyncExternalStore } from 'react'
import type { ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/grenze/latin-600.css'
import '@fontsource/source-sans-3/latin-400.css'
import '@fontsource/source-sans-3/latin-600.css'
import '@fontsource/source-sans-3/latin-700.css'
import './index.css'
import './sheet/redesign.css'
import './sheet/night-rpg.css'
import { SheetTheme } from './sheet/theme'
import { herbariumPalette, herbariumPreviewPalette } from './sheet/herbarium'
import { gmPresentationId } from '@vagabond/domain/gm-presentation-route'
import { colorMode, subscribeColorMode } from './sheet/color-mode'
import { isNeutralOwlCandidate, neutralOwlCandidates, neutralOwlPalettes, neutralOwlParam } from './sheet/neutral-owl-preview'
import type { NeutralOwlCandidate } from './sheet/neutral-owl-preview'
import { getOdysseyCandidate, nightRpgLightPalette, nightRpgPalette, odysseyPalette } from './sheet/odyssey-preview'

const GmPresentation = lazy(() => import('./sheet/GmPresentation'))
const hash = () => window.location.hash
const isPresentationRoute = (route: string) => route.startsWith('#gm-apresentacao')
const loadApp = () => import('./App')
const DeferredApp = lazy(loadApp)
const Showcase = import.meta.env.DEV ? lazy(() => import('./sheet/NeutralOwlShowcase')) : null
const SurfacePreview = import.meta.env.DEV ? lazy(() => import('./sheet/NeutralOwlSurfacesPreview')) : null
const OdysseyPreview = lazy(() => import('./sheet/OdysseyPreview'))
const showComponents = import.meta.env.DEV && new URLSearchParams(location.search).has('neutral-owl-components')
const showSurfaces = import.meta.env.DEV && new URLSearchParams(location.search).has('owl-surfaces')
// Night RPG is the product theme. In development, ?odyssey=… (or a Neutral Owl preview) selects another candidate.
const odyssey = import.meta.env.DEV
  ? getOdysseyCandidate(location.search) ?? (document.documentElement.dataset.odysseyDefault === 'night' ? 'night' : null)
  : 'night'
const subscribeHash = (change: () => void) => {
  window.addEventListener('hashchange', change)
  return () => window.removeEventListener('hashchange', change)
}

function LocalApplication({ App = DeferredApp, failed }: { App?: ComponentType; failed?: boolean }) {
  const route = useSyncExternalStore(subscribeHash, hash)
  const preference = useSyncExternalStore(subscribeColorMode, colorMode)
  const mode = preference === 'dark' ? 'dark' : 'light'
  const [candidate, setCandidate] = useState<NeutralOwlCandidate | null>(() => {
    if (!import.meta.env.DEV) return null
    const value = new URLSearchParams(window.location.search).get(neutralOwlParam)
    return isNeutralOwlCandidate(value) ? value : null
  })
  const presentation = gmPresentationId(route)
  const activeCandidate = preference === 'herbarium' ? 'night' : odyssey
  const odysseyActive = activeCandidate && activeCandidate !== 'baseline'
    && (mode === 'dark' || activeCandidate === 'night') && !showComponents && !isPresentationRoute(route) ? activeCandidate : null
  const palette = preference === 'herbarium'
    ? import.meta.env.DEV ? herbariumPreviewPalette(location.search) : herbariumPalette
    : odysseyActive ? odysseyActive === 'night' ? mode === 'dark' ? nightRpgPalette : nightRpgLightPalette : odysseyPalette
    : import.meta.env.DEV && !odyssey && candidate ? neutralOwlPalettes[candidate][mode] : undefined
  return <SheetTheme mode={mode} preference={preference} palette={palette}>
    {showComponents && Showcase ? <Suspense fallback={null}><Showcase /></Suspense>
      : presentation ? <Suspense fallback={<main className="gm-view-status" role="status">Carregando apresentação…</main>}>
      <GmPresentation id={presentation} />
    </Suspense> : isPresentationRoute(route) ? <main className="gm-view-status">Abra a apresentação pela Mesa do Mestre.</main>
      : failed ? <main className="library-page" role="alert">
        <p>A ficha não pôde ser carregada.</p>
        <button className="button" type="button" onClick={() => window.location.reload()}>Recarregar</button>
      </main> : <Suspense fallback={null}><App /></Suspense>}
    {showSurfaces && SurfacePreview && !odyssey && !presentation && !showComponents &&
      <Suspense fallback={null}><SurfacePreview /></Suspense>}
    {odysseyActive && OdysseyPreview &&
      <Suspense fallback={null}><OdysseyPreview candidate={odysseyActive} /></Suspense>}
    {import.meta.env.DEV && candidate && !odyssey && <ChoiceField data-neutral-owl-preview
      style={{ position: 'fixed', insetInlineStart: '.65rem', insetBlockEnd: 'max(4rem, env(safe-area-inset-bottom))',
        zIndex: 7, display: 'flex', alignItems: 'center', gap: '.45rem', padding: '.25rem .4rem',
        border: '1px solid var(--border)', borderRadius: '.3rem', background: 'var(--elevation)', fontSize: '.85rem' }} label={<>Neutral Owl · DEV</>}>
      <Selection value={candidate} style={{ width: 'auto' }}
        onChange={(selectedValue) => {
          const value = selectedValue
          if (!isNeutralOwlCandidate(value)) return
          const url = new URL(window.location.href)
          url.searchParams.set(neutralOwlParam, value)
          window.history.replaceState(window.history.state, '', url)
          setCandidate(value)
        }}>
        {neutralOwlCandidates.map((value, index) => <ChoiceOption key={value} value={value}>{['Base', 'Suave / Soft', 'Nítida / Clarity'][index]}</ChoiceOption>)}
      </Selection>
    </ChoiceField>}
  </SheetTheme>
}

const root = createRoot(document.getElementById('root')!)
const mount = (App?: ComponentType) => root.render(<StrictMode><LocalApplication App={App} /></StrictMode>)
if (showComponents || isPresentationRoute(hash())) mount()
else void loadApp().then(({ default: App }) => mount(App), () => root.render(<LocalApplication failed />))
