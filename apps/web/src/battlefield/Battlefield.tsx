import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { BattlefieldScene } from './scene'
import type { World } from './world'
import type { World3D } from '../battlefield3d/world'

export function battlefieldMode() {
  if (typeof location === 'undefined') return 'legacy'
  const mode = new URLSearchParams(location.search).get('battlefield')
  return mode === 'legacy' || mode === 'pixi' ? mode : '3d'
}

export function wantsBattlefield() {
  return battlefieldMode() !== 'legacy'
}

export function Battlefield({ scene, failed }: { scene: BattlefieldScene; failed: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<World | World3D>(undefined)
  const latest = useRef(scene)
  useLayoutEffect(() => {
    latest.current = scene
    try {
      world.current?.sync(scene)
    } catch (error) {
      console.warn('Battlefield update failed', error)
      failed()
    }
  }, [scene, failed])
  useLayoutEffect(() => {
    let closed = false
    const node = canvas.current!
    const fallback = (error: unknown) => {
      if (closed) return
      console.warn('Battlefield unavailable', error)
      failed()
    }
    const loader = battlefieldMode() === 'pixi'
      ? import('./world').then(({ World }) => World)
      : import('../battlefield3d/world').then(({ World3D }) => World3D)
    void loader
      .then(async (Renderer) => {
        if (closed) return
        const next = new Renderer(node, fallback)
        try {
          await next.start()
        } catch (error) {
          next.destroy()
          throw error
        }
        if (closed) {
          next.destroy()
          return
        }
        world.current = next
        next.sync(latest.current)
      })
      .catch(fallback)
    return () => {
      closed = true
      world.current?.destroy()
      world.current = undefined
    }
  }, [failed])
  return (
    <canvas
      aria-hidden="true"
      ref={canvas}
      data-battlefield="loading"
      data-board={scene.hex ? 'hex' : scene.pitch === 1 ? 'flat' : 'diorama'}
      style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: -4, maxWidth: 'none' }}
    />
  )
}

export function useBattlefield() {
  const [unavailable, fail] = useState(false)
  const [render] = useState(() => {
    const failed = () => fail(true)
    return (scene: BattlefieldScene): ReactNode => <Battlefield scene={scene} failed={failed} />
  })
  if (unavailable || !wantsBattlefield()) return
  return render
}
