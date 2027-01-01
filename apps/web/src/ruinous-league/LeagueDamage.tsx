import Button from '@mui/material/Button'
import type { LeagueBattle, LeagueBattleCommand } from './combat-round'
import { contextualDamageTotal, type QuickDiceResult } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { DiceResults } from '../sheet/DiceResults'
import { lethalPrecision } from './hero-features'
import type { DamageSummary } from './damage-summary'

const signed = (value: number) => value < 0 ? '−' + -value : '+' + value

export function LeagueDamageDice({ roll, compact }: { roll: QuickDiceResult; compact?: boolean }) {
  const t = useT()
  const rolled = roll.groups.filter(group => group.dice.length)
  const shared = rolled.length > 1 && rolled.every(group => group.damage?.perDie === rolled[0].damage?.perDie)
  const modifiers = roll.groups.flatMap(({ damage, dice }, index) => [
    damage?.fixed && t(`Modificador ${signed(damage.fixed)}`, `Modifier ${signed(damage.fixed)}`),
    damage?.perDie && (!shared || roll.groups[index] === rolled[0]) && t(`${signed(damage.perDie)} por dado`, `${signed(damage.perDie)} per die`),
    dice.some(chain => chain.length > 1) && t('Dado explosivo', 'Exploding die'),
  ]).filter(Boolean)
  return <>
    {compact ? <span className="quick-dice-chip" data-total>
      <span className="quick-dice-chip-value">{contextualDamageTotal(roll)}</span><small>{t('Dano', 'Damage')}</small>
    </span> : <DiceResults result={roll} />}
    {!!modifiers.length && <small>{modifiers.join(' · ')}</small>}
  </>
}

export function PrecisionPreview({ battle, target, marking, numbered }: {
  battle: LeagueBattle; target: number; marking?: number; numbered?: boolean
}) {
  const t = useT()
  const bonus = lethalPrecision(battle, target, marking)
  return bonus ? <small>{numbered && '#' + target + ' · '}{t('Precisão letal', 'Lethal Precision')} ·
    {' '}{t(`+${bonus} se causar dano após Armadura`, `+${bonus} if damage gets past Armor`)}</small> : null
}

export function DamageAccount({ result, lost }: { result?: DamageSummary; lost: number }) {
  const t = useT()
  if (!result) return null
  if (result.blocked) return <small>{t('A magia não superou a proteção.', 'The spell failed to overcome protection.')}</small>
  const { rolled, armor, dealt } = result
  const adjustment = dealt - (result.precision ?? 0) - Math.max(0, (result.scaled ?? rolled) - armor)
  const excess = dealt - lost
  return <small className="quiet">{[
    result.fixed ? t(`Dano fixo ${rolled}`, `Fixed damage ${rolled}`) : t(`Dano rolado ${rolled}`, `Rolled ${rolled}`),
    result.scaled !== undefined && t('Reduzido a ', 'Reduced to ') + result.scaled,
    !!armor && t(`Armadura ${signed(-armor)}`, `Armor ${signed(-armor)}`),
    result.precision && t('Precisão letal +', 'Lethal Precision +') + result.precision,
    !!adjustment && t(`Ajuste ${signed(adjustment)}`, `Adjustment ${signed(adjustment)}`),
    excess > 0 && t(`${excess} além dos PV restantes`, `${excess} beyond remaining HP`),
  ].filter(Boolean).join(' · ')}</small>
}

type Face = { group: number; die: number; face: number }

export function DamageRerolls({ roll, reroll, change, compact }: { compact?: boolean; change?: string; roll: QuickDiceResult; reroll: (face: Face) => void }) {
  const t = useT()
  const faces = roll.groups.flatMap(({ sides, dice }, group) => dice.flatMap((chain, die) =>
    chain.map((value, face) => ({ sides, value, group, die, face }))))
  if (!faces.length) return null
  return <div className="league-save-rerolls league-damage-rerolls" data-compact={compact || undefined}>
    <small>{compact ? t('Toque no dado para rerrolar · 1 Sorte', 'Tap a die to reroll · 1 Luck') : t('Rerrolar · 1 Sorte', 'Reroll · 1 Luck')}{change && <strong className="league-reroll-change">{change}</strong>}</small>
    {faces.map(({ sides, value, group, die, face }, index) =>
      <Button variant="outlined" key={group + '-' + die + '-' + face}
        aria-label={(faces.length > 1 ? '#' + (index + 1) + ' · ' : '') +
          t(`Rerrolar d${sides} (${value}) · 1 Sorte`, `Reroll d${sides} (${value}) · 1 Luck`)}
        onClick={() => reroll({ group, die, face })}>
        {compact ? <><b>{value}</b><small>d{sides}</small></> : <>{faces.length > 1 && '#' + (index + 1) + ' '}d{sides} ({value})</>}
      </Button>)}
  </div>
}

// Compare the accepted rolls, including when a reroll pays Luck to get
// exactly the same face. Never simulate a second throw for the receipt.
export function CheckRerolls({ luck, edge, d4, roll, change }: {
  change?: string
  luck: number; edge: boolean; d4: boolean; roll: (choice: 'reroll-d20' | 'reroll-d6' | 'reroll-d4') => void
}) {
  const t = useT()
  const dice = ([20, 6, 4] as const).filter(sides => sides === 20 || (sides === 6 ? edge : d4))
  return <div className="league-save-rerolls">
    <small>{t('Rerrolar · 1 Sorte →', 'Reroll · 1 Luck →')}{change && <strong className="league-reroll-change">{change}</strong>}</small>
    {dice.map(sides => <Button key={sides} disabled={!luck} variant="outlined"
      aria-label={t(`Rerrolar d${sides} · 1 Sorte`, `Reroll d${sides} · 1 Luck`)}
      onClick={() => roll(`reroll-d${sides}`)}>d{sides}</Button>)}
  </div>
}

export function rerollReceipt(command: LeagueBattleCommand, before: LeagueBattle['pending'], after: LeagueBattle['pending']) {
  if (!before || !after || before.kind !== after.kind) return
  const read = (pending: NonNullable<LeagueBattle['pending']>) => {
    const action = pending.kind === 'weapon' ? pending.attack : pending.kind === 'cast' ? pending.cast : undefined
    if (command.kind === 'weapon-reroll-damage' || command.kind === 'cast-reroll-damage') {
      const group = action?.damage?.groups[command.group]
      return group && { sides: group.sides, face: group.dice[command.die]?.[command.face] }
    }
    if (command.kind !== 'weapon-roll' && command.kind !== 'cast-roll' && command.kind !== 'save-roll' && command.kind !== 'freeze-upkeep-roll'
      && command.kind !== 'tar-roll' && command.kind !== 'sticky-roll' && command.kind !== 'control-roll' && command.kind !== 'escape-roll') return
    const roll = pending.kind === 'defense' ? pending.exchange.roll : 'check' in pending ? pending.check : action?.check
    const group = roll?.groups[0]
    if (command.choice === 'reroll-d20') return { sides: 20, face: group?.dice[0]?.[0] }
    if (command.choice === 'reroll-d4') return { sides: 4, face: pending.kind === 'defense' ? pending.exchange.blessing
      : pending.kind === 'escape' || pending.kind === 'control' || pending.kind === 'sticky' ? pending.blessing
      : pending.kind === 'freeze-focus' ? pending.displacement : action?.displacement }
    if (command.choice === 'reroll-d6') return { sides: 6, face: group?.edge?.faces[0] }
  }
  const old = read(before)
  const next = read(after)
  if (old?.face && next?.face) return { pending: after, text: `d${old.sides} · ${old.face} → ${next.face}` }
}
