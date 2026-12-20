import { Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import type { tray } from './tray'
import { capacity, orderedDice } from './ordered'
import './tray.css'

const key = 'vagabond:dice-3d'
function preference(name: string) {
  try {
    return localStorage.getItem(name) === 'on'
  } catch {
    return false
  }
}
function remember(name: string, value: boolean) {
  try {
    localStorage.setItem(name, value ? 'on' : 'off')
  } catch {
    /* use the current visit */
  }
}

export function useDiceTray(player: boolean, open: boolean) {
  const t = useT()
  const [sound, setSound] = useState(() => player && preference(key + ':sound'))
  const audio = useRef<AudioContext>(undefined)
  const taps = useRef(new Set<OscillatorNode>())
  const [selected, select] = useState(() => player && preference(key))
  const active = player && selected
  const [failed, fail] = useState(false)
  const [running, run] = useState(false)
  const [ready, setReady] = useState(false)
  const [shown, show] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const controller = useRef<ReturnType<typeof tray>>(undefined)
  const serial = useRef(0)
  const deadline = useRef(0)
  function unlockSound() {
    if (!sound || !active || !controller.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    try {
      audio.current ??= new AudioContext()
      void audio.current.resume().catch(() => undefined)
    } catch {
      /* sound is optional */
    }
  }
  function tap(strength: number) {
    const ctx = audio.current
    if (ctx?.state !== 'running' || taps.current.size >= 3) return
    try {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        now = ctx.currentTime
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(340 + 110 * strength, now)
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.04)
      gain.gain.setValueAtTime(0.09 * strength, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)
      osc.connect(gain).connect(ctx.destination)
      taps.current.add(osc)
      osc.onended = () => {
        taps.current.delete(osc)
        osc.disconnect()
        gain.disconnect()
      }
      osc.start()
      osc.stop(now + 0.06)
    } catch {
      /* don't interrupt a roll */
    }
  }
  const finish = () => {
    serial.current++
    clearTimeout(deadline.current)
    controller.current?.stop()
    run(false)
  }
  const fallback = () => {
    finish()
    fail(true)
    show(false)
  }
  const skip = () => {
    finish()
    try {
      controller.current?.settle()
    } catch {
      fallback()
    }
  }
  const change = (value: boolean) => {
    finish()
    show(false)
    remember(key, value)
    select(value)
    fail(false)
  }
  useEffect(() => {
    if (!active || !open || failed) return
    if (typeof ResizeObserver === 'undefined') {
      fallback()
      return
    }
    const node = canvas.current!
    let disposed = false
    const loading = window.setTimeout(() => {
      if (!disposed && !controller.current) fallback()
    }, 6000)
    const lost = (event: Event) => {
      event.preventDefault()
      fallback()
    }
    const hidden = () => {
      if (document.hidden) skip()
    }
    const resize = new ResizeObserver(() => {
      if (controller.current) skip()
    })
    resize.observe(node)
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('blur', skip)
    node.addEventListener('webglcontextlost', lost)
    void import('./tray')
      .then(({ tray }) => {
        if (disposed) return
        clearTimeout(loading)
        controller.current = tray(node)
        setReady(true)
      })
      .catch(() => {
        if (!disposed) fallback()
      })
    return () => {
      disposed = true
      clearTimeout(loading)
      finish()
      resize.disconnect()
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('blur', skip)
      node.removeEventListener('webglcontextlost', lost)
      void audio.current?.close().catch(() => undefined)
      audio.current = undefined
      controller.current?.dispose()
      controller.current = undefined
      setReady(false)
      show(false)
    }
  }, [active, open, failed])

  // Bind a pending request to the exact mounted tray. A late reply can
  // update sheet memory, but it cannot start a throw in a reopened tray.
  function forRequest() {
    const target = controller.current
    return (result: QuickDiceResult) => {
      if (target && controller.current === target) present(result)
    }
  }

  function present(result: QuickDiceResult) {
    finish()
    show(false)
    const display = controller.current
    if (!display || document.hidden) return
    const { dice } = orderedDice(result)
    if (!dice.length || dice.length > capacity) return
    const current = serial.current
    const seed = dice.reduce((acc, d) => Math.imul(acc, 31) + d.sides * 100 + d.value, 13)
    run(true)
    show(true)
    deadline.current = window.setTimeout(() => {
      if (serial.current === current) fallback()
    }, 1800)
    try {
      display.play(
        dice,
        seed,
        () => {
          if (serial.current === current) finish()
        },
        fallback,
        matchMedia('(prefers-reduced-motion: reduce)').matches,
        tap,
      )
    } catch {
      fallback()
    }
  }

  return {
    active,
    running,
    forRequest,
    unlockSound,
    clear: () => {
      finish()
      show(false)
    },
    modes: player && (
      <div className="dice-mode" role="group" aria-label={t('Modo de rolagem', 'Roll mode')}>
        <button type="button" aria-pressed={!active} onClick={() => change(false)}>
          {t('Rápida', 'Quick')}
        </button>
        <button
          type="button"
          aria-pressed={active}
          onClick={() => {
            if (!active || failed) change(true)
          }}
        >
          {t('Dados 3D', '3D dice')}
        </button>
        {active && (
          <button
            className="dice-audio"
            type="button"
            aria-pressed={sound}
            aria-label={t('Som dos dados', 'Dice sounds')}
            onClick={() => {
              if (sound) {
                void audio.current?.close().catch(() => undefined)
                audio.current = undefined
              }
              remember(key + ':sound', !sound)
              setSound(!sound)
            }}
          >
            {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
        )}
      </div>
    ),
    surface:
      active &&
      (failed ? (
        <div className="dice-failure">
          <span>{t('3D indisponível. O resultado continua abaixo.', '3D unavailable. Your result remains below.')}</span>
          <button type="button" onClick={() => change(false)}>
            {t('Usar rolagem rápida', 'Use quick rolls')}
          </button>
          <button type="button" onClick={() => fail(false)}>
            {t('Tentar 3D novamente', 'Retry 3D')}
          </button>
        </div>
      ) : (
        <div className="dice-felt" data-ready={ready} data-rolling={running}>
          <canvas aria-hidden="true" ref={canvas} style={{ opacity: shown ? 1 : 0 }} />
          {running && (
            <button
              type="button"
              className="dice-skip"
              onClick={(event) => {
                event.currentTarget
                  .closest('.quick-dice-panel')
                  ?.querySelector<HTMLButtonElement>('.quick-dice-roll')
                  ?.focus({ preventScroll: true })
                skip()
              }}
            >
              {t('Pular animação', 'Skip animation')}
            </button>
          )}
        </div>
      )),
  }
}
