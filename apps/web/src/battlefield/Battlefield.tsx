import { createPortal } from 'react-dom'
import { useLayoutEffect, useRef, useState } from 'react'
import { useT } from '../sheet/language'
import { trace } from './trace'
import type { BattlefieldScene, BattlefieldHealth } from './scene'
import type { World3D } from '../battlefield3d/world'

export function battlefieldMode() {
  if (typeof location === 'undefined') return 'legacy'
  const mode = new URLSearchParams(location.search).get('battlefield')
  return mode === 'legacy' ? mode : '3d'
}

export function wantsBattlefield() {
  return battlefieldMode() !== 'legacy'
}

type Reason = NonNullable<BattlefieldHealth['reason']>
type Recovery = { reason: Reason; failed: boolean }

function safeBoard(reason: Reason): Recovery {
  // The existing DOM map uses 2D contexts for its sprites and lighting.
  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d')
    ctx?.fillRect(0, 0, 1, 1)
    if (ctx?.getImageData(0, 0, 1, 1).data[3]) return { reason, failed: false }
  } catch { trace?.stage('2d-error') }
  return { reason, failed: true }
}

function report(canvas: HTMLCanvasElement, { sceneId, revision }: BattlefieldScene,
  status: BattlefieldHealth['status'], reason?: Reason) {
  canvas.dispatchEvent(new CustomEvent<BattlefieldHealth>('battlefield-health', {
    bubbles: true, detail: { sceneId, revision, status, reason },
  }))
}

function Battlefield({ scene, recovery, change }: {
  scene: BattlefieldScene
  recovery?: Recovery
  change: (next?: Recovery) => void
}) {
  const t = useT()
  const [attempt, retry] = useState(0)
  const [trying, setTrying] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<World3D>(undefined)
  const latest = useRef(scene)
  const fail = useRef<(reason: Reason) => void>(undefined)

  useLayoutEffect(() => {
    latest.current = scene
    try { world.current?.sync(scene) } catch { fail.current?.('render') }
  }, [scene])

  useLayoutEffect(() => {
    const node = canvas.current!
    const board = node.parentElement!
    let closed = false
    let instance: World3D | undefined
    let last = -Infinity
    let drawn: BattlefieldScene | undefined
    const dispose = () => {
      world.current = undefined
      try { instance?.destroy() } catch { trace?.stage('dispose-error') }
      instance = undefined
    }
    const fallback = (reason: Reason) => {
      if (closed) return
      closed = true
      trace?.stage('render-error')
      board.dispatchEvent(new Event('battlefield-cancel'))
      dispose()
      setTrying(false)
      const next = safeBoard(reason)
      if (next.failed) report(node, latest.current, 'error', reason)
      change(next)
    }
    fail.current = fallback
    const painted = (frame: BattlefieldScene) => {
      if (closed) return
      const now = performance.now()
      if (drawn && drawn.revision === frame.revision && drawn.sceneId === frame.sceneId && now-last < 850) return
      if (!drawn) {
        setTrying(false)
        change(undefined)
      }
      last = now
      drawn = frame
      report(node, frame, 'webgl')
    }
    void import('../battlefield3d/world').then(async ({ World3D }) => {
      if (closed) return
      instance = new World3D(node, () => fallback(node.dataset.context === 'lost' ? 'lost' : 'render'), attempt > 0, painted)
      await instance.start()
      if (closed) return
      world.current = instance
      instance.sync(latest.current)
    }).catch(() => fallback('unavailable'))
    return () => {
      closed = true
      fail.current = undefined
      dispose()
    }
  }, [attempt, change])

  const reopen = () => {
    setTrying(true)
    retry(previous => previous + 1)
  }

  useLayoutEffect(() => {
    const node = canvas.current!
    const board = node.parentElement!
    const restore = () => { if (recovery && !trying) reopen() }
    board.addEventListener('battlefield-retry', restore)
    const previous = board.inert
    if (recovery?.failed) board.inert = true
    let pending = 0
    // Only the presentation needs a heartbeat. The DOM map is committed by
    // React, so require a visible layout and a paint opportunity for this revision.
    const tick = () => {
      if (document.hidden || pending) return
      if (!recovery) return world.current?.checkFrame()
      if (recovery.failed) return report(node, latest.current, 'error', recovery.reason)
      const frame = latest.current
      pending = requestAnimationFrame(() => {
        pending = requestAnimationFrame(() => {
          pending = 0
          if (frame.revision !== latest.current.revision || frame.sceneId !== latest.current.sceneId) return
          if (!board.clientWidth || !board.clientHeight || board.inert || !board.isConnected) return
          report(node, frame, '2d', recovery.reason)
        })
      })
    }
    const timer = scene.revision === undefined ? undefined : window.setInterval(tick, 950)
    if (recovery) tick()
    return () => {
      board.inert = previous
      board.removeEventListener('battlefield-retry', restore)
      window.clearInterval(timer)
      cancelAnimationFrame(pending)
    }
  }, [attempt, recovery, trying, scene.revision, scene.sceneId])

  const actions = recovery && canvas.current?.closest('.gm-map-panel')?.querySelector('.gm-map-actions')
  const reason = recovery && ({
    lost:t('Conexão gráfica perdida', 'Graphics context lost'),
    unavailable:t('WebGL indisponível', 'WebGL unavailable'),
    render:t('Falha ao desenhar o mapa', 'Map rendering failed'),
    safe:t('Menos efeitos', 'Fewer effects'),
  })[recovery.reason]
  const retryLabel = trying ? t('Testando 3D…', 'Testing 3D…') : t('Reabrir mapa em 3D', 'Reopen map in 3D')
  return <>
    <canvas key={attempt} aria-hidden="true" ref={canvas}
      data-battlefield={recovery && !trying ? recovery.failed ? 'error' : '2d' : 'loading'}
      data-recovering={recovery ? true : undefined}
      data-board={scene.hex ? 'hex' : scene.pitch === 1 ? 'flat' : 'diorama'}
      style={{ position:'absolute', left:0, top:0, pointerEvents:'none', zIndex:-4, maxWidth:'none',
        visibility:recovery ? 'hidden' : undefined }}
    />
    {recovery && createPortal(<div role={recovery.failed ? 'alert' : 'status'} className="gm-render-status"
      data-floating={!actions || undefined} onClick={event => event.stopPropagation()}>
      {recovery.failed && <span>{t('Mapa indisponível. A sessão continua aberta.', 'Map unavailable. The session remains open.')}</span>}
      <button type="button" className="gm-button" disabled={trying} onClick={reopen}
        title={reason + ' · ' + retryLabel} aria-label={retryLabel}>
        {recovery.failed ? retryLabel : <>{t('Modo 2D', '2D mode')} <span aria-hidden="true">{trying ? '…' : '↻'}</span></>}
      </button>
      {recovery.failed && <button type="button" className="gm-button" disabled={trying}
        onClick={() => change(safeBoard('safe'))}>{t('Reabrir com menos efeitos', 'Reopen with fewer effects')}</button>}
    </div>, actions || canvas.current?.closest('.gm-presentation, .gm-display-stage') || document.body)}
  </>
}

export function useBattlefield() {
  const [recovery, change] = useState<Recovery>()
  const enabled = wantsBattlefield()
  return {
    native: enabled && (!recovery || recovery.failed),
    stage: (scene: BattlefieldScene) => enabled ? <Battlefield scene={scene} recovery={recovery} change={change} /> : null,
  }
}
