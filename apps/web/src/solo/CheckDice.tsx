import { Dices } from 'lucide-react'
import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'

import { checkPassed, checkTotal, isSurvivalCheck } from './checks'
import type { CheckKind, CheckRoll } from './checks'
import { testDiceEntry } from './test-dice'
import type { Text } from './catalog'

type Mode = 'normal' | 'favor' | 'hinder'
export const MistCheckContext = createContext<(actor?: string) => boolean>(() => false)
export const VapourCheckContext = createContext<(actor?: string) => boolean>(() => false)
export const ForestCheckContext = createContext<(actor: string) => boolean>(() => false)
export type CheckActor = { id: string; name: string; difficulty: number; hindered?: boolean; detail?: string; favorSource?: Text }

export function CheckDice({ kind, actors = [], label, roll, initial, initialMode = 'normal', fixedMode, baseHinder = false, favorSource, keepHighest = false, ignoreHinder = false, physical = false, survival = false, onRoll }: {
  kind: CheckKind; actors?: CheckActor[]; label?: string; roll?: CheckRoll; initial?: number; initialMode?: Mode; fixedMode?: Mode; baseHinder?: boolean; favorSource?: Text; keepHighest?: boolean; ignoreHinder?: boolean; physical?: boolean; survival?: boolean; onRoll: (roll: CheckRoll) => Promise<boolean>
}) {
  const t = useT()
  const id = useId()
  const [actorId, setActorId] = useState(actors[0]?.id ?? '')
  const [selectedMode, setMode] = useState<Mode | 'extra-favor'>(initialMode)
  const mistHinders = useContext(MistCheckContext)
  const vapoursHinder = useContext(VapourCheckContext)
  const forestGuides = useContext(ForestCheckContext)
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
  const forestSuccess = actor && (survival || isSurvivalCheck(kind)) && forestGuides(actor.id)
  const skill = kind !== 'hazard' && kind !== 'woodTrouble' && kind !== 'wildernessWill' && kind !== 'miningReflex' && kind !== 'miningWill' && kind !== 'wildernessReflex'
  const mist = skill && mistHinders(actor?.id)
  const vapours = skill && vapoursHinder(actor?.id)
  const environmentalHinder = Number(mist) + Number(vapours)
  const selected = selectedMode === 'extra-favor' && !environmentalHinder ? 'favor' : selectedMode
  const circumstance = fixedMode ?? selected
  const checkFavor = actor?.favorSource ?? favorSource
  const balance = Number(circumstance === 'favor') + 2 * Number(circumstance === 'extra-favor') - Number(circumstance === 'hinder') - environmentalHinder - Number(!!actor?.hindered) + Number(!!checkFavor)
  const mode: Mode = balance > 0 ? 'favor' : balance < 0 ? 'hinder' : 'normal'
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
    {actor && <p><strong>{actor.name}</strong> · {t('Dificuldade', 'Difficulty')} {roll?.difficulty ?? actor.difficulty}
      {!roll && actor.detail && ' · ' + actor.detail}</p>}
    {total === undefined && forestSuccess && actor && <>
      <p>{t('A floresta guia este integrante. O teste tem êxito automático.', 'The forest guides this member. The Check succeeds automatically.')}</p>
      <button type="button" className="button" aria-controls={id} disabled={rolling} onClick={async () => {
        setRolling(true)
        try { await onRoll({ kind, actor: actor.id, difficulty: actor.difficulty, d20: 0, adjustment: 0, automatic: 'forest' }) }
        finally { setRolling(false) }
      }}>{t('Registrar êxito em Sobrevivência', 'Record successful Survival Check')}</button>
    </>}
    {total === undefined && !forestSuccess && <>
      {mist && <p>{t('A Névoa impõe Desvantagem a este teste.', 'Mist imposes Hinder on this Check.')}</p>}
      {vapours && <p>{t('Os vapores da mina impõem Desvantagem a este teste.', 'Mine fumes impose Hinder on this Check.')}</p>}
      {favorSource && <p>{t(...favorSource)} · {t('Vantagem', 'Favor')} · {expression}{mode === 'favor' ? ' + d6' : mode === 'hinder' ? ' − d6' : ''}</p>}
      {actor?.favorSource && <p>{t(...actor.favorSource)} · {expression}{mode === 'favor' ? ' + d6' : mode === 'hinder' ? ' − d6' : ''}</p>}
      {keepHighest && <p>{t('Use o maior dos dois d20.', 'Use the higher of the two d20s.')}</p>}
      {fixedMode ? !checkFavor && mode !== 'normal' && <p>{mode === 'favor' ? t('Vantagem · d20 + d6', 'Favor · d20 + d6')
        : t('Desvantagem · d20 − d6', 'Hinder · d20 − d6')}</p> : <label className="field">{t('Condição do teste', 'Check condition')}
        <select value={selected} onChange={event => setMode(event.currentTarget.value as Mode | 'extra-favor')}>
          <option value="normal">{favorSource ? (baseHinder ? t('Compensar o Perigo com outra Vantagem', 'Offset Danger with another Favor') : t('Aplicar a bênção', 'Apply the blessing'))
            : <>{vapours ? t('Aplicar a Desvantagem do ambiente', 'Apply environmental Hinder')
              : mist ? t('Só a Névoa', 'Mist only') : baseHinder ? t('Uma Vantagem compensa o Perigo', 'One Favor offsets Danger') : t('Normal', 'Normal')} · {expression}{!!environmentalHinder && ' − d6'}</>}</option>
          <option value="favor">{favorSource ? t('Há outra Vantagem', 'There is another Favor')
            : <>{vapours ? t('Uma Vantagem compensa uma Desvantagem', 'One Favor offsets one Hinder')
              : mist ? t('Uma Vantagem compensa a Névoa', 'One Favor offsets Mist') : baseHinder ? t('Vantagem restante após compensar o Perigo', 'Favor remains after offsetting Danger') : t('Vantagem', 'Favor')} · {expression}{!environmentalHinder ? ' + d6' : environmentalHinder === 2 ? ' − d6' : ''}</>}</option>
          {!!environmentalHinder && !favorSource && <option value="extra-favor">
            {vapours ? t('Aplicar duas Vantagens', 'Apply two Favors') : t('Vantagem restante após compensar a Névoa', 'Favor remains after offsetting Mist')} · {expression}
            {environmentalHinder === 1 && ' + d6'}</option>}
          {!ignoreHinder && <option value="hinder">{favorSource ? (baseHinder ? t('Aplicar Perigo Alto e bênção', 'Apply High Danger and the blessing') : t('Há uma Desvantagem', 'There is a Hinder'))
            : <>{t('Desvantagem', 'Hinder')} · {expression} − d6</>}</option>}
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
    <output id={id} ref={output} tabIndex={-1} aria-label={t('Resultado do teste', 'Check result')}>{roll?.automatic
      ? <strong>{t('Êxito automático · Abraço da floresta', 'Automatic success · Forest’s Embrace')}</strong> : total !== undefined && <>
      {roll && roll.adjustment !== 0 && (roll.d20 + (roll.adjustment < 0 ? ' − ' : ' + ') + Math.abs(roll.adjustment) + ' = ')}
      <strong>{total}</strong>
      {success !== undefined && ' · ' + (success ? t('Êxito', 'Success') : t('Fracasso', 'Failure'))}
      {roll?.d20 === 20 && ' · ' + t('20 natural', 'Natural 20')}
    </>}</output>
  </div>
}
