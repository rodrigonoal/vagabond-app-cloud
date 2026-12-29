import { Plate } from './Plate'
import { useDiceTray } from '../dice/useDiceTray'
import { orderedDice, capacity, diceSums } from '../dice/ordered'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import ClickAwayListener from '@mui/material/ClickAwayListener'
import { ArrowDown, ArrowUp, Dice5, Dices, Flame, Minus, Plus, RotateCcw, X } from 'lucide-react'
import { edgedTotal, quickDiceCountLimit, quickDiceFaces, rollQuickDice } from '@vagabond/domain/quick-roll'
import type { QuickDiceFace, QuickDieConfig, QuickDiceResult } from '@vagabond/domain/quick-roll'
import { diceRetentionMs, type DiceRollReceipt, type DiceRollRequest } from '@vagabond/contracts/dice'
import { cloud, CloudError } from '../cloud/api'
import { DiceResults } from './DiceResults'
import { DieShape } from './DieShape'
import { HelperText } from './HelperText'
import { useT } from './language'
import { floatingUtilityEvent, openFloatingUtility } from './floating-utility'
import './quick-dice.css'

const prefillEvent = 'vagabond-quick-dice-prefill'
const defaultSelection: QuickDieConfig[] = [{ sides: 20, count: 1 }]

type RollContext = { title: string; illustration?: string; difficulty?: number | null; note?: string; immediate?: boolean }
type Prefill = { context?: RollContext; pool: readonly QuickDieConfig[]; onRolled?: (result: QuickDiceResult) => void }

/** Opens the roller with a pool. `onRolled` runs once after the player rolls it; closing without rolling drops it. */
export function openQuickDice(pool: readonly QuickDieConfig[], onRolled?: (result: QuickDiceResult) => void, context?: RollContext) {
  // Open after the initiating click has reached the click-away listener.
  window.setTimeout(() => window.dispatchEvent(new CustomEvent<Prefill>(prefillEvent, { detail: { pool, onRolled, context } })), 0)
}

type Attempt = { key:string; data:DiceRollRequest; started:number; callback?:Prefill['onRolled'] }
export type SheetRoll = {
  result?: QuickDiceResult
  pool?: QuickDieConfig[]
  uncertain?: Attempt
  flight?: Promise<void>
}

