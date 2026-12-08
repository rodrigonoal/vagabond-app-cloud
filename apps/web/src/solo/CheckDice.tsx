import { Dices } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'

import { checkPassed, checkTotal } from './checks'
import type { CheckKind, CheckRoll } from './checks'
import { testDiceEntry } from './test-dice'

type Mode = 'normal' | 'favor' | 'hinder'
export type CheckActor = { id: string; name: string; difficulty: number }

export function CheckDice({ kind, actors = [], label, roll, initial, initialMode = 'normal', fixedMode, baseHinder = false, keepHighest = false, ignoreHinder = false, physical = false, onRoll }: {
  kind: CheckKind; actors?: CheckActor[]; label?: string; roll?: CheckRoll; initial?: number; initialMode?: Mode; fixedMode?: Mode; baseHinder?: boolean; keepHighest?: boolean; ignoreHinder?: boolean; physical?: boolean; onRoll: (roll: CheckRoll) => Promise<boolean>
}) {
  const t = useT()
  const id = useId()
  const [actorId, setActorId] = useState(actors[0]?.id ?? '')
  const [selectedMode, setMode] = useState<Mode>(initialMode)
  const mode = fixedMode ?? selectedMode
  const [rolling, setRolling] = useState(false)
  const [physicalD20, setPhysicalD20] = useState('')
  const [physicalSecondD20, setPhysicalSecondD20] = useState('')
  const [physicalD6, setPhysicalD6] = useState('')
  const output = useRef<HTMLOutputElement>(null)
  const previousRoll = useRef(roll)
  useEffect(() => {
    if (roll && !previousRoll.current) output.current?.focus()
    previousRoll.current = roll
  }, [roll])
  const actor = actors.find(item => item.id === (roll?.actor ?? actorId))
  const total = roll ? checkTotal(roll) : initial
  const success = roll && checkPassed(roll)
  const validD20Value = (value: string) => /^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 20
  const validD20 = validD20Value(physicalD20) && (!keepHighest || validD20Value(physicalSecondD20))
  const validD6 = mode === 'normal' || /^[1-6]$/.test(physicalD6)
  const expression = keepHighest ? '2d20' : 'd20'
  return <div className="solo-skill-context solo-check-dice">
    {actors.length > 1 && <label className="field">{t('Quem faz o teste?', 'Who makes the check?')}
      <select value={actor?.id ?? ''} disabled={!!roll} onChange={event => setActorId(event.currentTarget.value)}>
        {actors.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
      </select>
    </label>}
    {actor && <p><strong>{actor.name}</strong> · {t('Dificuldade', 'Difficulty')} {roll?.difficulty ?? actor.difficulty}</p>}
    {total === undefined && <>
      {keepHighest && <p>{t('Use o maior dos dois d20.', 'Use the higher of the two d20s.')}</p>}
      {fixedMode ? mode !== 'normal' && <p>{mode === 'favor' ? t('Vantagem · d20 + d6', 'Favor · d20 + d6')
        : t('Desvantagem · d20 − d6', 'Hinder · d20 − d6')}</p> : <label className="field">{t('Condição do teste', 'Check condition')}
        <select value={mode} onChange={event => setMode(event.currentTarget.value as Mode)}>
          <option value="normal">{baseHinder ? t('Uma Vantagem compensa o Perigo', 'One Favor offsets Danger') : t('Normal', 'Normal')} · {expression}</option>
          <option value="favor">{baseHinder ? t('Vantagem restante após compensar o Perigo', 'Favor remains after offsetting Danger') : t('Vantagem', 'Favor')} · {expression} + d6</option>
          {!ignoreHinder && <option value="hinder">{t('Desvantagem', 'Hinder')} · {expression} − d6</option>}
        </select>
      </label>}
      <button type="button" className="button" aria-controls={id} disabled={rolling} onClick={async () => {
        setRolling(true)
        const pool = { sides: 20 as const, count: keepHighest ? 2 : 1 }
        const { groups } = rollQuickDice(mode === 'normal' ? [pool] : [pool, { sides: 6, count: 1 }])
        const first = groups[0]!.dice[0]![0]!
        const second = groups[0]!.dice[1]?.[0]
        const d20s: CheckRoll['d20s'] = second === undefined ? undefined : [first, second]
        const d20 = d20s ? Math.max(...d20s) : first
        const adjustment = (groups[1]?.dice[0]?.[0] ?? 0) * (mode === 'hinder' ? -1 : 1)
        try {
          await onRoll({ kind, d20, d20s, adjustment, actor: actor?.id, difficulty: actor?.difficulty })
        } finally {
          setRolling(false)
        }
      }}><Dices size={16} aria-hidden="true" />{label ?? t('Rolar teste', 'Roll check')}</button>
      {testDiceEntry && physical && <details className="solo-inline-guide">
        <summary>{t('Usar dados físicos', 'Use physical dice')} · {expression}</summary>
        <form className="solo-inline" onSubmit={async event => {
          event.preventDefault()
          if (!validD20 || !validD6 || rolling) return
          const adjustment = mode === 'normal' ? 0 : Number(physicalD6) * (mode === 'favor' ? 1 : -1)
          setRolling(true)
          const d20s: CheckRoll['d20s'] = keepHighest ? [Number(physicalD20), Number(physicalSecondD20)] : undefined
          const d20 = d20s ? Math.max(...d20s) : Number(physicalD20)
          try { await onRoll({ kind, d20, d20s, adjustment, actor: actor?.id, difficulty: actor?.difficulty }) }
          finally { setRolling(false) }
        }}>
          <label className="field">{t('Resultado do d20', 'd20 result')}
            <input inputMode="numeric" value={physicalD20} maxLength={2} onChange={event => setPhysicalD20(event.currentTarget.value)} />
          </label>
          {keepHighest && <label className="field">{t('Resultado do segundo d20', 'Second d20 result')}
            <input inputMode="numeric" value={physicalSecondD20} maxLength={2} onChange={event => setPhysicalSecondD20(event.currentTarget.value)} />
          </label>}
          {mode !== 'normal' && <label className="field">{t('Resultado do d6', 'd6 result')}
            <input inputMode="numeric" value={physicalD6} maxLength={1} onChange={event => setPhysicalD6(event.currentTarget.value)} />
          </label>}
          <button type="submit" className="button" disabled={rolling || !validD20 || !validD6}>{t('Registrar teste', 'Record check')}</button>
        </form>
      </details>}
    </>}
    <output id={id} ref={output} tabIndex={-1} aria-label={t('Resultado do teste', 'Check result')}>{total !== undefined && <>
      {roll && roll.adjustment !== 0 && (roll.d20 + (roll.adjustment < 0 ? ' − ' : ' + ') + Math.abs(roll.adjustment) + ' = ')}
      <strong>{total}</strong>
      {success !== undefined && ' · ' + (success ? t('Êxito', 'Success') : t('Fracasso', 'Failure'))}
      {roll?.d20 === 20 && ' · ' + t('20 natural', 'Natural 20')}
    </>}</output>
  </div>
}
