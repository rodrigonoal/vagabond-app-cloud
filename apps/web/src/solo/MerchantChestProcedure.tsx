import { Dices } from 'lucide-react'
import { useState } from 'react'
import { rollQuickDice } from '@vagabond/domain/quick-roll'
import { useT } from '../sheet/language'
import { merchantChestDie, merchantChestReward } from './icemark-merchant-chest'
import { canFight } from './opposition'
import type { Command, SoloState } from './engine'
import type { HeroLink } from './PlayArea'

export function MerchantChestProcedure({ state, heroes, send }: {
  state: SoloState; heroes: HeroLink[]; send: (command: Command) => Promise<boolean>
}) {
  const t = useT()
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)
  const chest = state.pending?.merchantChest
  const members = heroes.filter(hero => state.party.includes(hero.id) && canFight(hero))
  const actor = members.find(hero => hero.id === selected) ?? members[0]
  const opener = heroes.find(hero => hero.id === chest?.opener)?.name
  const die = merchantChestDie(chest)
  const reward = merchantChestReward(chest)
  const act = async (command: Command) => {
    if (busy) return
    setBusy(true)
    try { await send(command) } finally { setBusy(false) }
  }
  return <>
    {!chest && <p>{t('Um mercador jaz ao lado de um trenó. Antes de morrer, pede à companhia que leve o baú.',
      'A merchant lies beside a sled. Before dying, he asks the company to take the chest.')}</p>}
    {chest && <p className="quiet">{opener}{chest.face !== undefined && ' · ' + t('Abertura', 'Opening') + ' · d6 ' + chest.face}</p>}
    {reward && <div className="solo-next">
      {reward.lot ? <>
        <strong>{t(...reward.lot.name)}</strong>
        <p>{t(...reward.lot.description)}</p>
        <small>T26 · d10 {chest?.loot}</small>
      </> : <strong>{reward.silver} {t(reward.silver === 1 ? 'prata' : 'pratas', 'silver')}</strong>}
    </div>}
    {(!chest || reward) && members.length > 0 && <label className="field">{reward ? t('Quem leva o conteúdo?', 'Who carries the contents?')
      : t('Quem abre o baú?', 'Who opens the chest?')}
      <select value={actor?.id} disabled={busy} onChange={event => setSelected(event.currentTarget.value)}>
        {members.map(hero => <option key={hero.id} value={hero.id}>{hero.name}</option>)}
      </select>
    </label>}
    <div className="solo-actions">
      {!chest && <>
        <button type="button" className="button solo-primary" disabled={busy || !actor}
          onClick={() => actor && void act({ type: 'openMerchantChest', actor: actor.id })}>{t('Abrir o baú', 'Open the chest')}</button>
        <button type="button" className="button" disabled={busy}
          onClick={() => void act({ type: 'wildernessChoice' })}>{t('Deixar o baú para trás', 'Leave the chest behind')}</button>
      </>}
      {die && <button type="button" className="button solo-primary" disabled={busy} onClick={() => {
        const face = rollQuickDice([{ sides: die, count: 1 }]).groups[0]!.dice[0]![0]!
        void act({ type: 'roll', face })
      }}><Dices size={16} aria-hidden="true" />
        {chest?.face === undefined ? t('Rolar conteúdo · d6', 'Roll contents · d6')
          : die === 10 ? t('Rolar poção · d10', 'Roll potion · d10') : t('Rolar pratas · d6', 'Roll silver · d6')}
      </button>}
      {reward && <>
        <button type="button" className="button solo-primary" disabled={busy || !actor}
          onClick={() => actor && void act({ type: 'claimMerchantChest', hero: actor.id })}>{t('Recolher o conteúdo', 'Collect the contents')}</button>
        <button type="button" className="button" disabled={busy}
          onClick={() => void act({ type: 'claimMerchantChest' })}>{t('Deixar o conteúdo', 'Leave the contents')}</button>
      </>}
    </div>
  </>
}
