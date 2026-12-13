import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useEffect, useId, useRef, useState } from 'react'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import { ArrowDown, ArrowUp, Dice5, Dices, Flame, Minus, Plus, RotateCcw, X } from 'lucide-react'
import { quickDiceCountLimit, quickDiceFaces, rollQuickDice } from '@vagabond/domain/quick-roll'
import type { QuickDiceFace, QuickDieConfig, QuickDiceResult } from '@vagabond/domain/quick-roll'
import type { DiceRollReceipt, DiceRollRequest } from '@vagabond/contracts/dice'
import { cloud } from '../cloud/api'
import { DiceResults } from './DiceResults'
import { DieShape } from './DieShape'
import { HelperText } from './HelperText'
import { useT } from './language'
import { floatingUtilityEvent, openFloatingUtility } from './floating-utility'
import './quick-dice.css'

const prefillEvent = 'vagabond-quick-dice-prefill'
const defaultSelection: QuickDieConfig[] = [{ sides: 20, count: 1 }]

type Prefill = { pool: readonly QuickDieConfig[]; onRolled?: (result: QuickDiceResult) => void }

/** Opens the roller with a pool. `onRolled` runs once after the player rolls it; closing without rolling drops it. */
export function openQuickDice(pool: readonly QuickDieConfig[], onRolled?: (result: QuickDiceResult) => void) {
  // Open after the initiating click has reached the click-away listener.
  window.setTimeout(() => window.dispatchEvent(new CustomEvent<Prefill>(prefillEvent, { detail: { pool, onRolled } })), 0)
}

