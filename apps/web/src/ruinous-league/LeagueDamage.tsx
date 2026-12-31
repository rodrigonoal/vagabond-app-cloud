import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { DiceResults } from '../sheet/DiceResults'
import type { DamageSummary } from './damage-summary'

const signed = (value: number) => value < 0 ? '−' + -value : '+' + value

export function LeagueDamageDice({ roll }: { roll: QuickDiceResult }) {
  const t = useT()
  const modifiers = roll.groups.flatMap(({ damage, dice }) => [
    damage?.fixed && t(`Modificador ${signed(damage.fixed)}`, `Modifier ${signed(damage.fixed)}`),
    damage?.perDie && t(`${signed(damage.perDie)} por dado`, `${signed(damage.perDie)} per die`),
    dice.some(chain => chain.length > 1) && t('Dado explosivo', 'Exploding die'),
  ]).filter(Boolean)
  return <>
    <DiceResults result={roll} />
    {!!modifiers.length && <small>{modifiers.join(' · ')}</small>}
  </>
}

export function DamageAccount({ result, lost }: { result?: DamageSummary; lost: number }) {
  const t = useT()
  if (!result) return null
  if (result.blocked) return <small>{t('A magia não superou a proteção.', 'The spell failed to overcome protection.')}</small>
  const { rolled, armor, dealt } = result
  const adjustment = dealt - Math.max(0, rolled - armor)
  const excess = dealt - lost
  return <small className="quiet">{[
    t(`Dano rolado ${rolled}`, `Rolled ${rolled}`),
    !!armor && t(`Armadura ${signed(-armor)}`, `Armor ${signed(-armor)}`),
    !!adjustment && t(`Ajuste ${signed(adjustment)}`, `Adjustment ${signed(adjustment)}`),
    excess > 0 && t(`${excess} além dos PV restantes`, `${excess} beyond remaining HP`),
  ].filter(Boolean).join(' · ')}</small>
}
