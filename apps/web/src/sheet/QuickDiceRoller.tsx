import { useEffect, useId, useRef, useState } from 'react'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import { Dice5, Flame, Minus, Plus, X } from 'lucide-react'
import { quickDiceCountLimit, quickDiceFaces, rollQuickDice } from '@vagabond/domain/quick-roll'
import type { QuickDiceFace, QuickDieConfig, QuickDiceResult } from '@vagabond/domain/quick-roll'
import type { DiceRollReceipt, DiceRollRequest } from '@vagabond/contracts/dice'
import { cloud } from '../cloud/api'
import { DiceResults } from './DiceResults'
import { HelperText } from './HelperText'
import { useT } from './language'
import './quick-dice.css'

type Selection = Partial<Record<QuickDiceFace, Omit<QuickDieConfig, 'sides'>>>
const prefillEvent = 'vagabond-quick-dice-prefill'

export function openQuickDice(pool: readonly QuickDieConfig[]) {
  // Open after the initiating click has reached the click-away listener.
  window.setTimeout(() => window.dispatchEvent(new CustomEvent(prefillEvent, { detail: pool })), 0)
}

export function QuickDiceRoller({ account, heroId, embedded }: {
  account?: string; heroId?: string
  embedded?: { initialPool: readonly QuickDieConfig[]; onRollState: (rolling: boolean) => void }
}) {
  const t = useT()
  const id = useId()
  const launcher = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement>(undefined)
  const pending = useRef(false)
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState<Selection>(() =>
    Object.fromEntries((embedded?.initialPool ?? []).map(({ sides, ...config }) => [sides, config])))
  const [result, setResult] = useState<QuickDiceResult>()
  const [rolling, setRolling] = useState(false)
  const [localFallback, setLocalFallback] = useState(false)
  const pool = quickDiceFaces.flatMap((sides) => {
    const config = selection[sides]
    return config ? [{ sides, ...config }] : []
  })

  useEffect(() => {
    if (open) closeButton.current?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    if (embedded) return
    const prefill = (event: Event) => {
      if (pending.current) return
      const pool = (event as CustomEvent<readonly QuickDieConfig[]>).detail
      if (document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement
      setSelection(Object.fromEntries(pool.map(({ sides, ...config }) => [sides, config])))
      setResult(undefined)
      setLocalFallback(false)
      setOpen(true)
    }
    window.addEventListener(prefillEvent, prefill)
    return () => window.removeEventListener(prefillEvent, prefill)
  }, [embedded])

  const close = () => {
    setOpen(false)
    const target = returnFocus.current?.isConnected ? returnFocus.current : launcher.current
    returnFocus.current = undefined
    target?.focus({ preventScroll: true })
  }
  const changeDie = (sides: QuickDiceFace, config?: Selection[QuickDiceFace]) => {
    setSelection((previous) => ({ ...previous, [sides]: config }))
  }
  const roll = async () => {
    if (!pool.length || pending.current) return
    setLocalFallback(false)
    embedded?.onRollState(true)
    if (!account) {
      setResult(rollQuickDice(pool))
      embedded?.onRollState(false)
      return
    }
    pending.current = true
    setRolling(true)
    try {
      const { result } = await cloud<DiceRollReceipt>('/dice/roll', {
        method: 'POST', account, key: crypto.randomUUID(), signal: AbortSignal.timeout(6000),
        data: { pool, heroId } satisfies DiceRollRequest,
      })
      setResult(result)
    } catch {
      setResult(rollQuickDice(pool))
      setLocalFallback(true)
    } finally {
      pending.current = false
      setRolling(false)
      embedded?.onRollState(false)
    }
  }
  const rollButton = <button type="button" className="button" disabled={!pool.length} aria-disabled={rolling || undefined} onClick={roll}>
    {rolling ? t('Rolando…', 'Rolling…') : t('Rolar', 'Roll')}
  </button>

  const controls = <>
        <div className="quick-dice-options">
          <div className="quick-dice-faces" role="group" aria-label={t('Tipos de dado', 'Die types')}>
            {quickDiceFaces.map((sides) => <button key={sides} type="button" aria-pressed={Boolean(selection[sides])}
              onClick={() => changeDie(sides, selection[sides] ? undefined : { count: 1 })}>d{sides}</button>)}
          </div>
          {pool.length > 0 && <div className="quick-dice-pool">
            {pool.map(({ sides, count, explosion }) => <div key={sides} className="quick-dice-die">
              <div className="quick-dice-die-controls">
                <strong>d{sides}</strong>
                <button type="button" disabled={count <= 1} aria-label={t(`Diminuir quantidade de d${sides}`, `Decrease d${sides} count`)}
                  onClick={() => changeDie(sides, { count: count - 1, explosion })}><Minus size={14} aria-hidden="true" /></button>
                <output aria-label={t(`Quantidade de d${sides}`, `d${sides} count`)}>{count}</output>
                <button type="button" disabled={count >= quickDiceCountLimit} aria-label={t(`Aumentar quantidade de d${sides}`, `Increase d${sides} count`)}
                  onClick={() => changeDie(sides, { count: count + 1, explosion })}><Plus size={14} aria-hidden="true" /></button>
                {sides !== 66 && <button type="button" className="quick-dice-explosion" aria-pressed={Boolean(explosion)}
                  aria-label={t(`Dado explosivo d${sides}`, `Exploding d${sides}`)}
                  onClick={() => changeDie(sides, { count, explosion: explosion ? undefined : { from: sides, to: sides } })}>
                  <Flame size={15} aria-hidden="true" />
                </button>}
              </div>
              {explosion && <div className="quick-dice-range">
                <label>{t('Explode de', 'Explodes from')}
                  <select value={explosion.from} aria-label={t(`d${sides} explode de`, `d${sides} explodes from`)}
                    onChange={(event) => {
                      const from = Number(event.currentTarget.value)
                      changeDie(sides, { count, explosion: { from, to: Math.max(from, explosion.to) } })
                    }}>
                    {Array.from({ length: sides }, (_, index) => <option key={index + 1}>{index + 1}</option>)}
                  </select>
                </label>
                <label>{t('até', 'to')}
                  <select value={explosion.to} aria-label={t(`d${sides} explode até`, `d${sides} explodes to`)}
                    onChange={(event) => {
                      const to = Number(event.currentTarget.value)
                      changeDie(sides, { count, explosion: { from: Math.min(to, explosion.from), to } })
                    }}>
                    {Array.from({ length: sides }, (_, index) => <option key={index + 1}>{index + 1}</option>)}
                  </select>
                </label>
              </div>}
            </div>)}
          </div>}
        </div>
        <footer className="quick-dice-footer">
          {account ? <HelperText interactive={false} text={t(
            'Rolagens feitas com a conta conectada ficam disponíveis por 24 horas para consulta autorizada.',
            'Rolls made while signed in are available for authorized review for 24 hours.',
          )}>{rollButton}</HelperText> : rollButton}
          <div className="quick-dice-result" role="status" aria-atomic="true">
            {result && <DiceResults result={result} />}
            {localFallback && <small className="quick-dice-local">{t('Rolagem local, sem registro na nuvem.', 'Local roll, not saved to the cloud.')}</small>}
          </div>
        </footer>
  </>
  if (embedded) return <div className="quick-dice-embedded">{controls}</div>
  return <ClickAwayListener onClickAway={() => setOpen(false)}>
    <div className="quick-dice" onKeyDown={(event) => {
      if (!open || event.key !== 'Escape') return
      event.stopPropagation()
      close()
    }} onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
      <button ref={launcher} type="button" className="quick-dice-launcher" aria-label={t('Rolador de dados', 'Dice roller')}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => {
          if (open) close()
          else { returnFocus.current = undefined; setOpen(true) }
        }}>
        <Dice5 size={22} aria-hidden="true" />
      </button>
      {open && <section id={id} role="dialog" aria-labelledby={`${id}-title`} className="quick-dice-panel">
        <header className="quick-dice-heading">
          <h2 id={`${id}-title`}>{t('Rolar dados', 'Roll dice')}</h2>
          <button ref={closeButton} type="button" className="icon-action" aria-label={t('Fechar rolador', 'Close dice roller')} onClick={close}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        {controls}
      </section>}
    </div>
  </ClickAwayListener>
}
