import { gmHarpyFlight } from '@vagabond/domain/gm-visual-status'
import { openQuickDice } from './QuickDiceRoller'
import { useState } from 'react'
import { currentGrapple, grapplePair, type GrappleChange } from '@vagabond/domain/gm-grapple'
import type { GmEncounterState, GmHero, GmToken } from '@vagabond/domain/gm-table'
import { ChoiceField, ChoiceOption, Selection } from './Selection'
import { useT } from './language'

export function GmGrapple({ board, heroes, token, report }: {
  board: GmEncounterState; heroes: GmHero[]; token: GmToken; report: (change: GrappleChange) => void
}) {
  const t = useT()
  const [picked, pick] = useState<number>()
  const by = token.grapple?.by ?? token.id
  const pair = currentGrapple(board, heroes, by)
  if (pair) {
    const wielding = pair.held.grapple?.wielded
    const airborne = gmHarpyFlight(pair.hero?.combat?.sprite?.ancestry ?? '', token.movementMode)
    const change = (mode: GrappleChange['mode']) => report({ by, target: pair.held.id, mode })
    return <div className="gm-strike-line">
      <strong>{token.grapple ? t('Agarrado por ', 'Grappled by ') + pair.holder.name : t('Agarrando ', 'Grappling ') + pair.being.name}</strong>
      {!token.grapple && pair.canWield && (!airborne || wielding) && <button className="gm-button" type="button" onClick={() => change(wielding ? 'grapple' : 'wield')}>
        {wielding ? t('Baixar', 'Lower') : t('Empunhar', 'Wield')}
      </button>}
      <button className="gm-button" type="button" onClick={() => change(token.grapple ? 'escape' : 'release')}>
        {token.grapple ? t('Escapou', 'Escaped') : t('Soltar', 'Release')}
      </button>
    </div>
  }
  const bully = heroes.find(h => h.id === token.heroId)?.combat?.perks.includes('bully')
  const choices = board.tokens.flatMap(other => {
    const choice = grapplePair(board, heroes, by, other.id)
    return choice ? [choice] : []
  })
  const selected = choices.find(c => c.held.id === picked) ?? choices[0]
  if (!selected) return null
  const controls = <div className="gm-strike-line">
    <ChoiceField className="field" label={bully ? t('Agarrar ou empurrar', 'Grapple or shove') : t('Alvo', 'Target')}>
      <Selection value={String(selected.held.id)} onChange={id => pick(Number(id))}>
        {choices.map(c => <ChoiceOption key={c.held.id} value={c.held.id}>{c.being.name}</ChoiceOption>)}
      </Selection>
    </ChoiceField>
    {selected.favored && <button className="gm-button" type="button" onClick={() => openQuickDice([{count:1, sides:20, edge:'favor'}])}>
      {t('Vantagem', 'Favor')} · +1d6
    </button>}
    <button className="gm-button" type="button" onClick={() => report({ by, target: selected.held.id, mode: 'grapple' })}>
      {t('Registrar agarrão', 'Record grapple')}
    </button>
  </div>
  return bully ? controls : <details><summary>{t('Agarrar', 'Grapple')}</summary>{controls}</details>
}
