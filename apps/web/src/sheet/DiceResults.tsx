import { useState } from 'react'
import { contextualDamageTotal, edgedTotal, quickDiceExplosionLimit } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { useT } from './language'

// Beyond this many tiles the tray asks before growing, instead of scrolling a tiny viewport.
const collapsedTiles = 16

type CheckDie = { label: string; sides: number; face: number }
export function DiceResults({ result, penaltyDie, bonusDie }: {
  result: QuickDiceResult; showCount?: boolean; penaltyDie?: CheckDie; bonusDie?: CheckDie
}) {
  const t = useT()
  const [expanded, setExpanded] = useState(false)
  // The d20 Check leads so collapsing a large pool never hides it.
  const ordered = [...result.groups].sort((a, b) => Number(b.sides === 20) - Number(a.sides === 20))
  const damageTotal = contextualDamageTotal(result)
  const armorIgnored = Math.max(0, ...result.groups.map(({ damage }) => damage?.armorIgnored ?? 0))
  const tiles = ordered.flatMap(({ sides, dice, edge, countdown }, group) => dice.map((chain, index) => {
    const edgeFace = edge?.faces[index]
    const die = <span className="quick-dice-chip" data-sides={sides} key={`${group}-${index}`}>
      <span className="quick-dice-result-die">
        {sides === 66 ? chain.join('') : chain.length === 1 ? chain[0] : <>
          <span className="quick-dice-result-explosion">{chain.join(' + ')}</span>
          {' = '}{chain.reduce((sum, face) => sum + face, 0)}
        </>}
      </span>
      <small>{countdown ? 'Cd' : 'd'}{sides}</small>
    </span>
    const penalty = sides === 20 && !group && !index ? penaltyDie : undefined
    const bonus = sides === 20 && !group && !index ? bonusDie : undefined
    if ((!edge || edgeFace === undefined) && !penalty && !bonus) return [die]
    const chips = [die]
    if (edge && edgeFace !== undefined) chips.push(
      <span className="quick-dice-chip" data-edge={edge.kind} key={`${group}-${index}-edge`}
        aria-label={`${edge.kind === 'favor' ? t('Vantagem', 'Favor') : t('Desvantagem', 'Hinder')} ${edgeFace}`}>
        <span className="quick-dice-chip-value">{edgeFace}</span><small>{edge.kind === 'favor' ? '+' : '−'}d6</small>
      </span>)
    if (bonus) chips.push(
      <span className="quick-dice-chip" data-edge="favor" key="bonus" aria-label={`${bonus.label} +${bonus.face}`}>
        <span className="quick-dice-chip-value">{bonus.face}</span><small>+d{bonus.sides}</small>
      </span>)
    if (penalty) chips.push(
      <span className="quick-dice-chip" data-edge="hinder" key="penalty" aria-label={`${penalty.label} −${penalty.face}`}>
        <span className="quick-dice-chip-value">{penalty.face}</span><small>−d{penalty.sides}</small>
      </span>)
    return [...chips,
      <span className="quick-dice-chip" data-total key={`${group}-${index}-total`}>
        <span className="quick-dice-chip-value">{edgedTotal(chain, edge, index) + (bonus?.face ?? 0) - (penalty?.face ?? 0)}</span><small>{t('Teste', 'Check')}</small>
      </span>]
  })).flat()
  const hidden = tiles.length - collapsedTiles
  return <>
    <div className="quick-dice-chips">{expanded || hidden <= 0 ? tiles : tiles.slice(0, collapsedTiles)}
      {damageTotal !== undefined && <span className="quick-dice-chip" data-total>
        <span className="quick-dice-chip-value">{damageTotal}</span><small>{ordered.some(({ damage }) => damage?.healing) ? t('Cura', 'Healing') : t('Dano', 'Damage')}</small>
      </span>}
    </div>
    {armorIgnored > 0 && <small className="quiet">{t('Ignora ' + armorIgnored + ' de Armadura', 'Ignores ' + armorIgnored + ' Armor')}</small>}
    {hidden > 0 && <button type="button" className="quick-dice-more" aria-expanded={expanded} onClick={(event) => {
      const tray = event.currentTarget.parentElement
      setExpanded(!expanded)
      if (!expanded) requestAnimationFrame(() => tray?.scrollIntoView({ block: 'nearest' }))
    }}>
      {expanded ? t('Mostrar menos', 'Show less') : t(`Mostrar todos (+${hidden})`, `Show all (+${hidden})`)}
    </button>}
    {result.capped && <small>{t(`Limite de ${quickDiceExplosionLimit} explosões por dado atingido.`,
      `Limit of ${quickDiceExplosionLimit} explosions per die reached.`)}</small>}
  </>
}
