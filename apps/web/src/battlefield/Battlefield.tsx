import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { BattlefieldScene } from './scene'
import type { World } from './world'

export function wantsBattlefield() {
  if (typeof location === 'undefined') return false
  const mode = new URLSearchParams(location.search).get('battlefield')
  return mode !== 'legacy'
}

export function Battlefield({ scene, failed }: { scene: BattlefieldScene; failed: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<World>(undefined)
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
    void import('./world')
      .then(async ({ World }) => {
        if (closed) return
        const next = new World(node, fallback)
        await next.start()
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
