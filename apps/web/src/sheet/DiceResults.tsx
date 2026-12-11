import { useState } from 'react'
import { edgedTotal, quickDiceExplosionLimit } from '@vagabond/domain/quick-roll'
import type { QuickDiceResult } from '@vagabond/domain/quick-roll'
import { useT } from './language'

// Beyond this many tiles the tray asks before growing, instead of scrolling a tiny viewport.
const collapsedTiles = 16

export function DiceResults({ result }: { result: QuickDiceResult; showCount?: boolean }) {
  const t = useT()
  const [expanded, setExpanded] = useState(false)
  // The d20 Check leads so collapsing a large pool never hides it.
  const ordered = [...result.groups].sort((a, b) => Number(b.sides === 20) - Number(a.sides === 20))
  const tiles = ordered.flatMap(({ sides, dice, edge }) => dice.map((chain, index) => {
    const edgeFace = edge?.faces[index]
    const die = <span className="quick-dice-chip" data-sides={sides} key={`${sides}-${index}`}>
      <span className="quick-dice-result-die">
        {sides === 66 ? chain.join('') : chain.map((face, link) => link === 0 ? face :
          <span className="quick-dice-result-explosion" key={link}>{' → '}{face}</span>)}
      </span>
      <small>d{sides}</small>
    </span>
    if (!edge || edgeFace === undefined) return [die]
    return [die,
      <span className="quick-dice-chip" data-edge={edge.kind} key={`${sides}-${index}-edge`}
        aria-label={`${edge.kind === 'favor' ? t('Vantagem', 'Favor') : t('Desvantagem', 'Hinder')} ${edgeFace}`}>
        <span className="quick-dice-chip-value">{edgeFace}</span><small>{edge.kind === 'favor' ? '+' : '−'}d6</small>
      </span>,
      <span className="quick-dice-chip" data-total key={`${sides}-${index}-total`}>
        <span className="quick-dice-chip-value">{edgedTotal(chain, edge, index)}</span><small>{t('Teste', 'Check')}</small>
      </span>]
  })).flat()
  const hidden = tiles.length - collapsedTiles
  return <>
    <div className="quick-dice-chips">{expanded || hidden <= 0 ? tiles : tiles.slice(0, collapsedTiles)}</div>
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
