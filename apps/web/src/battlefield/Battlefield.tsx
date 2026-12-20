import { createPortal } from 'react-dom'
import { trace } from './trace'
import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { BattlefieldScene } from './scene'
import type { World3D } from '../battlefield3d/world'

export function battlefieldMode() {
  if (typeof location === 'undefined') return 'legacy'
  const mode = new URLSearchParams(location.search).get('battlefield')
  return mode === 'legacy' ? mode : '3d'
}

export function wantsBattlefield() {
  return battlefieldMode() !== 'legacy'
}

export function Battlefield({ scene }: { scene: BattlefieldScene }) {
  const [unavailable, fail] = useState(false)
  const [retry, setRetry] = useState({ key: 0, low: false })
  const reopen = (low: boolean) => {
    setRetry(previous => ({ key: previous.key + 1, low }))
    fail(false)
  }
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<World3D>(undefined)
  const latest = useRef(scene)
  useLayoutEffect(() => {
    latest.current = scene
    try { world.current?.sync(scene) } catch {
      trace?.stage('sync-error')
      fail(true)
    }
  }, [scene])
  useLayoutEffect(() => {
    const node = canvas.current!
    const board = node.parentElement!
    if (unavailable) {
      board.dispatchEvent(new Event('battlefield-cancel'))
      const previous = board.inert
      board.inert = true
      return () => { board.inert = previous }
    }
    let closed = false
    const fallback = () => {
      if (closed) return
      trace?.stage('render-error')
      fail(true)
    }
    void import('../battlefield3d/world').then(async ({ World3D }) => {
      if (closed) return
      const next = new World3D(node, fallback, retry.low)
      world.current = next
      await next.start()
      if (!closed) next.sync(latest.current)
    }).catch(fallback)
    return () => {
      closed = true
      world.current?.destroy()
      world.current = undefined
    }
  }, [retry, unavailable])
  return <>
    <canvas key={retry.key} aria-hidden="true" ref={canvas} data-battlefield="loading"
      data-board={scene.hex ? 'hex' : scene.pitch === 1 ? 'flat' : 'diorama'}
      style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: -4, maxWidth: 'none' }}
    />
    {unavailable && createPortal(<section role="alert" onClick={event => event.stopPropagation()}
      style={{ position:'fixed', zIndex:1600, bottom:16, left:'50%', transform:'translateX(-50%)',
        background:'#271f2b', color:'white', borderRadius:8, padding:12, width:'min(94vw, 26rem)' }}>
      <p>O mapa parou de responder. A sessão continua aberta.</p>
      <button type="button" className="gm-button" onClick={() => reopen(false)}>Reabrir mapa</button>
      <button type="button" className="gm-button" onClick={() => reopen(true)}>Reabrir com menos efeitos</button>
    </section>, document.body)}
  </>
}

function render(scene: BattlefieldScene): ReactNode {
  return <Battlefield scene={scene} />
}

export function useBattlefield() {
  return wantsBattlefield() ? render : undefined
}