export function QuickDiceRoller({ account, heroId, attribution, embedded }: {
  account?: string; heroId?: string; attribution?: string
  embedded?: { initialPool: readonly QuickDieConfig[]; onRollState: (rolling: boolean) => void }
}) {
  const t = useT()
  const id = useId()
  const launcher = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement>(undefined)
  const pending = useRef(false)
  const afterRoll = useRef<(result: QuickDiceResult) => void>(undefined)
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState<QuickDieConfig[]>(() => [...embedded?.initialPool ?? []])
  const [result, setResult] = useState<QuickDiceResult>()
  const [rolling, setRolling] = useState(false)
  const [localFallback, setLocalFallback] = useState(false)
  const [editingRange, setEditingRange] = useState<number>()
  const pool = selection

  useEffect(() => {
    if (open) closeButton.current?.focus({ preventScroll: true })
    else afterRoll.current = undefined
  }, [open])

  useEffect(() => {
    if (embedded) return
    const prefill = (event: Event) => {
      if (pending.current) return
      const { pool, onRolled } = (event as CustomEvent<Prefill>).detail
      afterRoll.current = onRolled
      if (document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement
      setSelection([...pool])
      setEditingRange(undefined)
      setResult(undefined)
      setLocalFallback(false)
      openFloatingUtility('dice')
      setOpen(true)
    }
    const dismiss = (event: Event) => {
      if ((event as CustomEvent).detail !== 'dice') setOpen(false)
    }
    window.addEventListener(floatingUtilityEvent, dismiss)
    window.addEventListener(prefillEvent, prefill)
    return () => {
      window.removeEventListener(prefillEvent, prefill)
      window.removeEventListener(floatingUtilityEvent, dismiss)
    }
  }, [embedded])

  const close = () => {
    setOpen(false)
    const target = returnFocus.current?.isConnected ? returnFocus.current : launcher.current
    returnFocus.current = undefined
    target?.focus({ preventScroll: true })
  }
  const changeDie = (index: number, patch: Partial<QuickDieConfig>) => {
    setSelection((previous) => previous.map((entry, current) => current === index ? { ...entry, ...patch } : entry))
  }
  const toggleDie = (sides: QuickDiceFace) => {
    setEditingRange(undefined)
    setSelection((previous) => previous.some((entry) => entry.sides === sides && entry.count > 0)
      ? previous.filter((entry) => entry.sides !== sides || entry.count === 0)
      : [...previous, { sides, count: 1 }].sort((a, b) => a.sides - b.sides))
  }
  const rolled = (result: QuickDiceResult) => {
    const callback = afterRoll.current
    afterRoll.current = undefined
    callback?.(result)
  }
  const roll = async () => {
    if (!pool.length || pending.current) return
    setLocalFallback(false)
    embedded?.onRollState(true)
    if (!account) {
      const result = rollQuickDice(pool)
      setResult(result)
      embedded?.onRollState(false)
      rolled(result)
      return
    }
    pending.current = true
    setRolling(true)
    let resolved: QuickDiceResult
    try {
      const { result } = await cloud<DiceRollReceipt>('/dice/roll', {
        method: 'POST', account, key: crypto.randomUUID(), signal: AbortSignal.timeout(6000),
        data: { pool, heroId } satisfies DiceRollRequest,
      })
      resolved = result
    } catch {
      resolved = rollQuickDice(pool)
      setLocalFallback(true)
    } finally {
      pending.current = false
      setRolling(false)
      embedded?.onRollState(false)
    }
    setResult(resolved)
    rolled(resolved)
  }
  const rollButton = <button type="button" className="quick-dice-roll" disabled={!pool.length} aria-disabled={rolling || undefined} onClick={roll}>
    <Dices size={18} aria-hidden="true" />{rolling ? t('Rolando…', 'Rolling…') : t('Rolar dados', 'Roll dice')}
  </button>
  const d20Index = pool.findIndex(({ sides }) => sides === 20)
  const d20 = pool[d20Index]

  const results = <div className="quick-dice-result" role="status" aria-atomic="true">
    {result && <DiceResults result={result} />}
    {localFallback && <small className="quick-dice-local">{t('Rolagem local, sem registro na nuvem.', 'Local roll, not saved to the cloud.')}</small>}
  </div>

  const controls = <>
        <div className="quick-dice-options">
          <div className="quick-dice-faces" role="group" aria-label={t('Tipos de dado', 'Die types')}>
            {quickDiceFaces.map((sides) => <button key={sides} type="button" aria-pressed={pool.some((entry) => entry.sides === sides && entry.count > 0)}
              aria-label={`d${sides}`} onClick={() => toggleDie(sides)}>
              <DieShape sides={sides} />
            </button>)}
          </div>
          {pool.length > 0 && <div className="quick-dice-pool">
            {pool.map(({ sides, count, explosion, damage }, index) => count === 0
              ? <div className="quick-dice-die" key={index}>{t('Dano fixo', 'Fixed damage')} <strong>{damage?.fixed}</strong></div>
              : <div key={index} className="quick-dice-die">
              <div className="quick-dice-die-controls">
                <strong>d{sides}</strong>
                {sides !== 66 ? <span className="quick-dice-explosion-group">
                  <button type="button" className="quick-dice-explosion" aria-pressed={Boolean(explosion)}
                    aria-label={t(`Dado explosivo d${sides}`, `Exploding d${sides}`)}
                    onClick={() => {
                      changeDie(index, { explosion: explosion ? undefined : { from: sides, to: sides } })
                      if (explosion && editingRange === index) setEditingRange(undefined)
                    }}>
                    <Flame size={14} aria-hidden="true" />
                  </button>
                  {explosion && <button type="button" className="quick-dice-range-toggle" aria-expanded={editingRange === index}
                    aria-label={t(`Ajustar explosão d${sides}: ${explosion.from === explosion.to ? explosion.to : `${explosion.from} a ${explosion.to}`}`,
                      `Adjust d${sides} explosion: ${explosion.from === explosion.to ? explosion.to : `${explosion.from} to ${explosion.to}`}`)}
                    onClick={() => setEditingRange(editingRange === index ? undefined : index)}>
                    {explosion.from === explosion.to ? explosion.to : `${explosion.from}–${explosion.to}`}
                  </button>}
                </span> : <span className="quick-dice-explosion-group" aria-hidden="true" />}
                <button type="button" disabled={count <= 1} aria-label={t(`Diminuir quantidade de d${sides}`, `Decrease d${sides} count`)}
                  onClick={() => changeDie(index, { count: count - 1 })}><Minus size={15} aria-hidden="true" /></button>
                <output aria-label={t(`Quantidade de d${sides}`, `d${sides} count`)}>{count}</output>
                <button type="button" disabled={pool.filter((die) => die.sides === sides).reduce((sum, die) => sum + die.count, 0) >= quickDiceCountLimit} aria-label={t(`Aumentar quantidade de d${sides}`, `Increase d${sides} count`)}
                  onClick={() => changeDie(index, { count: count + 1 })}><Plus size={15} aria-hidden="true" /></button>
              </div>
              {explosion && editingRange === index && <div className="quick-dice-range">
                <ChoiceField label={t('Explode de', 'Explodes from')}>
                  <Selection value={explosion.from} aria-label={t(`d${sides} explode de`, `d${sides} explodes from`)}
                    onChange={(selectedValue) => {
                      const from = Number(selectedValue)
                      changeDie(index, { explosion: { from, to: Math.max(from, explosion.to) } })
                    }}>
                    {Array.from({ length: sides }, (_, index) => <ChoiceOption key={index + 1}>{index + 1}</ChoiceOption>)}
                  </Selection>
                </ChoiceField>
                <ChoiceField label={t('até', 'to')}>
                  <Selection value={explosion.to} aria-label={t(`d${sides} explode até`, `d${sides} explodes to`)}
                    onChange={(selectedValue) => {
                      const to = Number(selectedValue)
                      changeDie(index, { explosion: { from: Math.min(to, explosion.from), to } })
                    }}>
                    {Array.from({ length: sides }, (_, index) => <ChoiceOption key={index + 1}>{index + 1}</ChoiceOption>)}
                  </Selection>
                </ChoiceField>
              </div>}
            </div>)}
            {d20 && <div className="quick-dice-edge" role="group" aria-label={t('Vantagem ou Desvantagem no d20', 'Favor or Hinder on the d20')}>
              {(['favor', 'hinder'] as const).map((kind) => <button key={kind} type="button" data-edge={kind}
                aria-pressed={d20.edge === kind} title={kind === 'favor' ? t('Soma 1d6 ao d20', 'Adds 1d6 to the d20') : t('Subtrai 1d6 do d20', 'Subtracts 1d6 from the d20')}
                onClick={() => changeDie(d20Index, { edge: d20.edge === kind ? undefined : kind })}>
                {kind === 'favor' ? <><ArrowUp size={15} aria-hidden="true" />{t('Vantagem', 'Favor')}</>
                  : <><ArrowDown size={15} aria-hidden="true" />{t('Desvantagem', 'Hinder')}</>}
              </button>)}
            </div>}
          </div>}
          {results}
        </div>
        {attribution && <p className="quick-dice-attribution">{attribution}</p>}
        <footer className="quick-dice-footer">
          {account ? <HelperText interactive={false} text={t(
            'Rolagens feitas com a conta conectada ficam disponíveis por 24 horas para consulta autorizada.',
            'Rolls made while signed in are available for authorized review for 24 hours.',
          )}>{rollButton}</HelperText> : rollButton}
        </footer>
  </>
  if (embedded) return <div className="quick-dice-embedded">
    <header className="quick-dice-heading">
      <h2><Dices size={20} aria-hidden="true" />{t('Rolador de dados', 'Dice roller')}</h2>
    </header>
    {controls}
  </div>
  return <ClickAwayListener mouseEvent="onMouseDown" onClickAway={() => setOpen(false)}>
    <div className="quick-dice" onKeyDown={(event) => {
      if (!open || event.key !== 'Escape') return
      event.stopPropagation()
      close()
    }} onBlur={(event) => {
      const target = event.relatedTarget
      if (!target || target.closest('.choice-popup, .MuiPopover-root:has(.choice-popup)')) return
      // WebKit can focus the enclosing sheet when tapping a button inside the roller.
      if (!event.currentTarget.contains(target) && !target.contains(event.currentTarget)) setOpen(false)
    }}>
      <button ref={launcher} type="button" className="quick-dice-launcher" aria-label={t('Rolador de dados', 'Dice roller')}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => {
          if (open) close()
          else {
            returnFocus.current = undefined
            // A fresh roller starts with the d20 Check ready; an earlier roll or selection is kept as it was.
            if (!result && !pool.length) setSelection(defaultSelection)
            openFloatingUtility('dice')
            setOpen(true)
          }
        }}>
        <Dice5 size={22} aria-hidden="true" />
      </button>
      {open && <section id={id} role="dialog" aria-labelledby={`${id}-title`} className="quick-dice-panel">
        <header className="quick-dice-heading">
          <h2 id={`${id}-title`}><Dices size={20} aria-hidden="true" />{t('Rolar dados', 'Roll dice')}</h2>
          <button type="button" className="icon-action" aria-label={t('Limpar dados', 'Clear dice')} title={t('Limpar dados', 'Clear dice')}
            disabled={!result && JSON.stringify(selection) === JSON.stringify(defaultSelection)}
            onClick={() => { setSelection(defaultSelection); setResult(undefined); setLocalFallback(false); setEditingRange(undefined) }}>
            <RotateCcw size={17} aria-hidden="true" />
          </button>
          <button ref={closeButton} type="button" className="icon-action" aria-label={t('Fechar rolador', 'Close dice roller')} onClick={close}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        {controls}
      </section>}
    </div>
  </ClickAwayListener>
}
