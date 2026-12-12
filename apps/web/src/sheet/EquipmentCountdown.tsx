import { useState } from 'react'
import { Dices } from 'lucide-react'
import { gmCountdownFace, gmStepCountdown } from '@vagabond/domain/gm-tactical-events'
import type { DamageRoll } from '@vagabond/domain/attack-dice'
import { damageDicePool, quickDiceExplosionLimit } from '@vagabond/domain/quick-roll'
import { openQuickDice } from './QuickDiceRoller'
import { useT } from './language'

export function EquipmentCountdown({ sides, healing, onProgress }: {
  sides: number; healing?: DamageRoll; onProgress: (next: number, face: number, chain: readonly number[]) => void
}) {
  const t = useT()
  const [input, setInput] = useState('')
  const die = gmCountdownFace(sides)
  if (!die) return null
  const chain = input.trim() ? input.trim().split(/[ ,]+/).map(Number) : []
  const valid = chain.length > 0 && chain.length <= quickDiceExplosionLimit + 1
    && chain.every((face) => Number.isInteger(face) && face >= 1 && face <= die)
    && (healing?.exploding ? chain.slice(0, -1).every((face) => face === die)
      && (chain.at(-1) !== die || chain.length > quickDiceExplosionLimit) : chain.length === 1)
  const pool = healing ? damageDicePool(healing).map((group) => group.damage ? { ...group, damage: { ...group.damage, healing: true as const } } : group)
    : [{ sides: die, count: 1, countdown: true as const }]
  return <form className="casting-target-fields" onSubmit={(event) => {
    event.preventDefault()
    if (!valid) return
    onProgress(gmStepCountdown(die, chain[0]) ?? 0, chain[0], chain)
    setInput('')
  }}>
    <button type="button" className="play-calculator-button" onClick={() =>
      openQuickDice(pool, (result) => {
        setInput(result.groups.find(({ countdown, sides }) => countdown && sides === die)?.dice[0]?.join(', ') ?? '')
      })}><Dices size={14} aria-hidden="true" />Cd{die}</button>
    <label className="field">{healing?.exploding ? t('Faces em ordem, separadas por vírgula', 'Faces in order, comma-separated')
      : t('Resultado físico ou digital', 'Physical or digital result')}
      <input type={healing?.exploding ? 'text' : 'number'} min={1} max={die} value={input} onChange={(event) =>
        setInput(event.target.value)} />
    </label>
    <button className="button" type="submit" disabled={!valid}>{t('Registrar', 'Record')}</button>
  </form>
}