export function QuickDiceRoller({ account, heroId, embedded, sheetRoll }: {
  sheetRoll?: SheetRoll
  account?: string; heroId?: string
  embedded?: { initialPool: readonly QuickDieConfig[]; onRollState: (rolling: boolean) => void }
}) {
  const t = useT()
  const id = useId()
  const launcher = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement>(undefined)
  const pending = useRef(!!sheetRoll?.flight)
  // An equipment callback can edit a hero. Detach it when its originating roller goes away.
  const action = useRef<Attempt>(undefined)
  useLayoutEffect(() => () => {
    if (action.current) action.current.callback = undefined
  }, [])
  const afterRoll = useRef<(result: QuickDiceResult) => void>(undefined)
  const [context, setContext] = useState<RollContext>()
  const autoRoll = useRef(false)
  const [open, setOpen] = useState(false)
  const [selection, setSelection] = useState<QuickDieConfig[]>(() => [...embedded?.initialPool ?? sheetRoll?.pool ?? []])
  const [result, setResult] = useState<QuickDiceResult | undefined>(sheetRoll?.result)
  const [rolling, setRolling] = useState(!!sheetRoll?.flight)
  const [uncertain,setUncertain]=useState(sheetRoll?.uncertain)
  const [rejected,reject]=useState(false)
  useEffect(()=>{
    // Reattach to a request if this roller remounted before its response.
    if(!sheetRoll?.flight) return
    let detached=false
    void sheetRoll.flight.then(()=>{
      if(detached) return
      pending.current=false
      setRolling(false)
      setResult(sheetRoll.result)
      setUncertain(sheetRoll.uncertain)
    })
    return ()=>{detached=true}
  },[sheetRoll])
  const [localFallback, setLocalFallback] = useState(false)
  const [editingRange, setEditingRange] = useState<number>()
  const tray=useDiceTray(!!sheetRoll,open)
  const pool = selection

  useEffect(() => {
    if (open) closeButton.current?.focus({ preventScroll: true })
    else afterRoll.current = undefined
  }, [open])

  useEffect(() => {
    if (embedded) return
    const prefill = (event: Event) => {
      if (pending.current || sheetRoll?.uncertain) return
      const { pool, onRolled, context } = (event as CustomEvent<Prefill>).detail
      setContext(context)
      autoRoll.current = !!context?.immediate
      afterRoll.current = onRolled
      if (document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement
      setSelection([...pool])
      setEditingRange(undefined)
      setResult(undefined)
      tray.clear()
      if(sheetRoll) {sheetRoll.result=undefined;sheetRoll.pool=undefined}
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
  }, [embedded,sheetRoll])

  const close = () => {
    setOpen(false)
    const target = returnFocus.current?.isConnected ? returnFocus.current : launcher.current
    returnFocus.current = undefined
    target?.focus({ preventScroll: true })
  }
  // A skill value requests exactly one throw through the ordinary local/cloud path.
  useEffect(() => {
    if (!autoRoll.current || !open) return
    autoRoll.current = false
    roll()
  }, [open, selection])
  const changeDie = (index: number, patch: Partial<QuickDieConfig>) => {
    if (patch.count !== undefined) setContext(undefined)
    setSelection((previous) => previous.map((entry, current) => current === index ? { ...entry, ...patch } : entry))
  }
  const toggleDie = (sides: QuickDiceFace) => {
    setEditingRange(undefined)
    setContext(undefined)
    setSelection((previous) => previous.some((entry) => entry.sides === sides && entry.count > 0)
      ? previous.filter((entry) => entry.sides !== sides || entry.count === 0)
      : [...previous, { sides, count: 1 }].sort((a, b) => a.sides - b.sides))
  }
  const roll = () => {
    if (!pool.length || pending.current || uncertain) return
    const attempt={key:account ? crypto.randomUUID() : '',data:{pool,heroId},started:Date.now(),callback:afterRoll.current}
    afterRoll.current=undefined
    if(sheetRoll) sheetRoll.pool=pool
    send(attempt)
  }
  function send(attempt:Attempt) {
    if (pending.current) return
    pending.current=true
    action.current = attempt
    setLocalFallback(false)
    reject(false)
    embedded?.onRollState(true)
    const present=tray.forRequest()
    const commit=(result:QuickDiceResult)=>{
      if(sheetRoll) {
        sheetRoll.result=result
        sheetRoll.uncertain=undefined
      }
      setUncertain(undefined)
      setResult(result)
      attempt.callback?.(result)
      present(result)
    }
    const finish=()=>{
      pending.current=false
      if(sheetRoll) sheetRoll.flight=undefined
      setRolling(false)
      embedded?.onRollState(false)
    }
    if (!account) {
      try { commit(rollQuickDice(attempt.data.pool)) } finally { finish() }
      return
    }
    setRolling(true)
    const flight=cloud<DiceRollReceipt>('/dice/roll', {
      method:'POST', account, key:attempt.key, signal:AbortSignal.timeout(6000), data:attempt.data,
    }).then(({result})=>commit(result), (error:unknown)=>{
      // The GM and embedded utilities keep their existing local fallback.
      if(!sheetRoll) {
        setLocalFallback(true)
        commit(rollQuickDice(attempt.data.pool))
        return
      }
      if(error instanceof CloudError && [400,401,403,404,409,422].includes(error.status)) {
        reject(true)
        sheetRoll.uncertain=undefined
        setUncertain(undefined)
        return
      }
      // A lost response can follow a successful write. Reuse its exact key and pool.
      sheetRoll.uncertain=attempt
      setUncertain(attempt)
    }).finally(finish)
    if(sheetRoll) sheetRoll.flight=flight
  }
  const rollButton = <button type="button" className="quick-dice-roll" disabled={!pool.length || !!uncertain} aria-disabled={rolling || undefined} onKeyDown={event=>{if(event.repeat)event.preventDefault()}} onClick={roll}>
    <Dices size={18} aria-hidden="true" />{rolling ? t('Rolando…', 'Rolling…') : tray.active ? t('Rolar','Roll') : t('Rolar dados', 'Roll dice')}
  </button>
  const d20Index = pool.findIndex(({ sides }) => sides === 20)
  const d20 = pool[d20Index]

  const results = <div className="quick-dice-result" role="status" aria-atomic="true">
    {result && <DiceResults result={result} />}
    {localFallback && <small className="quick-dice-local">{t('Rolagem local, sem registro na nuvem.', 'Local roll, not saved to the cloud.')}</small>}
  </div>

  const ordered=tray.active && result ? orderedDice(result) : undefined
  const sums = tray.active && result && !tray.running ? diceSums(result) : []
  const check = tray.running ? undefined : result?.groups.find(group => group.sides === 20 && group.dice.length === 1)
  const total = check && edgedTotal(check.dice[0], check.edge, 0)
  const controls = <>
        {context && <div className="roll-context">
          <Plate id={context.illustration} />
          <strong>{context.title}</strong>
          {context.difficulty != null && <span>{t('Dificuldade', 'Difficulty')} {context.difficulty}+</span>}
          {context.note && <small>{context.note}</small>}
          {total !== undefined && context.difficulty != null && <output>{total} {t('contra', 'vs')} {context.difficulty}+</output>}
        </div>}
        {tray.modes}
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
          {!tray.active && results}
        </div>
        {tray.active && <div className="dice-display" data-numeric={!!ordered && ordered.dice.length>capacity}>
        {tray.surface}
        <div role="status" aria-atomic="true" className="dice-output">
          {result && !tray.running && <>
            <ol className="dice-order">
            {ordered?.values.map(({label,value},index)=><li key={index}>{label} · <strong>{value}</strong></li>)}
            </ol>
            {sums.length > 0 && <div className="dice-sums">
              {sums.map(({ kind, expression, total }, index) => <div className="dice-sum" key={index}>
                <span>{kind === 'check' ? t('Teste', 'Check') : kind === 'healing' ? t('Cura', 'Healing') : t('Dano', 'Damage')}</span>
                <span>{expression} = <strong>{total}</strong></span>
              </div>)}
            </div>}
            {result.groups.map(({damage},i)=>damage && !!(damage.fixed || damage.perDie || damage.armorIgnored) && <small key={i}>
              {damage.fixed!==0 && t('Fixo ','Fixed ')}{damage.fixed!==0 && damage.fixed}
              {damage.perDie!==0 && t(' Por dado ',' Per die ')}{damage.perDie!==0 && damage.perDie}
              {!!damage.armorIgnored && t(' Ignora Armadura ',' Ignore Armor ')}{!!damage.armorIgnored && damage.armorIgnored}
            </small>)}
            {result.capped && <small>{t('Limite de explosões atingido.','Explosion limit reached.')}</small>}
          </>}
        </div>
        </div>}
        {rejected && <div role="alert" className="dice-failure">{t('A rolagem foi recusada. Verifique a conta.','Roll declined. Check your account.')}</div>}
        {uncertain && <div className="dice-failure" role="alert">
          {t('Rolagem sem confirmação. O resultado anterior foi mantido.','Roll unconfirmed. Previous result retained.')}
          <button type="button" disabled={rolling} onClick={()=>{
            if(Date.now()-uncertain.started<diceRetentionMs) send(uncertain)
            else reject(true)
          }}>{t('Conferir rolagem','Check roll')}</button>
          <button type="button" disabled={rolling} onClick={()=>{
            if(sheetRoll) sheetRoll.uncertain=undefined
            setUncertain(undefined)
          }}>{t('Descartar tentativa','Discard attempt')}</button>
        </div>}
        <footer className="quick-dice-footer">
          {context && result && !uncertain && <button className="return-to-play" type="button" onClick={close}>
            {t('Voltar à ficha', 'Back to sheet')}
          </button>}
          {account ? <HelperText keepOnFocus interactive={false} text={t(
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
      // The dice settings belong to this panel even when their listbox is portalled.
      if (event.relatedTarget?.closest('.choice-popup, .MuiPopover-root:has(.choice-popup)')) return
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
      <button ref={launcher} type="button" className="quick-dice-launcher" aria-label={t('Rolador de dados', 'Dice roller')}
        title={t('Rolador de dados', 'Dice roller')} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => {
          if (open) close()
          else {
            setContext(undefined)
            returnFocus.current = undefined
            // A fresh roller starts with the d20 Check ready; an earlier roll or selection is kept as it was.
            if (!pool.length) setSelection(defaultSelection)
            openFloatingUtility('dice')
            setOpen(true)
          }
        }}>
        <Dice5 size={22} aria-hidden="true" /><span className="dice-nav-label">{t('Dados', 'Dice')}</span>
      </button>
      {open && <section id={id} role="dialog" aria-labelledby={`${id}-title`} className="quick-dice-panel" data-context={context ? true : undefined}>
        <header className="quick-dice-heading">
          <h2 id={`${id}-title`}><Dices size={20} aria-hidden="true" />{t('Rolar dados', 'Roll dice')}</h2>
          <button type="button" className="icon-action" aria-label={t('Limpar dados', 'Clear dice')} title={t('Limpar dados', 'Clear dice')}
            disabled={rolling || !!uncertain || !result && JSON.stringify(selection) === JSON.stringify(defaultSelection)}
            onClick={() => { setContext(undefined); tray.clear(); if(sheetRoll){sheetRoll.result=undefined;sheetRoll.pool=undefined} setSelection(defaultSelection); setResult(undefined); setLocalFallback(false); setEditingRange(undefined) }}>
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
